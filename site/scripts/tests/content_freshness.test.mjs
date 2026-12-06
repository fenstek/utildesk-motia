import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const fixtureGlobalKey = "__utildeskContentFreshnessManifestFixtures";
const fixtures = Object.freeze({
  valid: Object.freeze({
    "older-page.md": "2025-11-30",
    "latest-page.md": "2026-12-05",
    "invalid-page.md": "not-a-date",
  }),
  invalid: Object.freeze({
    "empty-page.md": "",
    "invalid-page.md": "not-a-date",
  }),
  empty: Object.freeze({}),
});

const fixtureIds = new WeakMap();
for (const [id, manifest] of Object.entries(fixtures)) fixtureIds.set(manifest, id);

const freshnessPath = resolve(
  process.env.CONTENT_FRESHNESS_TEST_SOURCE
    ?? fileURLToPath(new URL("../../src/lib/contentFreshness.ts", import.meta.url)),
);
const freshnessUrl = pathToFileURL(freshnessPath);
const freshnessPathname = freshnessUrl.pathname;

const NativeDate = Date;
const NativeDateTimeFormat = Intl.DateTimeFormat;
const nativeObjectValues = Object.values;
const nativeDateDescriptor = Object.getOwnPropertyDescriptor(globalThis, "Date");
const nativeDateTimeFormatDescriptor = Object.getOwnPropertyDescriptor(Intl, "DateTimeFormat");
const nativeObjectValuesDescriptor = Object.getOwnPropertyDescriptor(Object, "values");

const measurements = {
  manifestScans: new Map(Object.keys(fixtures).map((id) => [id, 0])),
  formatterConstructions: 0,
};

let simulatedNow = NativeDate.parse("2026-12-31T23:59:59.999Z");

class CountingDateTimeFormat extends NativeDateTimeFormat {
  constructor(...args) {
    measurements.formatterConstructions += 1;
    super(...args);
  }
}

class SimulatedDate extends NativeDate {
  constructor(...args) {
    if (args.length === 0) {
      super(simulatedNow);
    } else {
      super(...args);
    }
  }

  static now() {
    return simulatedNow;
  }
}

function expectedLabels(iso, locale) {
  const date = new NativeDate(`${iso}T00:00:00.000Z`);
  const compact = new NativeDateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  const long = new NativeDateTimeFormat(locale === "en" ? "en-GB" : "de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date).replace(",", " ·");

  return { iso, compact, long };
}

function assertPerformanceBounds(fixtureId) {
  const scanCount = measurements.manifestScans.get(fixtureId);
  const formatterCount = measurements.formatterConstructions;
  const violations = [];

  if (scanCount !== 1) violations.push(`manifest scans: expected 1, got ${scanCount}`);
  if (formatterCount > 3) violations.push(`Intl.DateTimeFormat constructors: expected at most 3, got ${formatterCount}`);

  assert.deepEqual(violations, [], violations.join("\n"));
}

test("content freshness keeps bilingual labels and bounded render work", async (t) => {
  const originalGlobalFixture = Object.getOwnPropertyDescriptor(globalThis, fixtureGlobalKey);
  Object.defineProperty(globalThis, fixtureGlobalKey, {
    configurable: true,
    value: fixtures,
  });
  Object.defineProperty(globalThis, "Date", {
    configurable: true,
    writable: true,
    value: SimulatedDate,
  });
  Object.defineProperty(Intl, "DateTimeFormat", {
    configurable: true,
    writable: true,
    value: CountingDateTimeFormat,
  });
  Object.defineProperty(Object, "values", {
    configurable: true,
    writable: true,
    value(value) {
      const fixtureId = fixtureIds.get(value);
      if (fixtureId) measurements.manifestScans.set(fixtureId, measurements.manifestScans.get(fixtureId) + 1);
      return nativeObjectValues.call(Object, value);
    },
  });

  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "../data/content-lastmod.json" && context.parentURL) {
        const parent = new URL(context.parentURL);
        if (parent.pathname === freshnessPathname) {
          const fixtureId = parent.searchParams.get("fixture") ?? "valid";
          return { url: `utildesk:freshness-fixture/${fixtureId}`, shortCircuit: true };
        }
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      const prefix = "utildesk:freshness-fixture/";
      if (url.startsWith(prefix)) {
        const fixtureId = url.slice(prefix.length);
        return {
          format: "module",
          source: `export default globalThis[${JSON.stringify(fixtureGlobalKey)}][${JSON.stringify(fixtureId)}];`,
          shortCircuit: true,
        };
      }
      return nextLoad(url, context);
    },
  });

  t.after(() => {
    hooks.deregister();
    Object.defineProperty(globalThis, "Date", nativeDateDescriptor);
    Object.defineProperty(Intl, "DateTimeFormat", nativeDateTimeFormatDescriptor);
    Object.defineProperty(Object, "values", nativeObjectValuesDescriptor);
    if (originalGlobalFixture) {
      Object.defineProperty(globalThis, fixtureGlobalKey, originalGlobalFixture);
    } else {
      delete globalThis[fixtureGlobalKey];
    }
  });

  for (const scenario of [
    {
      id: "valid",
      snapshots: [{ iso: "2026-12-05", now: "2026-12-31T23:59:59.999Z" }],
    },
    {
      id: "invalid",
      snapshots: [
        { iso: "2026-12-31", now: "2026-12-31T23:59:59.999Z" },
        { iso: "2027-01-01", now: "2027-01-01T00:00:00.000Z" },
      ],
    },
    {
      id: "empty",
      snapshots: [
        { iso: "2026-12-31", now: "2026-12-31T23:59:59.999Z" },
        { iso: "2027-01-01", now: "2027-01-01T00:00:00.000Z" },
      ],
    },
  ]) {
    measurements.formatterConstructions = 0;
    const scenarioUrl = new URL(freshnessUrl);
    scenarioUrl.searchParams.set("fixture", scenario.id);
    const freshness = await import(scenarioUrl.href);

    for (const snapshot of scenario.snapshots) {
      simulatedNow = NativeDate.parse(snapshot.now);
      const expectedDe = expectedLabels(snapshot.iso, "de");
      const expectedEn = expectedLabels(snapshot.iso, "en");

      for (let render = 0; render < 8; render += 1) {
        const defaultLabels = freshness.getLatestContentDateLabels();
        const germanLabels = freshness.getLatestContentDateLabels("de");
        const englishLabels = freshness.getLatestContentDateLabels("en");

        assert.deepEqual(defaultLabels, expectedDe);
        assert.deepEqual(germanLabels, defaultLabels);
        assert.deepEqual(englishLabels, expectedEn);
        assert.equal(englishLabels.compact, defaultLabels.compact);
        assert.notEqual(englishLabels.long, defaultLabels.long);
        assert.equal(freshness.getLatestContentDate(), snapshot.iso);
      }
    }

    assertPerformanceBounds(scenario.id);
  }
});
