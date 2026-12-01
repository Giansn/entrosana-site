import type { APIRoute } from "astro";
import { enabledLocales, defaultLocale } from "../i18n/config";
import { isPublished, localePath } from "../i18n/paths";

// One <url> per page in src/pages, so a new page cannot be left out. Kept out:
// the 404 page; the redirects from the June 2026 version are config, not pages.
// Paths end in a slash, like the canonical URLs in Layout.astro.
// Pages under [lang]/ are the same pages in the other published languages:
// they appear once per language, and every version lists its siblings
// (xhtml:link), which is how search engines pair them.
const files = Object.keys(import.meta.glob("./**/*.astro"));
const route = (f: string) => {
  const p = f.replace(/^\.\//, "/").replace(/\.astro$/, "").replace(/(^|\/)index$/, "$1");
  return p.endsWith("/") ? p : `${p}/`;
};
// /privacy/de/ turns into a redirect to /de/privacy/ once German is published.
const moved = isPublished("de", "/privacy/") ? ["/privacy/de/"] : [];
const pages = files.filter((f) => !f.startsWith("./[lang]/")).map(route).filter((p) => p !== "/404/" && !moved.includes(p)).sort();
const translated = new Set(files.filter((f) => f.startsWith("./[lang]/")).map((f) => route(f.slice("./[lang]".length))));
const others = enabledLocales.filter((l) => l !== defaultLocale);

export const GET: APIRoute = ({ site }) => {
  const entry = (loc: string, siblings: string) => `  <url><loc>${new URL(loc, site)}</loc>${siblings}</url>`;
  const urls = pages.flatMap((p) => {
    if (!translated.has(p) || others.length === 0) return [entry(p, "")];
    const versions = enabledLocales.filter((l) => isPublished(l, p)).map((l) => ({ l, loc: localePath(l, p) }));
    if (versions.length < 2) return [entry(p, "")];
    const siblings = versions.map((v) => `<xhtml:link rel="alternate" hreflang="${v.l}" href="${new URL(v.loc, site)}"/>`).join("");
    return versions.map((v) => entry(v.loc, siblings));
  }).join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${others.length ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ""}>\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
