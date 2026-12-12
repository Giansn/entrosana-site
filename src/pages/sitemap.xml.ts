import type { APIRoute } from "astro";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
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

// <lastmod> (2026-12-12): date of the last commit that touched the page's content, i.e. the page
// file, the views it imports and the text bundles (src/i18n/<name>) those views import. Layout,
// nav and styling changes do not count: search engines read lastmod as "the content changed".
// Uncommitted edits show up after the commit; without git the tag is left out.
const imports = (file: string, re: RegExp) => existsSync(file) ? [...readFileSync(file, "utf8").matchAll(re)].map((m) => m[1]) : [];
const lastmod = (page: string) => {
  const file = `src/pages/${page.replace(/^\.\//, "")}`;
  const views = imports(file, /from "(?:\.\.\/)+views\/(\w+)\.astro"/g).map((v) => `src/views/${v}.astro`);
  const texts = views.flatMap((v) => imports(v, /from "(?:\.\.\/)+i18n\/([\w-]+)"/g)).map((t) => `src/i18n/${t}`);
  const paths = [file, ...views, ...texts].filter((f) => existsSync(f));
  try {
    const d = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...paths], { encoding: "utf8" }).trim();
    return d ? d.slice(0, 10) : "";
  } catch { return ""; }
};
const fileOf = new Map(files.filter((f) => !f.startsWith("./[lang]/")).map((f) => [route(f), f]));

export const GET: APIRoute = ({ site }) => {
  const entry = (loc: string, siblings: string, mod = "") => `  <url><loc>${new URL(loc, site)}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ""}${siblings}</url>`;
  const urls = pages.flatMap((p) => {
    const mod = lastmod(fileOf.get(p) ?? "");
    if (!translated.has(p) || others.length === 0) return [entry(p, "", mod)];
    const versions = enabledLocales.filter((l) => isPublished(l, p)).map((l) => ({ l, loc: localePath(l, p) }));
    if (versions.length < 2) return [entry(p, "", mod)];
    const siblings = versions.map((v) => `<xhtml:link rel="alternate" hreflang="${v.l}" href="${new URL(v.loc, site)}"/>`).join("");
    return versions.map((v) => entry(v.loc, siblings, mod));
  }).join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${others.length ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ""}>\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
