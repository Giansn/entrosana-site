// Context for translators: where a text appears and how long it may get.
// Used by tools/i18n-worksheet.mjs for the "page", "where", "max" and "note"
// columns. Lengths are characters; "max" is only set where the layout is tight
// (measured with the pseudo-locale at 390, 760 and 1366 px, 2026-12-01).

/** Bundle → the page(s) it appears on. */
export const pages = {
  home: "/ (home)",
  hub: "/hub/",
  service: "/service/ (back office)",
  modules: "/modules/",
  "request-access": "/request-access/",
  notfound: "404 page",
  legal: "/imprint/ and /privacy/",
  ui: "every page: header, footer, page titles",
  form: "/request-access/ form (some texts also in the /modules/ form)",
  "module-form": "/modules/ form (#request)",
  figures: "/ and /service/ (figures)",
};
const figurePages = { stack: "/ (Hub figure)", layers: "/service/ (data figure, #data)", table: "/service/ (deploy table, #deploy)" };

/** Worksheet order: the order a visitor meets the texts. */
export const order = ["ui", "home", "hub", "service", "modules", "request-access", "form", "module-form", "figures", "notfound", "legal"];

// [pattern on "bundle:key", where, max (number = characters, "x1.3" = 1.3 × English), note]
// First match wins for where/max; every matching note is added.
export const rules = [
  [/^ui:nav\.(modules|service|hub)$/, "header menu item", "x1.25", "All four header items (Modules, Back office, Hub, Request access) together must stay under about 42 characters, or the header breaks between 760 and 860 px."],
  [/^ui:nav\.cta$/, "header button (pill) and footer link", "x1.15", "See nav.modules: the header items share one line."],
  [/^ui:nav\..*Aria$|Aria$|\.aria$/, "screen-reader label (not visible)", null, null],
  [/^ui:meta\.titleFormat$/, "browser tab and search result title pattern", null, "Keep {title}. Usually unchanged: «{title} | entrosana»."],
  [/^ui:skip$/, "skip link (keyboard users, visible on focus)", null, null],
  [/^ui:nav\.menu$/, "menu button on phones (screen-reader label)", null, null],
  [/^ui:theme\./, "theme switch: tooltip / screen-reader label", null, null],
  [/^ui:hint\./, "one-time language hint bar (off by default)", null, "Speaks to readers of YOUR language on a page in another language: name your own language (German: «Diese Seite gibt es auch auf Deutsch.»)."],
  [/^ui:og\./, "text in the link preview image (og:image, 1200×630)", "x1.2", "After translating, run node tools/og-image.mjs <lang> to draw public/og.<lang>.png."],
  [/^ui:foot\.languages$/, "footer, plain list", null, "The three languages, named in your language."],
  [/^ui:foot\./, "footer", null, null],
  [/:meta\.title$|\.meta\.title$/, "browser tab and search result title (the site adds « | entrosana»)", 55, null],
  [/:meta\.description$|\.meta\.description$/, "search result snippet and link previews", 160, null],
  [/\.eyebrow$|:eyebrow$/, "small capitals label above a heading", "x1.4", null],
  [/:hero\.title\d?$/, "main page heading (large)", "x1.3", null],
  [/\.title_html$/, "section heading with a line break (<br />)", "x1.3", null],
  [/\.title$|:title$/, "heading", null, null],
  [/\.lede$|:lede$/, "lead paragraph under the main heading", null, null],
  [/\.chip$/, "status pill next to a card heading", 22, null],
  [/:hero\.fact\d$/, "fact under the home hero (mono, small)", "x1.3", null],
  [/\.(cta|open|offer|request|try|source|repo|account|contribute|showcase|learn|where|link)$/, "button or text link", "x1.35", null],
  [/^figures:table\./, "deploy table cell (mono); on phones also the inline label", 14, null],
  [/^figures:(stack|layers)\./, "figure label (mono, small, inside a drawn box)", "x1.35", null],
  [/\.k$/, "fact label (mono, one line)", 28, null],
  [/\.v(_html)?$/, "fact text", null, null],
  [/\.for$/, "small line under a card heading", null, null],
  [/^form:interest\./, "option in the «Interested in» list", 52, "The English label is what the inbox receives; yours is what the visitor sees."],
  [/^form:err\./, "error from the server, shown under the form", null, "The English is the server's own message, shown as it comes; a full sentence is fine here."],
  [/^form:/, "contact form", null, null],
  [/^module-form:(org|area)\./, "option in a form list", 32, "The English label is what the inbox receives."],
  [/^module-form:/, "module request form", null, null],
  [/^legal:privacy\.otherVersion$/, "link at the end of the privacy lede", null, "Names the OTHER version: on the German page «English version»; on the Spanish page it links to the German (binding) version, so name that."],
  [/^legal:bindingNote_html$/, "note above a translated legal text", null, "Shown only on pages in a language whose legal text is not binding (Spanish). Keep the link."],
  [/^legal:fallbackNote$/, "note above a legal text that is still in English", null, null],
  [/^legal-file:/, "legal text, one paragraph or heading per row", null, "Legal text: keep every tag and link exactly; translate the words. The file is written only when every row of the page is filled. German is the binding version (config: bindingLegalLocale)."],
  [/_html$/, "paragraph with a link or emphasis", null, null],
];

// Notes on single keys, independent of layout.
export const notes = {
  "hub:part.body": "Owner rule: «track» never appears visibly. The English still says «new track»; translate as a new subject area and flag the English for the owner.",
  "modules:avail.module": "Module name, glossary: «Value System» (singular).",
  "home:status.founder": "Personal name stays as written.",
  "home:hub.open": "Fixed label everywhere: «Open the Hub» (glossary). The → stays.",
  "hub:hero.open": "Fixed label everywhere: «Open the Hub» (glossary). The → stays.",
  "hub:does.console.link": "Fixed label everywhere: «Open the Hub» (glossary).",
  "modules:market.open": "Fixed label everywhere: «Open the Hub» (glossary).",
  "hub:part.account": "Account, never «profile» (glossary).",
};

/** Context for one "bundle:key" (or "legal-file:<page>#<n>") and its English text. */
export function contextOf(id, english) {
  const [bundle] = id.split(":");
  let where = "", max = "";
  const extra = [];
  for (const [re, w, m, note] of rules) {
    if (!re.test(id)) continue;
    if (!where && w) { where = w; if (m) max = typeof m === "number" ? m : Math.ceil(english.length * Number(m.slice(1))); }
    if (note) extra.push(note);
  }
  if (/\{\w+\}/.test(english)) extra.push("Keep the {placeholders}: the page puts addresses there.");
  if (notes[id]) extra.push(notes[id]);
  const fig = bundle === "figures" && figurePages[id.split(":")[1].split(".")[0]];
  return { page: fig || pages[bundle] || (bundle === "legal-file" ? "/" + id.split(":")[1].split("#")[0] + "/" : ""), where, max, note: [...new Set(extra)].join(" ") };
}
