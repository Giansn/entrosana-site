// URLs per language. English keeps today's paths (/modules/); the other
// languages sit under their prefix (/de/modules/). Paths here are without the
// base path; `href()` in lib/site.ts adds it.

import { appLangParam, defaultLocale, enabledLocales, isLocale, onlyPages, type Locale } from "./config";
import { href, pagePath } from "../lib/site";

/** Language of a request, read from the first path segment. */
export function localeOf(url: URL): Locale {
  const first = pagePath(url).split("/")[1];
  return isLocale(first) && first !== defaultLocale ? first : defaultLocale;
}

/** The page's path with any language prefix removed: "/de/modules/" → "/modules/". */
export function unprefixed(path: string): string {
  const m = path.match(/^\/([a-z]{2})(\/.*)$/);
  return m && isLocale(m[1]) && m[1] !== defaultLocale ? m[2] : path;
}

// Pages that exist in the other languages: src/pages/[lang]/<page>.astro.
// A page without one stays English for everyone, and links to it from a
// German page point at the English page instead of a 404.
const translated = new Set(
  Object.keys(import.meta.glob("/src/pages/**/*.astro"))
    .filter((f) => f.startsWith("/src/pages/[lang]/"))
    .map((f) => f.slice("/src/pages/[lang]".length).replace(/\.astro$/, "").replace(/(^|\/)index$/, "$1").replace(/\/?$/, "/")),
);

/** The page of a link, without its ?query and #fragment: "/request-access/?interest=pilot" → "/request-access/". */
const pageOf = (path: string) => path.split(/[?#]/)[0];

/** Whether a page (English path, e.g. "/modules/") has a version per language. */
export function isTranslated(path: string): boolean {
  return translated.has(pageOf(path));
}

/** Whether a page has its own version in `lang` in this build: English always;
 *  another language once it is published (enabledLocales), the page has a
 *  [lang] route, and the language is not limited to other pages (onlyPages). */
export function isPublished(lang: Locale, path: string): boolean {
  if (lang === defaultLocale) return true;
  const p = pageOf(path);
  const only = onlyPages[lang];
  return enabledLocales.includes(lang) && isTranslated(p) && (!only || only.includes(p));
}

/** Same page in another language: localePath("de", "/modules/") → "/de/modules/".
 *  Pages without a translated version, and languages not yet published, keep
 *  the English path. */
export function localePath(lang: Locale, path: string): string {
  if (/^(?:[a-z]+:|#|\/\/)/i.test(path)) return path;
  const p = unprefixed(path.startsWith("/") ? path : `/${path}`);
  return lang !== defaultLocale && isPublished(lang, p) ? `/${lang}${p}` : p;
}

/** Link maker for one page language: to("/modules/") → base path + the
 *  page in that language (or the English page, if it has no translation). */
export function linker(lang: Locale) {
  return (path: string) => href(localePath(lang, path));
}

/** A link to entrosana.app from a page in `lang`: German and Spanish pages
 *  pass their language on (config: appLangParam); English links stay as they are. */
export function appLink(url: string, lang: Locale): string {
  if (lang === defaultLocale || !appLangParam) return url;
  const u = new URL(url);
  u.searchParams.set(appLangParam, lang);
  return u.toString();
}

/** This page in every published language, for hreflang and the switcher.
 *  Empty for a page that exists in English only. */
export function alternatesOf(url: URL): { lang: Locale; path: string }[] {
  const p = unprefixed(pagePath(url));
  const versions = enabledLocales.filter((lang) => isPublished(lang, p));
  return versions.length > 1 ? versions.map((lang) => ({ lang, path: localePath(lang, p) })) : [];
}

/** getStaticPaths for src/pages/[lang]/…: one page per published language
 *  other than English. Empty while only English is enabled, so nothing is built.
 *  Astro passes the route ("/[lang]/hub"), which names the page for onlyPages. */
export function translatedPaths(opts?: { routePattern?: string }) {
  const page = opts?.routePattern ? (opts.routePattern.replace(/^\/\[lang\]/, "") + "/").replace(/\/+$/, "/") : undefined;
  return enabledLocales
    .filter((lang) => lang !== defaultLocale && (!page || isPublished(lang, page)))
    .map((lang) => ({ params: { lang } }));
}
