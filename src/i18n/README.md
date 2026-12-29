# Languages

English is the source. German and Spanish fall back to English key by key, so a half-translated
page never shows an empty spot.

## Layout

- `config.ts`: the languages and every switch (see "Switches" below). English, German and Spanish are
  published; a new language is added there once its translation has been reviewed.
- `paths.ts`: URLs per language. English keeps its paths (`/modules/`), the others get a prefix
  (`/de/modules/`). Links to a page that has no translated version stay on the English page.
  `linker(lang)` makes internal links, `appLink(url, lang)` links to entrosana.app.
- `t.ts`: `translator(bundle, lang)` for `.astro` files, `resolved(bundle, lang)` for islands (the
  island gets plain strings in one language), and the pseudo-locale for layout tests.
- One folder per bundle with `en.json`, `de.json` and `es.json`:

  | Bundle | Where |
  |---|---|
  | `ui` | header, footer, default title and description, theme switch, language hint |
  | `home`, `hub`, `service`, `modules`, `request-access`, `notfound` | one page each (`src/views/*.astro`) |
  | `figures` | Hub figure (home), data figure and deploy table (back office) |
  | `form` | contact form, status and error lines (also used by the module form) |
  | `module-form` | module request form on /modules/ |
  | `legal` | titles and framing of imprint and privacy |

  - Keys ending in `_html` hold markup and are rendered with `set:html`.
  - `{name}` marks a placeholder.
- Legal texts are whole files, not keys: `src/legal/<page>.<lang>.html` (`imprint`, `privacy`).
  A language without its own file shows the English text, marked `lang="en"`.
- `sources.json`: for every translated key, a hash of the English it was translated from. It is
  written by the check tool, the worksheet import and the console, not by hand.

## Making a page translatable

1. Move the page body to `src/views/<Page>.astro` with a `lang` prop. All of its text goes into
   `src/i18n/<page>/en.json` and is read through `t()`. Internal links go through `linker(lang)`,
   links to entrosana.app through `appLink()`.
2. `src/pages/<page>.astro` renders the view with `lang="en"`.
3. `src/pages/[lang]/<page>.astro` renders it with `getStaticPaths = translatedPaths`. While only
   English is enabled, this builds nothing.
4. Add the bundle to the console (`konsole/konsole.py`, `DATEIEN`) and, if the layout is tight,
   rules to `tools/i18n-context.mjs`.
5. Build and compare against the build before the change. The English pages must stay the same:
   same text, same pixels at 1366 and 390 px.

## Editing English

The text console on :8393 edits `src/i18n/<bundle>/en.json` and the legal files. Changing an
English text marks its German and Spanish translations as STALE (the console says so after saving).

## Translating

Two ways, same result:

- **Worksheet** (for a translator): `node tools/i18n-worksheet.mjs export de` writes
  `~/entrosana-i18n/worksheets/com/de.csv`, every text with page, place, maximum length and notes.
  Fill the `de` column, then `node tools/i18n-worksheet.mjs import <file>`: it writes the bundles
  (and a legal file once all of its rows are filled), marks what it wrote, and runs the check.
- **Console** (:8393, "Übersetzungen"): each bundle field by field beside the English.

Then:

1. German follows the house rules: ss, never the eszett, and the `form-check` tool before review.
2. `node tools/i18n-check.mjs` fails on STALE keys, keys no longer in English, unmarked
   translations, and placeholders or markup that differ from the English.
   `--strict` also fails on untranslated keys: use it before publishing a language. When a language
   is published page by page (`onlyPages`), name the bundles of its pages, for example
   `--lang de --strict ui,home,service,request-access,form,notfound`.
3. `node tools/i18n-check.mjs --mark de [bundle]` records a reviewed translation by hand.

## Test builds

- `npm run build:languages`: all three languages into `dist-languages/` (never deployed).
- `npm run build:pseudo`: German filled with stretched, accented English (`⟦Ŝţŕéţçĥéđĥĥ⟧`) into
  `dist-pseudo/`. Plain English on a `/de/` page there is a text that misses the i18n layer; a
  broken layout there is one German may break too.
- `I18N_HINT=1` shows the language hint in a test build; `I18N_COUNTRY=1` and `I18N_HOME_REDIRECT=1`
  turn on the two country switches (with `I18N_LOCALES=en,de`, since a hint needs a second language).

## Switches (`config.ts`)

| Switch | Default | Effect |
|---|---|---|
| `PUBLISHED` | `["en", "de", "es"]` | languages with pages, switcher, hreflang, sitemap pairs |
| `onlyPages` | every page for `de` and `es` | publish a language page by page, e.g. `de: ["/", "/privacy/", "/imprint/", "/404/"]` |
| `HINT` | `false` | one-time hint for visitors whose browser prefers another published language |
| `COUNTRY_HINT` (`country.ts`) | `false` | the hint also uses the visitor's country (cookie `cc` from nginx); implies `HINT` |
| `HOME_REDIRECT` (`country.ts`) | `false` | first visit to the bare `/` without a stored choice goes to the suggested language once; implies `HINT` |
| `appLangParam` | `"lang"` | links to entrosana.app from /de/ and /es/ carry `?lang=de`; `null` turns it off |
| `appLocales` | `["en", "de", "es"]` | languages entrosana.app is published in; the line under a button that opens the platform follows it |
| `bindingLegalLocale` | `"de"` | the other languages, English included, point to the German legal text as binding; `null`: no note |
| `intlLocales` | en-GB, de-CH, es-419 | locale for dates and numbers (es-419: `1,234.5`, `35%`) |
| `ogLocales` | en_GB, de_CH, none for es | og:locale; Latin American Spanish has no valid `language_TERRITORY` code |

## Language tags and address form (owner decisions 2026-12-01)

| Where | German | Spanish | Why |
|---|---|---|---|
| path | `/de/` | `/es/` | |
| `<html lang>`, switcher `hreflang`/`lang` | `de` | `es` | one Spanish version for every Spanish reader |
| `<link hreflang>`, sitemap `xhtml:link` | `de` | `es` | Google accepts only ISO 639-1 + ISO 3166-1 alpha-2; it names `es-419` as unsupported |
| dates and numbers (`intlLocales`) | `de-CH` (1’234.5) | `es-419` (1,234.5; 35%) | Latin American Spanish, not European |
| `og:locale` (`ogLocales`) | `de_CH` | none | `es_419` is not `language_TERRITORY`; `es_LA` is Facebook-only and LA is Laos |
| address form | «du» («dein Konto»); «ihr» where a school, an organisation or a family is meant as a whole (offers, price, hosting), one form within a section; «Sie» on the legal pages; the plural instead of double forms («Beitragende», «Ingenieure») | «usted» («su cuenta»), no «vosotros» | text only, no switch; term choices per language: glossary `~/entrosana-i18n/GLOSSARY.md` (outside this repo) |

## Binding wording

Every offer and term is defined once and means one thing (owner, 2026-12-27): consulting, pilot, platform, module,
LLM and price. The definitions are in `tools/i18n-context.mjs` (`wording`). They are matched against the English
text, so the worksheet prints the definition in the note column of every text that uses the term. Change a
definition there, in one place; do not copy it into single notes.

Pages that are written but not published are in `parked/` (outside `src/`), so nobody translates them.

## Publishing a language

Add it to `PUBLISHED`. That changes, in one build:

- the `/de/` pages are built, including `/de/404/`;
- the header shows the switcher on every page that exists in more than one language;
- `hreflang`, `x-default` and `og:locale` go into the head;
- the sitemap pairs the versions;
- `/privacy/de/` becomes a redirect page to `/de/privacy/` and leaves the sitemap (as soon as the
  German privacy page is published, also under `onlyPages`).

The web server needs two lines as well (301 for the old privacy address, the German 404 page); the
checklist is in the gap analysis outside this repo.

## Country recognition (prepared 2026-12-01, off)

Which language the hint offers is decided by `lang-rule.js`, the same file byte for byte as
entrosana.app's `lang-rule.js` (tests: `node --test tools/lang-rule.test.mjs`). First match wins:

1. **explicit**: not used on this site. The rule knows a stored choice (entrosana.app has one, the
   account's language), but entrosana.com stores no language (owner 2026-12-01): the hint always
   passes `explicit: null`.
2. **browser**: `navigator.languages` in order, matched by primary subtag against the *published*
   languages. If the browser names languages and none is published, the answer is English, not the
   country: a Swiss French reader (`fr-CH, fr`) gets no German hint; with `de` in the list, they do.
3. **country**: only when the browser names no language; `country-lang.json` (CH, DE, AT, LI → de;
   ES and 19 Latin American countries → es). `XX`, `T1` and junk count as no country.
4. English.

The hint appears when that language differs from the page's **and this page is fully translated
into it** (`pages.ts`, `fullyTranslated`: every text of the page plus header and footer, decided
at build time). A page that would still show
English is never offered.

**What is stored (owner 2026-12-01).** One flag, `localStorage["entrosana-lang-hint"] = "1"`: the
hint is done in this browser. Closing the hint sets it; a click on any language link of this site
(switcher, footer, the hint's link) sets it too and counts as a dismissal. No language value is
stored, and nothing reads storage to pick a language or to redirect. The earlier keys
`entrosana-lang` (a language) and `entrosana-lang-auto` are gone.

Nothing is redirected, except with `HOME_REDIRECT` (off): the bare `/`, a browser or country match,
a home page fully translated into that language, and the flag not yet set; the jump sets the flag,
so it happens once. The country code is kept as prepared and switched off (`COUNTRY_HINT`,
`HOME_REDIRECT`, both `false`); whether to remove it is the owner's decision.

**Where the country comes from.** nginx sets `Set-Cookie: cc=CH; Path=/; Max-Age=3600; SameSite=Lax;
Secure` on HTML responses, only for requests whose TCP peer is a Cloudflare address
(`deploy/nginx/cloudflare-country.conf` + `entrosana-com-country.conf`; not installed). The page body is the
same for everyone, so caching is unchanged (HTML is `DYNAMIC` at Cloudflare; no `Vary`). A spoofed
`CF-IPCountry` sent straight to the origin gets no cookie, and a forged cookie can only show a wrong hint.

**Turning it on**, in this order: publish a second language; install the two nginx files; set
`COUNTRY_HINT = true`; add the privacy sentence (`~/entrosana-i18n/GAP.md`, P12).

**HOME_REDIRECT trade-offs.** For: a German or Spanish visitor typing `entrosana.com` lands in their
language at once. Against: it is a client-side jump after the English page has started to paint
(a flash); a shared link to `/` opens in a different language for the recipient; analytics and
"what did you see" support questions get harder; search engines are not affected (crawlers send no
language and no country, and the jump never repeats). Recommendation: leave it off; the hint is enough.
