// Languages of the site. English is the source: every text exists in English
// first, and German and Spanish fall back to it key by key.
//
// `enabledLocales` decides which languages get their own pages (/de/, /es/),
// a language switcher and hreflang links. Only English is built until a
// translation has been reviewed; adding "de" here is the switch that
// publishes the German pages.

export const locales = ["en", "de", "es"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const enabledLocales: readonly Locale[] = ["en"];

/** Each language named in itself, as the switcher shows it. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  es: "Español",
};

export function isLocale(s: string | undefined): s is Locale {
  return (locales as readonly string[]).includes(s ?? "");
}
