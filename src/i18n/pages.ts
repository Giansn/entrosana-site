// Which texts a page is made of, so the site can say plainly when a page in
// German or Spanish still shows English: in the language switcher before the
// click ("not translated yet, shown in English") and on the page itself.
// Legal pages are whole files (src/legal/<page>.<lang>.html) with their own
// note on the page (views/Legal.astro); for the switcher and the hint they
// count as translated when the language has its own file (pageShare).

import { defaultLocale, type Locale } from "./config";
import type { Bundle, Dict } from "./t";
import { bundle as home } from "./home";
import { bundle as modules } from "./modules";
import { bundle as service } from "./service";
import { bundle as hub } from "./hub";
import { bundle as voiceRoom } from "./voice-room";
import { bundle as about } from "./about";
import { bundle as requestAccess } from "./request-access";
import { bundle as notfound } from "./notfound";
import { bundle as form } from "./form";
import { bundle as moduleForm } from "./module-form";
import { bundle as figures } from "./figures";
import { ui } from "./ui";

const pageBundles: Record<string, Bundle<Dict>[]> = {
  "/": [home],
  "/modules/": [modules, moduleForm],
  "/service/": [service, figures],
  "/app/": [hub],
  "/voice-room/": [voiceRoom],
  "/about/philosophy/": [about],
  "/about/team/": [about],
  "/request-access/": [requestAccess, form],
  "/404/": [notfound],
};

/** Share of a page's texts that exist in `lang` (0 to 1). English: 1.
 *  undefined for a page that is not made of bundles (legal pages). */
export function translatedShare(path: string, lang: Locale): number | undefined {
  const bundles = pageBundles[path.split("#")[0]];
  if (!bundles) return undefined;
  if (lang === defaultLocale) return 1;
  let all = 0, done = 0;
  for (const b of bundles) {
    const local = (b[lang] ?? {}) as Dict;
    for (const k of Object.keys(b.en)) { all++; if (local[k] !== undefined) done++; }
  }
  return all ? done / all : 1;
}

// legal pages: translated means the language has its own text file
const legalFiles = Object.keys(import.meta.glob("/src/legal/*.html"));
const legalPages: Record<string, string> = { "/privacy/": "privacy", "/imprint/": "imprint" };

/** How much of a page a visitor gets in `lang` (0 to 1), for every kind of page:
 *  bundle pages by their texts, legal pages by their file, anything else 1.
 *  The language switcher goes by this: it says "shown in English" at 0. */
export function pageShare(path: string, lang: Locale): number {
  if (lang === defaultLocale) return 1;
  const p = path.split("#")[0];
  const legal = legalPages[p];
  if (legal) return legalFiles.includes(`/src/legal/${legal}.${lang}.html`) ? 1 : 0;
  return translatedShare(p, lang) ?? 1;
}

/** Whether a visitor gets this page entirely in `lang`: every text of the page
 *  (pageShare === 1) and every text of the header and footer around it (the ui
 *  bundle). Only then does the one-time hint offer the language: «this page is
 *  also available in German» must be true for the whole screen. */
export function fullyTranslated(path: string, lang: Locale): boolean {
  if (lang === defaultLocale) return true;
  const chrome = (ui[lang] ?? {}) as Dict;
  return pageShare(path, lang) === 1 && Object.keys(ui.en).every((k) => chrome[k] !== undefined);
}
