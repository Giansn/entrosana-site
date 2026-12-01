/* lang-rule.js: which language to offer a visitor (country recognition, prepared 2026-12-01, off).
 *
 * The same file, byte for byte, in both sites: entrosana.com src/i18n/lang-rule.js and
 * entrosana.app lang-rule.js (with the table country-lang.json next to it). Plain script,
 * no imports, no exports: the .com page inlines it, serve.mjs and the tests run it in a
 * node:vm context. It sets one global, EntrosanaLangRule.
 *
 * The rule, first match wins:
 *   1. explicit   a choice the visitor made: stored (cookie/localStorage), ?lang=, the account's
 *                 ui_lang (.app); only if that language is published
 *   2. browser    Accept-Language / navigator.languages in their order, matched against the
 *                 PUBLISHED languages by primary subtag (de-CH → de). If the browser names
 *                 languages and none is published (fr, it, pt …), the answer is English: a stated
 *                 language is never overruled by the country (Swiss French reader → en, or de
 *                 when the browser also lists de)
 *   3. country    only when the browser names no language at all: the country table
 *                 (country-lang.json; CH, DE, AT, LI → de; ES and Latin America → es), and only
 *                 if that language is published. XX (unknown), T1 (Tor) and anything that is
 *                 not two letters count as no country
 *   4. default    English
 *
 * The country is a hint, never a gate: nothing is redirected or withheld because of it, and a
 * forged country can do no more than show a wrong hint.
 *
 * Unit tests: .com tools/lang-rule.test.mjs, .app api/test/lang-rule.test.mjs (same cases). */
(function (G) {
  "use strict";
  var NO_COUNTRY = { XX: 1, T1: 1 };          // Cloudflare: XX unknown, T1 Tor exit
  var MAX_LANGS = 20, MAX_HEADER = 512;

  // Primary language subtag, lower case: "de-CH" → "de", "es_419" → "es", "*" or junk → "".
  function primary(tag) {
    var m = /^\s*([A-Za-z]{2,3})(?:[-_][A-Za-z0-9]{1,8})*\s*$/.exec(String(tag == null ? "" : tag));
    return m ? m[1].toLowerCase() : "";
  }

  // Accept-Language → language tags by preference (q, then order); q=0 and "*" dropped.
  function parseAccept(header) {
    var parts = String(header == null ? "" : header).slice(0, MAX_HEADER).split(",").slice(0, MAX_LANGS);
    var list = [];
    for (var i = 0; i < parts.length; i++) {
      var bits = parts[i].split(";"), tag = bits[0].trim(), q = 1;
      for (var j = 1; j < bits.length; j++) {
        var m = /^\s*q\s*=\s*([0-9.]+)\s*$/i.exec(bits[j]);
        if (m) q = parseFloat(m[1]);
      }
      if (tag && tag !== "*" && q > 0 && !isNaN(q)) list.push({ tag: tag, q: q, i: i });
    }
    list.sort(function (a, b) { return b.q - a.q || a.i - b.i; });
    return list.map(function (x) { return x.tag; });
  }

  // Two-letter country code in upper case, or "" (none, XX, T1, junk).
  function country(cc) {
    var c = String(cc == null ? "" : cc).trim().toUpperCase();
    return /^[A-Z]{2}$/.test(c) && !NO_COUNTRY[c] ? c : "";
  }

  // country-lang.json ({ "de": ["CH", …], "es": [ … ] }) → language for a country, or "".
  function countryLang(table, cc) {
    var c = country(cc);
    if (!c || !table) return "";
    for (var lang in table) {
      if (!Object.prototype.hasOwnProperty.call(table, lang) || lang.charAt(0) === "_") continue;
      var list = table[lang];
      if (list && typeof list.indexOf === "function" && list.indexOf(c) >= 0) return primary(lang);
    }
    return "";
  }

  // o: { explicit, browser (array of tags), country, table, published (array), fallback }
  // → { lang, by: "explicit" | "browser" | "country" | "default" }
  function decide(o) {
    o = o || {};
    var fallback = primary(o.fallback) || "en";
    var published = [];
    (o.published || [fallback]).forEach(function (l) { var p = primary(l); if (p && published.indexOf(p) < 0) published.push(p); });
    if (published.indexOf(fallback) < 0) published.push(fallback);
    var has = function (l) { return !!l && published.indexOf(l) >= 0; };

    var ex = primary(o.explicit);
    if (has(ex)) return { lang: ex, by: "explicit" };

    var named = 0, browser = o.browser || [];
    for (var i = 0; i < browser.length && i < MAX_LANGS; i++) {
      var b = primary(browser[i]);
      if (!b) continue;
      named++;
      if (has(b)) return { lang: b, by: "browser" };
    }
    if (named) return { lang: fallback, by: "browser" };

    var c = countryLang(o.table, o.country);
    if (has(c)) return { lang: c, by: "country" };
    return { lang: fallback, by: "default" };
  }

  // The language to offer in the hint, or null: decide() differs from the page's language and
  // this page exists in it (o.offered: the page's languages; default: every published one).
  function hint(o) {
    o = o || {};
    var d = decide(o), page = primary(o.page) || "en";
    if (d.lang === page) return null;
    var offered = (o.offered || o.published || []).map(primary);
    return offered.indexOf(d.lang) >= 0 ? d.lang : null;
  }

  // Optional, switched off on both sites: on the bare home page only, on a first visit without
  // any stored choice, go to the suggested language once. Returns that language or null.
  function homeRedirect(o) {
    o = o || {};
    if (o.path !== "/" || primary(o.explicit) || o.visited) return null;
    var d = decide(o);
    if (d.by !== "browser" && d.by !== "country") return null;
    return hint(o);
  }

  G.EntrosanaLangRule = { primary: primary, parseAccept: parseAccept, country: country, countryLang: countryLang,
                          decide: decide, hint: hint, homeRedirect: homeRedirect };
})(typeof globalThis !== "undefined" ? globalThis : this);
