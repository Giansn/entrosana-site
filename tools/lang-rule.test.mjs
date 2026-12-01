// Unit tests of the shared language rule (src/i18n/lang-rule.js + country-lang.json).
// Run: node --test tools/lang-rule.test.mjs
// The same cases run in entrosana.app (api/test/lang-rule.test.mjs) against its copy of the file.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const dir = new URL("../src/i18n/", import.meta.url);
const sandbox = {};
vm.runInNewContext(readFileSync(new URL("lang-rule.js", dir), "utf8"), sandbox);
const R = sandbox.EntrosanaLangRule;
const table = JSON.parse(readFileSync(new URL("country-lang.json", dir), "utf8"));

const ALL = ["en", "de", "es"];
const d = (o) => { const r = R.decide({ table, published: ALL, ...o }); return `${r.lang}/${r.by}`; };

test("table: owner's list", () => {
  for (const c of ["CH", "DE", "AT", "LI"]) assert.equal(R.countryLang(table, c), "de", c);
  for (const c of ["ES", "MX", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO", "DO", "HN", "PY", "SV", "NI", "CR", "PA", "UY", "PR"])
    assert.equal(R.countryLang(table, c), "es", c);
  assert.equal(table.es.length, 20);
  assert.equal(table.de.length, 4);
  for (const c of ["US", "GB", "FR", "IT", "BR", "PT", "BE", "LU", "XX", "T1", "", null, "ch", "C", "CHE", "1A"])
    assert.equal(R.countryLang(table, c), c === "ch" ? "de" : "", String(c));   // lower case is normalised
});

test("country codes: XX, T1 and junk are no country", () => {
  assert.equal(R.country("XX"), "");
  assert.equal(R.country("T1"), "");
  assert.equal(R.country(" mx "), "MX");
  assert.equal(R.country("A1"), "");
  assert.equal(R.country(undefined), "");
});

test("Accept-Language parsing", () => {
  assert.deepEqual([...R.parseAccept("de-CH,de;q=0.9,en;q=0.8,*;q=0.5")], ["de-CH", "de", "en"]);
  assert.deepEqual([...R.parseAccept("en;q=0.2, fr-CH, de;q=0.7")], ["fr-CH", "de", "en"]);
  assert.deepEqual([...R.parseAccept("de;q=0, es")], ["es"]);
  assert.deepEqual([...R.parseAccept("")], []);
  assert.deepEqual([...R.parseAccept("*")], []);
  assert.deepEqual([...R.parseAccept(undefined)], []);
  assert.ok(R.parseAccept("en,".repeat(500)).length <= 20);
});

test("browser beats country", () => {
  assert.equal(d({ browser: ["de-CH", "de", "en"], country: "CH" }), "de/browser");
  assert.equal(d({ browser: ["es-MX", "es"], country: "MX" }), "es/browser");
  assert.equal(d({ browser: ["es-ES"], country: "ES" }), "es/browser");
  assert.equal(d({ browser: ["de-DE"], country: "DE" }), "de/browser");
  assert.equal(d({ browser: ["en-US"], country: "MX" }), "en/browser");     // English browser in Mexico: English
  assert.equal(d({ browser: ["en-GB", "de"], country: "DE" }), "en/browser");
});

test("Swiss French and Italian readers: the browser wins, fr/it are not offered", () => {
  assert.equal(d({ browser: ["fr-CH", "fr"], country: "CH" }), "en/browser");
  assert.equal(d({ browser: ["fr-CH", "fr", "en"], country: "CH" }), "en/browser");
  assert.equal(d({ browser: ["it-CH", "it"], country: "CH" }), "en/browser");
  assert.equal(d({ browser: ["fr-CH", "fr", "de"], country: "CH" }), "de/browser");
  assert.equal(d({ browser: ["fr-CH", "de-CH", "en"], country: "CH" }), "de/browser");
});

test("country only when the browser names no language", () => {
  assert.equal(d({ browser: [], country: "MX" }), "es/country");
  assert.equal(d({ browser: [], country: "ES" }), "es/country");
  assert.equal(d({ browser: [], country: "DE" }), "de/country");
  assert.equal(d({ browser: [], country: "CH" }), "de/country");
  assert.equal(d({ browser: ["*"], country: "AT" }), "de/country");
  assert.equal(d({ country: "LI" }), "de/country");
  assert.equal(d({ browser: [], country: "US" }), "en/default");
  assert.equal(d({ browser: [], country: "XX" }), "en/default");
  assert.equal(d({ browser: [], country: "T1" }), "en/default");
  assert.equal(d({ browser: [] }), "en/default");
});

test("explicit choice beats everything", () => {
  assert.equal(d({ explicit: "en", browser: ["de-CH", "de"], country: "CH" }), "en/explicit");
  assert.equal(d({ explicit: "de", browser: ["es-MX"], country: "MX" }), "de/explicit");
  assert.equal(d({ explicit: "es", browser: [], country: "US" }), "es/explicit");
  assert.equal(d({ explicit: "de-CH" }), "de/explicit");
  // a stored choice of a language that is not (or no longer) published is ignored
  assert.equal(R.decide({ table, published: ["en", "de"], explicit: "es", browser: ["de"] }).lang, "de");
  assert.equal(d({ explicit: "fr", browser: ["es"] }), "es/browser");
  assert.equal(d({ explicit: "xx-junk!", browser: [] , country: "MX" }), "es/country");
});

test("an unpublished language is never suggested", () => {
  const only = (o, pub) => R.decide({ table, published: pub, ...o }).lang;
  assert.equal(only({ browser: ["de"], country: "DE" }, ["en"]), "en");
  assert.equal(only({ browser: [], country: "MX" }, ["en", "de"]), "en");
  assert.equal(only({ explicit: "es", browser: ["es"], country: "ES" }, ["en", "de"]), "en");
  assert.equal(only({ browser: ["es", "de"] }, ["en", "de"]), "de");
  assert.equal(R.hint({ table, published: ["en"], page: "en", browser: ["de"], country: "CH" }), null);
  assert.equal(R.hint({ table, published: ["en", "de"], page: "en", browser: ["es"], country: "MX" }), null);
});

test("hint: only a different language the page exists in", () => {
  const h = (o) => R.hint({ table, published: ALL, ...o });
  assert.equal(h({ page: "en", browser: ["de-CH"], country: "CH" }), "de");
  assert.equal(h({ page: "de", browser: ["de-CH"], country: "CH" }), null);
  assert.equal(h({ page: "en", browser: ["es-419"], country: "MX" }), "es");
  assert.equal(h({ page: "en", browser: [], country: "ES" }), "es");
  assert.equal(h({ page: "en", browser: ["fr-CH"], country: "CH" }), null);
  assert.equal(h({ page: "en", browser: ["de"], offered: ["en", "es"] }), null);   // page has no German version
  assert.equal(h({ page: "de", explicit: "en", browser: ["de"] }), "en");          // stored English on a German page
  assert.equal(h({ page: "en", explicit: "en", browser: ["de"], country: "DE" }), null);   // dismissed: stays English
});

test("home redirect (switch off by default): bare / only, first visit only", () => {
  const r = (o) => R.homeRedirect({ table, published: ALL, page: "en", ...o });
  assert.equal(r({ path: "/", browser: ["de-CH"] }), "de");
  assert.equal(r({ path: "/", browser: [], country: "MX" }), "es");
  assert.equal(r({ path: "/hub/", browser: ["de-CH"] }), null);
  assert.equal(r({ path: "/", browser: ["de-CH"], explicit: "en" }), null);
  assert.equal(r({ path: "/", browser: ["de-CH"], visited: true }), null);
  assert.equal(r({ path: "/", browser: ["en-US"], country: "DE" }), null);
  assert.equal(r({ path: "/", browser: [], country: "XX" }), null);
});
