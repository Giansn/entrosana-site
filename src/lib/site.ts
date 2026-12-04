// Shared site data: one place for URLs, navigation and the contact address,
// so naming stays consistent across nav, footer and pages.

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Internal link that respects the configured base path (GitHub Pages). */
export function href(path: string): string {
  if (/^(?:[a-z]+:|#|\/\/)/i.test(path)) return path;
  return BASE + (path.startsWith("/") ? path : `/${path}`);
}

/** Path of the current page without the base, always with a trailing slash. */
export function pagePath(url: URL): string {
  const p = url.pathname.slice(BASE.length) || "/";
  return p.endsWith("/") ? p : `${p}/`;
}

export const MAIL = "info@entrosana.com";

// entrosana.app links go to the page itself: the bare origin answers with a
// redirect to /start. Two repositories, two sources: the platform, the Hub at
// entrosana.app (Giansn/entrosana-app), and the tool collection (entrosana/hub).
export const ext = {
  hub: "https://entrosana.app/start",
  contribute: "https://entrosana.app/contribute",
  submit: "https://entrosana.app/contribute/submit",
  account: "https://entrosana.app/me",
  firstModule: "https://entrosana.app/modules/your-value-system",
  lp21Tool: "https://entrosana.app/tools/lehrplan21-citation",
  toolsSource: "https://github.com/entrosana/hub",
  hubSource: "https://github.com/Giansn/entrosana-app",
  lp21: "https://github.com/entrosana/hub/tree/main/lp21-mcp",
  arboro: "https://arboro.entrosana.com/demo",
  overviewDemo: "https://demo.entrosana.com/demo/",
  voiceRust: "https://github.com/entrosana/voice-room/tree/native-rust",
  voiceRoom: "https://voice.entrosana.com/#public",
  voiceSecurity: "https://voice.entrosana.com/security",
  voiceSource: "https://github.com/entrosana/voice-room",
} as const;

/** Primary navigation. One name per area, used everywhere on the site; the
 *  names are in src/i18n/ui (`key`). `sub`: a dropdown under the entry, each
 *  item a section of that page (`hash` = the section id) or, with `url`, a page
 *  of its own elsewhere (the overview tool demo); `desc`: key of a one-line
 *  description with an example, shown under the item. */
export const nav: readonly { href: string; key: string; sub?: readonly { hash?: string; url?: string; key: string; desc?: string }[] }[] = [
  { href: "/modules/", key: "nav.modules" },
  { href: "/service/", key: "nav.service", sub: [
    { hash: "consulting", key: "nav.service.consulting", desc: "nav.service.consulting.desc" },
    { url: ext.overviewDemo, key: "nav.service.overview", desc: "nav.service.overview.desc" },
    { hash: "tool-apps", key: "nav.service.apps", desc: "nav.service.apps.desc" },
    { hash: "tool-mcp", key: "nav.service.mcp", desc: "nav.service.mcp.desc" },
  ] },
  { href: "/app/", key: "nav.hub" },
  { href: "/about/", key: "nav.about", sub: [
    { hash: "team", key: "nav.about.team" },
    { hash: "philosophy", key: "nav.about.philosophy" },
  ] },
];

/** Values of the "Interested in" field; `?interest=<id>` preselects one. The
 *  labels are in src/i18n/form (`interest.<id>`). */
export const interests = [
  "modules", "accounting", "hr", "consulting", "offer", "hub", "contributing", "partnership",
  "track",   // id kept for old ?interest= links
  "other",
] as const;
