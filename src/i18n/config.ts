// Languages of the site. English is the source: every text exists in English
// first, and German and Spanish fall back to it key by key.
//
// Every switch about languages is one line in this file (see
// src/i18n/README.md, "Switches"). Nothing else needs to change to publish.
//
// Owner decisions: German addresses the reader with «du» (both sites, mails
// included; 2026-12-28, before that «Sie»), and with «ihr» where a school, an
// organisation or a family is meant as a whole; the legal pages keep «Sie».
// Spanish uses «usted» and is Latin American (es-419), not European
// (2026-12-01). The address form is a matter of the text alone; no code switch
// depends on it.

import { countryHint, homeRedirect } from "./country";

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
const PUBLISHED: readonly Locale[] = ["en", "de", "es"];

const fromEnv = (process.env.I18N_LOCALES ?? "").split(",").map((s) => s.trim()).filter(isLocale);
export const enabledLocales: readonly Locale[] = fromEnv.length
  ? [defaultLocale, ...fromEnv.filter((l) => l !== defaultLocale)]
  : PUBLISHED;

/** Publishing a language page by page: a language listed here gets only these
 *  pages (English paths, e.g. de: ["/", "/privacy/", "/imprint/"]); its other
 *  pages are not built, and links from its pages go to the English ones. A
 *  published language that is not listed gets every translated page. */
export const onlyPages: Partial<Record<Locale, readonly string[]>> = {
  // German (2026-12-27): every page. The privacy statement and the imprint are the binding texts.
  de: ["/", "/service/", "/request-access/", "/modules/", "/app/", "/technology/", "/voice-room/", "/privacy/", "/imprint/", "/404/"],
  // Spanish: every page. The legal texts are translations; the German ones bind.
  es: ["/", "/service/", "/request-access/", "/modules/", "/app/", "/technology/", "/voice-room/", "/privacy/", "/imprint/", "/404/"],
};

/** Each language named in itself, as the switcher shows it. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  de: "Deutsch",
  es: "Español",
};

/** Locale for dates and numbers (Intl). Swiss formats for German, Latin
 *  American for Spanish (owner 2026-12-01): es-419 writes 1,234.5 and 35%,
 *  where es-ES would write 1234,5 and 35 %. The language tag itself (html lang,
 *  hreflang, the /es/ path) stays «es»: there is one Spanish version for every
 *  Spanish reader, and hreflang does not accept region 419 (Google). */
export const intlLocales: Record<Locale, string> = {
  en: "en-GB",
  de: "de-CH",
  es: "es-419",
};

/** og:locale per language (Open Graph: language_TERRITORY, ISO 3166 territory).
 *  Latin American Spanish has no such code: «419» is not a territory, and
 *  Facebook's own umbrella code es_LA is outside the standard (LA is Laos).
 *  null: the Spanish pages carry no og:locale tags at all and are not listed
 *  as og:locale:alternate elsewhere; previews still read the html lang. */
export const ogLocales: Record<Locale, string | null> = {
  en: "en_GB",
  de: "de_CH",
  es: null,
};

/** One-time hint for visitors whose browser prefers a published language
 *  other than the page's: "This page is also in German". Off: no hint, no
 *  script. No automatic redirect either way (plan, decision 3). */
const HINT = false;
export const languageHint = HINT || countryHint || homeRedirect || process.env.I18N_HINT === "1";   // I18N_HINT=1: test builds only; country switches: country.ts

/** Links to entrosana.app from a German or Spanish page carry the language as
 *  this query parameter (https://entrosana.app/start?lang=de), so the Hub can
 *  open in the same language. null: links stay bare. English links never get it. */
export const appLangParam: string | null = "lang";

/** Languages entrosana.app itself is published in. The line under a button that opens
 *  the platform follows it (components/HubLangNote.astro): «opens in the same language»
 *  where the platform has the page's language, «not in this language yet» where it has
 *  not. English and German; this commit goes live on the day the platform
 *  publishes German, not before. Add a language here in the same release in which the
 *  platform publishes it. */
export const appLocales: readonly Locale[] = ["en", "de"];

/** Which language of the legal texts (imprint, privacy) is binding. Every other
 *  language, English included, shows a note pointing to it as soon as that text
 *  exists and is published; null shows no note (owner, plan decision 5;
 *  confirmed by the manager 2026-12-27). */
export const bindingLegalLocale: Locale | null = "de";

export function isLocale(s: string | undefined): s is Locale {
  return (locales as readonly string[]).includes(s ?? "");
}
