export type Locale = "en" | "fr" | "ar";

export const LOCALES: { code: Locale; label: string; dir: "ltr" | "rtl" }[] = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
];

export const DEFAULT_LOCALE: Locale = "en";

export function getDir(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

const DATE_LOCALE_MAP: Record<Locale, string> = {
  en: "en-US",
  fr: "fr-FR",
  ar: "ar-DZ",
};

export function getDateFormat(locale: Locale) {
  return DATE_LOCALE_MAP[locale];
}

export function formatDate(
  date: Date,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions
): string {
  const defaultOpts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  };
  return date.toLocaleDateString(DATE_LOCALE_MAP[locale], options ?? defaultOpts);
}

export function formatDateLong(
  date: Date,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions
): string {
  const defaultOpts: Intl.DateTimeFormatOptions = {
    month: "long",
    day: "numeric",
    year: "numeric",
  };
  return date.toLocaleDateString(DATE_LOCALE_MAP[locale], options ?? defaultOpts);
}
