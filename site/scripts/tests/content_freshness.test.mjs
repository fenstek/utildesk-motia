import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const sourcePath = process.env.CONTENT_FRESHNESS_TEST_SOURCE
  ?? fileURLToPath(new URL("../../src/lib/contentFreshness.ts", import.meta.url));
const moduleSource = readFileSync(sourcePath, "utf8")
  .replace(/^import contentLastmodManifest from "\.\.\/data\/content-lastmod\.json";\n/m,
    "const contentLastmodManifest = globalThis.__contentLastmodManifest;\n")
  .replace(/^type FreshnessLocale = "de" \| "en";\n/m, "")
  .replace("contentLastmodManifest as Record<string, string>", "contentLastmodManifest")
  .replace("(isoDate: string)", "(isoDate)")
  .replace('(locale: FreshnessLocale = "de")', '(locale = "de")')
  .replaceAll("export const", "const");

const NativeDate = Date;
const NativeDateTimeFormat = Intl.DateTimeFormat;
const scans = new Map();
let formatterConstructions = 0;
let simulatedNow = NativeDate.parse("2026-12-31T23:59:59.999Z");

class SimulatedDate extends NativeDate {
  constructor(...args) {
    super(...(args.length ? args : [simulatedNow]));
  }
}

class CountingDateTimeFormat extends NativeDateTimeFormat {
  constructor(...args) {
    formatterConstructions += 1;
    super(...args);
  }
}

function trackedManifest(id, entries) {
  scans.set(id, 0);
  return new Proxy(entries, {
    ownKeys(target) {
      scans.set(id, scans.get(id) + 1);
      return Reflect.ownKeys(target);
    },
  });
}

function loadFreshness(manifest) {
  const intl = Object.create(Intl);
  Object.defineProperty(intl, "DateTimeFormat", { value: CountingDateTimeFormat });
  const context = {
    __contentLastmodManifest: manifest,
    Date: SimulatedDate,
    Intl: intl,
  };
  return new vm.Script(`(() => { ${moduleSource}\nreturn { getLatestContentDate, getLatestContentDateLabels }; })()`)
    .runInNewContext(context);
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

test("content freshness keeps bilingual labels, midnight fallback, and bounded render work", () => {
  const scenarios = [
    {
      id: "valid",
      entries: {
        "older-page.md": "2025-11-30",
        "latest-page.md": "2026-12-05",
        "invalid-page.md": "not-a-date",
      },
      snapshots: [{ now: "2026-12-31T23:59:59.999Z", expected: "2026-12-05" }],
    },
    {
      id: "invalid",
      entries: { "empty-page.md": "", "invalid-page.md": "not-a-date" },
      snapshots: [
        { now: "2026-12-31T23:59:59.999Z" },
        { now: "2027-01-01T00:00:00.000Z" },
      ],
    },
    {
      id: "empty",
      entries: {},
      snapshots: [
        { now: "2026-12-31T23:59:59.999Z" },
        { now: "2027-01-01T00:00:00.000Z" },
      ],
    },
  ];

  for (const scenario of scenarios) {
    formatterConstructions = 0;
    const freshness = loadFreshness(trackedManifest(scenario.id, scenario.entries));

    for (const snapshot of scenario.snapshots) {
      simulatedNow = NativeDate.parse(snapshot.now);
      const iso = snapshot.expected ?? new NativeDate(snapshot.now).toISOString().slice(0, 10);
      const expectedDe = expectedLabels(iso, "de");
      const expectedEn = expectedLabels(iso, "en");

      for (let render = 0; render < 5; render += 1) {
        assert.deepEqual({ ...freshness.getLatestContentDateLabels("en") }, expectedEn);
        assert.deepEqual({ ...freshness.getLatestContentDateLabels() }, expectedDe);
        assert.deepEqual({ ...freshness.getLatestContentDateLabels("de") }, expectedDe);
        assert.equal(freshness.getLatestContentDate(), iso);
      }
    }

    assert.ok(scans.get(scenario.id) <= 1, `${scenario.id}: expected at most one manifest scan`);
    assert.ok(formatterConstructions <= 3, `${scenario.id}: expected at most three formatters`);
  }
});
