#!/usr/bin/env node
// State of the German and Spanish texts against English.
//
//   node tools/i18n-check.mjs                 report every bundle and language
//   node tools/i18n-check.mjs --strict [b,b]  also fail on untranslated keys, in every bundle or
//                                             in the ones named (a language published page by page:
//                                             the bundles of its pages, see onlyPages in config.ts)
//   node tools/i18n-check.mjs --lang de       one language only (with --strict: the
//                                             gate before publishing German)
//   node tools/i18n-check.mjs --mark de [b]   record that the German texts (of
//                                             bundle b, or all) are translated
//                                             from today's English
//
// A bundle is a folder in src/i18n with en.json, de.json, es.json. For every
// translated key, src/i18n/sources.json keeps a short hash of the English it
// was translated from. When the English changes later, the key shows as
// STALE until someone checks the translation and marks it again.
//
// Fails (exit 1) on: stale keys, keys that no longer exist in English, and
// translations whose {placeholders} or markup tags differ from the English.
// Untranslated keys are only reported, unless --strict.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("../src/i18n/", import.meta.url).pathname;
const SOURCES = join(ROOT, "sources.json");
const LANGS = ["de", "es"];

const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);
const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const tags = (s) => [...s.matchAll(/<\/?([a-z]+)/g)].map((m) => m[0]).sort().join(",");

const bundles = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(ROOT, d.name, "en.json")))
  .map((d) => d.name)
  .sort();

const sources = read(SOURCES);
const args = process.argv.slice(2);

if (args[0] === "--mark") {
  const lang = args[1];
  if (!LANGS.includes(lang)) { console.error(`--mark needs one of: ${LANGS.join(", ")}`); process.exit(2); }
  const only = args[2];
  let n = 0;
  for (const b of bundles.filter((b) => !only || b === only)) {
    const en = read(join(ROOT, b, "en.json"));
    const tr = read(join(ROOT, b, `${lang}.json`));
    sources[lang] ??= {};
    sources[lang][b] = Object.fromEntries(Object.keys(tr).filter((k) => k in en).sort().map((k) => [k, hash(en[k])]));
    n += Object.keys(sources[lang][b]).length;
  }
  writeFileSync(SOURCES, JSON.stringify(sources, null, 2) + "\n");
  console.log(`marked ${n} ${lang} keys as translated from the current English`);
  process.exit(0);
}

const strictAt = args.indexOf("--strict");
const strictIn = strictAt >= 0 && args[strictAt + 1] && !args[strictAt + 1].startsWith("--") ? args[strictAt + 1].split(",") : null;
const unknown = (strictIn ?? []).filter((b) => !bundles.includes(b));
if (unknown.length) { console.error(`--strict: no bundle named ${unknown.join(", ")}`); process.exit(2); }
const strict = (b) => strictAt >= 0 && (!strictIn || strictIn.includes(b));
const only = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : null;
if (only && !LANGS.includes(only)) { console.error(`--lang needs one of: ${LANGS.join(", ")}`); process.exit(2); }
let failed = false;
for (const lang of LANGS.filter((l) => !only || l === only)) {
  for (const b of bundles) {
    const en = read(join(ROOT, b, "en.json"));
    const tr = read(join(ROOT, b, `${lang}.json`));
    const marks = sources[lang]?.[b] ?? {};
    const keys = Object.keys(en);
    const done = keys.filter((k) => k in tr);
    const problems = [];
    for (const k of keys.filter((k) => !(k in tr))) if (strict(b)) problems.push(`missing  ${k}`);
    for (const k of done) {
      if (!(k in marks)) problems.push(`unmarked ${k}  (translated, but never marked; run --mark ${lang} ${b})`);
      else if (marks[k] !== hash(en[k])) problems.push(`STALE    ${k}  (English changed since the translation)`);
      if (placeholders(en[k]) !== placeholders(tr[k])) problems.push(`vars     ${k}  {${placeholders(en[k])}} vs {${placeholders(tr[k])}}`);
      if (k.endsWith("_html") && tags(en[k]) !== tags(tr[k])) problems.push(`markup   ${k}  tags differ from English`);
    }
    for (const k of Object.keys(tr).filter((k) => !(k in en))) problems.push(`orphan   ${k}  (no longer in English)`);
    console.log(`${lang} ${b.padEnd(16)} ${String(done.length).padStart(3)}/${keys.length} translated`);
    for (const p of problems) console.log(`   ${p}`);
    if (problems.length) failed = true;
  }
}
process.exit(failed ? 1 : 0);
