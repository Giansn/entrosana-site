// Context for translators: where a text appears and how long it may get.
// Used by tools/i18n-worksheet.mjs for the "page", "where", "max" and "note"
// columns. Lengths are characters; "max" is only set where the layout is tight
// (measured with the pseudo-locale at 390, 760 and 1366 px, 2026-12-01).

/** Bundle → the page(s) it appears on. */
export const pages = {
  home: "/ (home)",
  hub: "/app/",
  "voice-room": "/voice-room/",
  service: "/service/ (back office)",
  technology: "/technology/ (footer link only)",
  modules: "/modules/",
  "request-access": "/request-access/",
  notfound: "404 page",
  legal: "/imprint/ and /privacy/",
  ui: "every page: header, footer, page titles",
  form: "/request-access/ form (some texts also in the /modules/ form)",
  "module-form": "/modules/ form (#request)",
  figures: "/app/ and /technology/ (figures)",
};
const figurePages = { stack: "/app/ (platform figure, in the row «How the platform is built»)", layers: "/technology/ (data figure, #data)", table: "/technology/ (deploy table, #deploy)" };

/** Worksheet order: the order a visitor meets the texts. */
export const order = ["ui", "home", "hub", "voice-room", "service", "technology", "modules", "request-access", "form", "module-form", "figures", "notfound", "legal"];

// [pattern on "bundle:key", where, max (number = characters, "x1.3" = 1.3 × English), note]
// First match wins for where/max; every matching note is added.
export const rules = [
  [/^ui:nav\.(modules|service|hub)$/, "header menu item", "x1.25", "All four header items (Modules, Back office, Platform, Get in touch) together must stay under about 42 characters, or the header breaks between 760 and 860 px."],
  [/^ui:nav\.cta$/, "header button (pill) and footer link", "x1.15", "See nav.modules: the header items share one line."],
  [/^ui:nav\..*Aria$|Aria$|\.aria$/, "screen-reader label (not visible)", null, null],
  [/^ui:meta\.titleFormat$/, "browser tab and search result title pattern", null, "Keep {title}. Usually unchanged: «{title} | entrosana»."],
  [/^ui:skip$/, "skip link (keyboard users, visible on focus)", null, null],
  [/^ui:nav\.menu$/, "menu button on phones (screen-reader label)", null, null],
  [/^ui:theme\./, "theme switch: tooltip / screen-reader label", null, null],
  [/^ui:lang\.(onlyEnglish|notYet)$/, "language list (header, phone menu, footer): small note beside a language name", 44, "Lower case, no full stop: it follows the name of a language."],
  [/^ui:lang\.fallback\./, "note at the top of a page whose texts are still English", null, null],
  [/^ui:lang\.hub(Same|English)$/, "small line under a button that opens the platform (German and Spanish pages only)", null, null],
  [/^ui:foot\.language$/, "footer: heading of the language list (two or more languages published)", 20, null],
  [/^ui:hint\./, "one-time language hint bar (off by default)", null, "Speaks to readers of YOUR language on a page in another language: name your own language (German: «Diese Seite gibt es auch auf Deutsch.»)."],
  [/^ui:og\./, "text in the link preview image (og:image, 1200×630)", "x1.2", "After translating, run node tools/og-image.mjs <lang> to draw public/og.<lang>.png."],
  [/^ui:foot\.languages$/, "footer, plain list", null, "The three languages, named in your language."],
  [/^ui:foot\./, "footer", null, null],
  [/^voice-room:|^technology:tech\.tools\.apps\./, "Voice Room page or a link to it", null, "«Voice Room» is a product name: keep it exactly «Voice Room» in every language (not «Sprachraum», not «sala de voz»)."],
  [/:meta\.title$|\.meta\.title$/, "browser tab and search result title (the site adds « | entrosana»)", 55, null],
  [/:meta\.description$|\.meta\.description$/, "search result snippet and link previews", 160, null],
  [/\.eyebrow$|:eyebrow$/, "small capitals label above a heading", "x1.4", null],
  [/:hero\.title\d?$/, "main page heading (large)", "x1.3", null],
  [/\.title_html$/, "section heading with a line break (<br />)", "x1.3", null],
  [/\.title$|:title$/, "heading", null, null],
  [/\.lede$|:lede$/, "lead paragraph under the main heading", null, null],
  [/\.chip$/, "status pill next to a card heading", 22, null],
  [/:hero\.fact\d$/, "fact under the home hero (mono, small)", "x1.3", null],
  [/\.(cta|open|offer|request|try|tryModule|source|repo|account|contribute|consulting|showcase|learn|privacy|where|link)$/, "button or text link", "x1.35", null],
  [/^figures:table\./, "deploy table cell (mono); on phones also the inline label", 14, null],
  [/^figures:(stack|layers)\./, "figure label (mono, small, inside a drawn box)", "x1.35", null],
  [/\.k$/, "fact label (mono, one line)", 28, null],
  [/\.v(_html)?$/, "fact text", null, null],
  [/\.for$/, "small line under a card heading", null, null],
  [/\.q$/, "title of an expandable row (the deeper layer): a question or a plain title, best on one line", 60, null],
  [/\.a(_html)?$|:tech\.conn\.p\d$|:more\.partners\.p\d(_html)?$/, "text inside an expandable row", null, null],
  [/\.short$/, "one sentence on a card (first layer)", "x1.3", null],
  [/:areas\.more$/, "small toggle on each area card", "x1.3", null],
  [/^form:messageHint$|^module-form:detailsHint$/, "hint under a field label, always visible", null, null],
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

// Binding wording (owner, 2026-12-27): every offer and term is defined once and means one thing. Each rule is
// matched against the English text, so the definition travels with every text that uses the term and no list of
// keys has to be kept by hand. The worksheet prints it in the note column, as a term base does beside a segment.
// [pattern on the English text, note]
export const wording = [
  [/\bconsulting\b/i, "Term «consulting»: its own offer, advice on how an organisation communicates, how its work flows and how it is structured. Not a pilot and not the first step of one. One word for it everywhere."],
  [/\bpilots?\b/i, "Term «pilot»: an experimental service tailored to one customer and tried for a set time. A pilot can come out of consulting; it is not the same thing. One word for it everywhere."],
  [/\bplatform\b/i, "Term «platform»: entrosana.app. One word for it everywhere; never «the app» or «the Hub»."],
  [/\bmodules?\b/i, "Term «module»: a learning module (a lesson package). One word for it everywhere."],
  [/\bLLMs?\b|\blanguage models?\b/i, "Term «LLM»: say LLM or large language model (German «LLM» or «grosses Sprachmodell»), never «AI» or «KI». Spell it out where the English does."],
  [/\bprices?\b|\bincome\b/i, "Term «price»: agreed together, according to income, for all services; lack of money keeps no one out. Never «fixed price» or «reduced price»."],
];

// Notes on single keys, independent of layout.
export const notes = {
  "modules:avail.module": "Module name, glossary: «Value System» (singular).",
  "home:trust.people.body": "Personal name stays as written.",
  "home:doors.hub.open": "Fixed label everywhere: «Open the platform». The → stays.",
  "home:short.contribute.open": "Fixed label everywhere: «Open the platform».",
  "hub:hero.open": "Fixed label everywhere: «Open the platform». The → stays.",
  "hub:do.find.link": "Link to the first module; «Value System» is the module's name.",
  "modules:more.open": "Fixed label everywhere: «Open the platform». The → stays.",
  "request-access:other.hub.open": "Fixed label everywhere: «Open the platform». The → stays.",
  "home:trust.pilot.body": "«does not change» / «stays the same»: the price we agreed holds until the end date. Do not shorten this to «fixed price» (German «Festpreis», «Fixpreis»).",
  "home:short.cost.a": "«does not change» / «stays the same»: the price we agreed holds until the end date. Do not shorten this to «fixed price» (German «Festpreis», «Fixpreis»).",
  "service:price.body": "«does not change» / «stays the same»: the price we agreed holds until the end date. Do not shorten this to «fixed price» (German «Festpreis», «Fixpreis»).",
  "voice-room:account.subject": "Subject line of the e-mail that the address in «Your own account» opens in the visitor's mail program. Plain text, no markup; keep «Voice Room».",
  "service:options.not": "Column head; the cell reads on from it: «Not worth it if … no one can look after a server.»",
  "hub:part.account": "Account, never «profile» (glossary).",
  "hub:part.body": "Owner rule: «track» never appears visibly; the English says «new area».",
  "ui:nav.cta": "One label for the contact page everywhere (header, home, footer, closing blocks).",
  "ui:og.residency": "Third line of the link preview image: the four offers, in this order (learning modules, consulting, pilots, platform). The key keeps its old name.",
  "ui:og.alt": "Read out instead of the link preview image; says what the image shows.",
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
  for (const [re, note] of wording) if (re.test(english.replace(/<[^>]*>/g, " "))) extra.push(note);
  if (notes[id]) extra.push(notes[id]);
  const fig = bundle === "figures" && figurePages[id.split(":")[1].split(".")[0]];
  return { page: fig || pages[bundle] || (bundle === "legal-file" ? "/" + id.split(":")[1].split("#")[0] + "/" : ""), where, max, note: [...new Set(extra)].join(" ") };
}
