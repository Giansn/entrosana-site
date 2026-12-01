#!/usr/bin/env node
// Worksheets for translators: one CSV file per language with every text of the
// site, and the way back into the bundles.
//
//   node tools/i18n-worksheet.mjs export de [--out FILE]   write the German worksheet
//   node tools/i18n-worksheet.mjs import FILE [--dry]      read a filled worksheet back
//
// Default file: ~/entrosana-i18n/worksheets/com/<lang>.csv (outside the repo).
//
// Columns: id, page, where, max, english, <lang>, status, note. Translators fill
// the <lang> column only. The file opens in LibreOffice, Excel or Numbers
// (UTF-8, comma separated). Rows:
//   <bundle>:<key>          a text of the site (src/i18n/<bundle>/en.json)
//   legal-file:<page>#<n>   one block of a legal text (src/legal/<page>.en.html);
//                           the translated file is written only once every block
//                           of the page is filled
//
// Import writes src/i18n/<bundle>/<lang>.json (key order as in English) and
// marks each imported text as translated from today's English, as
// `i18n-check --mark` does. A row whose English no longer matches the site's is
// written but not marked: the check then reports it, and someone looks at it.
// An emptied cell removes the translation (the page shows English there). At
// the end the check runs.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { contextOf, order } from "./i18n-context.mjs";

const ROOT = new URL("../src/i18n/", import.meta.url).pathname;
const LEGAL = new URL("../src/legal/", import.meta.url).pathname;
const SOURCES = join(ROOT, "sources.json");
const LANGS = ["de", "es"];
const COLS = ["id", "page", "where", "max", "english", "LANG", "status", "note"];

const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const tags = (s) => [...s.matchAll(/<\/?([a-z]+)/g)].map((m) => m[0]).sort().join(",");
const bundles = () => readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(ROOT, d.name, "en.json"))).map((d) => d.name).sort();

// legal texts: one block per top-level element (a block may span lines)
const blocks = (html) => html.replace(/\n$/, "").split(/\n(?=<(?:p|h2|h3|ul|ol|table)[\s>])/);
const legalPages = () => readdirSync(LEGAL).filter((f) => f.endsWith(".en.html")).map((f) => f.slice(0, -".en.html".length)).sort();

// ── CSV ────────────────────────────────────────────────────────────────────
const cell = (v) => { const s = String(v ?? ""); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function parseCsv(text) {
  const rows = []; let row = [], f = "", q = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { f += '"'; i++; }
      else if (c === '"') q = false;
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(f); rows.push(row); row = []; f = "";
    } else f += c;
  }
  if (f !== "" || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((x) => x !== ""));
}

// ── export ─────────────────────────────────────────────────────────────────
function exportSheet(lang, out) {
  const sources = read(SOURCES);
  const lines = [COLS.map((c) => (c === "LANG" ? lang : c)).join(",")];
  let n = 0, done = 0;
  const rank = (b) => (order.includes(b) ? order.indexOf(b) : order.length);
  for (const b of bundles().sort((x, y) => rank(x) - rank(y) || x.localeCompare(y))) {
    const en = read(join(ROOT, b, "en.json"));
    const tr = read(join(ROOT, b, `${lang}.json`));
    const marks = sources[lang]?.[b] ?? {};
    for (const [k, v] of Object.entries(en)) {
      const id = `${b}:${k}`;
      const c = contextOf(id, v);
      const status = !(k in tr) ? "missing" : marks[k] === hash(v) ? "done" : marks[k] ? "STALE: English changed" : "unreviewed";
      lines.push([id, c.page, c.where, c.max, v, tr[k] ?? "", status, c.note].map(cell).join(","));
      n++; if (k in tr) done++;
    }
  }
  for (const page of legalPages()) {
    const en = blocks(readFileSync(join(LEGAL, `${page}.en.html`), "utf8"));
    const own = existsSync(join(LEGAL, `${page}.${lang}.html`)) ? blocks(readFileSync(join(LEGAL, `${page}.${lang}.html`), "utf8")) : null;
    en.forEach((v, i) => {
      const id = `legal-file:${page}#${i + 1}`;
      const c = contextOf(id, v);
      // an existing translated legal file is the owner's own text: shown, but kept as it is
      const target = own && own.length === en.length ? own[i] : "";
      lines.push([id, c.page, c.where, "", v, target, own ? "exists: src/legal/" + `${page}.${lang}.html` : "missing", c.note].map(cell).join(","));
      n++; if (own) done++;
    });
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, "\uFEFF" + lines.join("\r\n") + "\r\n");
  console.log(`${out}: ${n} rows, ${done} already translated`);
}

// ── import ─────────────────────────────────────────────────────────────────
function importSheet(file, dry) {
  const rows = parseCsv(readFileSync(file, "utf8"));
  const head = rows.shift();
  const lang = head[5];
  if (!LANGS.includes(lang) || head[0] !== "id" || head[4] !== "english") {
    console.error(`${file}: not a worksheet (header must be ${COLS.map((c) => (c === "LANG" ? "<de|es>" : c)).join(",")})`);
    process.exit(2);
  }
  const sources = read(SOURCES);
  sources[lang] ??= {};
  const byBundle = {}, legal = {}, problems = [];
  let written = 0, removed = 0, unmarked = 0;
  for (const r of rows) {
    const [id, , , , english, target = ""] = r;
    const t = target.trim();
    if (id.startsWith("legal-file:")) {
      const [page, n] = id.slice("legal-file:".length).split("#");
      (legal[page] ??= {})[Number(n)] = { english, t };
      continue;
    }
    const [b, k] = [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)];
    const en = (byBundle[b] ??= { en: read(join(ROOT, b, "en.json")), tr: read(join(ROOT, b, `${lang}.json`)), changed: false }).en;
    const tr = byBundle[b].tr;
    if (!(k in en)) { problems.push(`${id}: no longer in English, skipped`); continue; }
    if (!t) {
      if (k in tr) { delete tr[k]; byBundle[b].changed = true; removed++; if (sources[lang][b]) delete sources[lang][b][k]; }
      continue;
    }
    if (placeholders(en[k]) !== placeholders(t)) { problems.push(`${id}: placeholders {${placeholders(en[k])}} expected, found {${placeholders(t)}}; skipped`); continue; }
    if (k.endsWith("_html") ? tags(en[k]) !== tags(t) : /[<>]/.test(t)) { problems.push(`${id}: markup differs from the English; skipped`); continue; }
    if (tr[k] === t && sources[lang][b]?.[k] === hash(en[k])) continue;   // unchanged and marked
    tr[k] = t; byBundle[b].changed = true; written++;
    sources[lang][b] ??= {};
    if (english === en[k]) sources[lang][b][k] = hash(en[k]);
    else { delete sources[lang][b][k]; unmarked++; problems.push(`${id}: the English changed since this worksheet was made; written, not marked (review, then i18n-check --mark)`); }
  }
  for (const [b, x] of Object.entries(byBundle)) {
    if (!x.changed) continue;
    const ordered = Object.fromEntries(Object.keys(x.en).filter((k) => k in x.tr).map((k) => [k, x.tr[k]]));
    if (sources[lang][b]) sources[lang][b] = Object.fromEntries(Object.entries(sources[lang][b]).sort(([a], [c]) => a.localeCompare(c)));
    if (!dry) writeFileSync(join(ROOT, b, `${lang}.json`), JSON.stringify(ordered, null, 2) + "\n");
  }
  for (const [page, parts] of Object.entries(legal)) {
    const enFile = join(LEGAL, `${page}.en.html`), out = join(LEGAL, `${page}.${lang}.html`);
    const en = blocks(readFileSync(enFile, "utf8"));
    const filled = en.map((v, i) => parts[i + 1]?.t ?? "");
    if (existsSync(out)) {
      if (filled.some((v, i) => v && v !== blocks(readFileSync(out, "utf8"))[i])) problems.push(`legal-file:${page}: src/legal/${page}.${lang}.html exists and was not overwritten; change it in the file or the console`);
      continue;
    }
    if (filled.every((v) => !v)) continue;
    const missing = filled.map((v, i) => (v ? 0 : i + 1)).filter(Boolean);
    if (missing.length) { problems.push(`legal-file:${page}: ${missing.length} of ${en.length} blocks empty (#${missing.slice(0, 8).join(", #")}); file not written`); continue; }
    const bad = filled.map((v, i) => (tags(v) !== tags(en[i]) ? i + 1 : 0)).filter(Boolean);
    if (bad.length) { problems.push(`legal-file:${page}: markup differs in block #${bad.join(", #")}; file not written`); continue; }
    if (!dry) writeFileSync(out, filled.join("\n") + "\n");
    console.log(`${dry ? "would write" : "wrote"} src/legal/${page}.${lang}.html`);
  }
  if (!dry) writeFileSync(SOURCES, JSON.stringify(sources, null, 2) + "\n");
  console.log(`${file}: ${written} texts ${dry ? "to write" : "written"}, ${removed} removed, ${unmarked} not marked`);
  for (const p of problems) console.log("   " + p);
  if (dry) return;
  console.log("\n== i18n-check");
  const r = spawnSync(process.execPath, [new URL("./i18n-check.mjs", import.meta.url).pathname], { stdio: "inherit" });
  process.exitCode = r.status ?? 1;
}

const [cmd, arg, ...rest] = process.argv.slice(2);
const opt = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] ?? true : undefined; };
if (cmd === "export" && LANGS.includes(arg)) exportSheet(arg, opt("--out") || join(homedir(), "entrosana-i18n", "worksheets", "com", `${arg}.csv`));
else if (cmd === "import" && arg) importSheet(arg, rest.includes("--dry"));
else { console.error("usage: i18n-worksheet.mjs export <de|es> [--out FILE] | import FILE [--dry]"); process.exit(2); }
