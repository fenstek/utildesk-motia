import assert from "node:assert/strict";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

export async function runProbe(sourcePath = process.env.CONTENT_FRESHNESS_TEST_SOURCE) {
  assert.ok(sourcePath, "CONTENT_FRESHNESS_TEST_SOURCE must name a TypeScript source file");
  process.env.CONTENT_FRESHNESS_TEST_SOURCE = sourcePath;
  register(new URL("./content_freshness_loader.mjs", import.meta.url), import.meta.url);

  const NativeDate = globalThis.Date;
  const NativeIntl = globalThis.Intl;
  const NativeDateTimeFormat = NativeIntl.DateTimeFormat;
  const hadManifest = Object.prototype.hasOwnProperty.call(globalThis, "__contentLastmodManifest");
  const previousManifest = globalThis.__contentLastmodManifest;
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

  const sourceUrl = pathToFileURL(sourcePath);
  const results = [];

  try {
    globalThis.Date = SimulatedDate;
    globalThis.Intl = Object.create(NativeIntl);
    Object.defineProperty(globalThis.Intl, "DateTimeFormat", { value: CountingDateTimeFormat });

    for (const scenario of scenarios) {
      formatterConstructions = 0;
      globalThis.__contentLastmodManifest = trackedManifest(scenario.id, scenario.entries);

      const importUrl = new URL(sourceUrl);
      importUrl.searchParams.set("scenario", scenario.id);
      const freshness = await import(importUrl.href);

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

      results.push({
        id: scenario.id,
        manifestScans: scans.get(scenario.id),
        formatterConstructions,
      });
    }
  } finally {
    globalThis.Date = NativeDate;
    globalThis.Intl = NativeIntl;
    if (hadManifest) {
      globalThis.__contentLastmodManifest = previousManifest;
    } else {
      delete globalThis.__contentLastmodManifest;
    }
  }

  return { scenarios: results };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  process.stdout.write(`${JSON.stringify(await runProbe())}\n`);
}
