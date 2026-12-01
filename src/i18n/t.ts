// Texts per language. A bundle is one area of the site (the shared chrome,
// one page, the forms) with one JSON file per language: en.json holds every
// key, de.json and es.json hold what is translated so far. A key missing in
// German or Spanish shows in English, so a half-translated page never shows
// an empty spot.
//
// Values may carry `{name}` placeholders. Keys ending in `_html` hold markup
// (links, emphasis) and are rendered with set:html; they are our own texts,
// never user input.

import type { Locale } from "./config";

export type Dict = Record<string, string>;
export type Bundle<E extends Dict> = { en: E } & { [L in Exclude<Locale, "en">]?: Partial<E> };

export type T<E extends Dict> = (key: keyof E & string, vars?: Record<string, string | number>) => string;

export function translator<E extends Dict>(bundle: Bundle<E>, lang: Locale): T<E> {
  const local = lang === "en" ? undefined : (bundle[lang] as Partial<E> | undefined);
  return (key, vars) => {
    const s = local?.[key] ?? bundle.en[key];
    if (s === undefined) throw new Error(`i18n: no English text for "${key}"`);
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
  };
}

/** All texts of a bundle in one language, resolved with the English fallback:
 *  what an island gets as a prop, so it ships no other language. */
export function resolved<E extends Dict>(bundle: Bundle<E>, lang: Locale): E {
  const t = translator(bundle, lang);
  return Object.fromEntries(Object.keys(bundle.en).map((k) => [k, t(k)])) as E;
}
