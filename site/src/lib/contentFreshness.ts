import contentLastmodManifest from "../data/content-lastmod.json";

type FreshnessLocale = "de" | "en";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const contentLastmod = contentLastmodManifest as Record<string, string>;
// The manifest is replaced at build time, so its maximum is stable for the
// lifetime of this Worker bundle. Keep the scan out of every rendered page.
const latestManifestDate = Object.values(contentLastmod).reduce((latest, value) => {
  const date = String(value);
  return DATE_PATTERN.test(date) && date > latest ? date : latest;
}, "");

const compactDateFormatter = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});
const longDateFormatters = {
  de: new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }),
  en: new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }),
};

const dateFromIso = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

export const getLatestContentDate = () => {
  return latestManifestDate || new Date().toISOString().slice(0, 10);
};

export const getLatestContentDateLabels = (locale: FreshnessLocale = "de") => {
  const iso = getLatestContentDate();
  const date = dateFromIso(iso);

  return {
    iso,
    compact: compactDateFormatter.format(date),
    long: longDateFormatters[locale].format(date).replace(",", " ·"),
  };
};
