// Languages of the site. English is the source: every text exists in English
// first, and German and Spanish fall back to it key by key.
//
// Every open decision about languages is one line in this file (see
// src/i18n/README.md, "Switches"). Nothing else needs to change to publish.

export const locales = ["en", "de", "es"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

// `enabledLocales` decides which languages get their own pages (/de/, /es/),
// a language switcher and hreflang links. Only English is built until a
// translation has been reviewed; adding "de" here is the switch that
// publishes the German pages.
//
// Test builds may override it without touching this line:
//   I18N_LOCALES=en,de,es astro build --outDir /tmp/i18n-test
// The deploy builds (console, deploy-com.sh) never set it.
const PUBLISHED: readonly Locale[] = ["en"];

const fromEnv = (process.env.I18N_LOCALES ?? "").split(",").map((s) => s.trim()).filter(isLocale);
export const enabledLocales: readonly Locale[] = fromEnv.length
  ? [defaultLocale, ...fromEnv.filter((l) => l !== defaultLocale)]
  : PUBLISHED;

/** Publishing a language page by page: a language listed here gets only these
 *  pages (English paths, e.g. de: ["/", "/privacy/", "/imprint/"]); its other
 *  pages are not built, and links from its pages go to the English ones. A
 *  published language that is not listed gets every translated page. */
export const onlyPages: Partial<Record<Locale, readonly string[]>> = {};

/** Each language named in itself, as the switcher shows it. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  es: "Español",
};

/** Locale for dates and numbers (Intl). Swiss formats for German. */
export const intlLocales: Record<Locale, string> = {
  en: "en-GB",
  de: "de-CH",
  es: "es-ES",
};

/** One-time hint for visitors whose browser prefers a published language
 *  other than the page's: "This page is also in German". Off: no hint, no
 *  script. No automatic redirect either way (plan, decision 3). */
const HINT = false;
export const languageHint = HINT || process.env.I18N_HINT === "1";   // I18N_HINT=1: test builds only

/** Links to entrosana.app from a German or Spanish page carry the language as
 *  this query parameter (https://entrosana.app/start?lang=de), so the Hub can
 *  open in the same language. null: links stay bare. English links never get it. */
export const appLangParam: string | null = "lang";

/** Which language of the legal texts (imprint, privacy) is binding. Pages in
 *  any other language except English show a note pointing to it; null shows
 *  no note (plan, decision 5). */
export const bindingLegalLocale: Locale | null = "de";

export function isLocale(s: string | undefined): s is Locale {
  return (locales as readonly string[]).includes(s ?? "");
}
