# Languages

English is the source. German and Spanish fall back to English key by key, so a half-translated
page never shows an empty spot.

## Layout

- `config.ts`: the languages and every switch (see "Switches" below). Only `"en"` is published
  until a translation has been reviewed.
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
   `--strict` also fails on untranslated keys: use it before publishing a language.
3. `node tools/i18n-check.mjs --mark de [bundle]` records a reviewed translation by hand.

## Test builds

- `npm run build:languages`: all three languages into `dist-languages/` (never deployed).
- `npm run build:pseudo`: German filled with stretched, accented English (`⟦Ŝţŕéţçĥéđĥĥ⟧`) into
  `dist-pseudo/`. Plain English on a `/de/` page there is a text that misses the i18n layer; a
  broken layout there is one German may break too.
- `I18N_HINT=1` shows the language hint in a test build.

## Switches (`config.ts`)

| Switch | Default | Effect |
|---|---|---|
| `PUBLISHED` | `["en"]` | languages with pages, switcher, hreflang, sitemap pairs |
| `onlyPages` | `{}` | publish a language page by page, e.g. `de: ["/", "/privacy/", "/imprint/", "/404/"]` |
| `HINT` | `false` | one-time hint for visitors whose browser prefers another published language |
| `appLangParam` | `"lang"` | links to entrosana.app from /de/ and /es/ carry `?lang=de`; `null` turns it off |
| `bindingLegalLocale` | `"de"` | translated legal texts point to the German one as binding; `null`: no note |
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
| address form | «Sie» («Ihr Konto») | «usted» («su cuenta»), no «vosotros» | text only, no switch; glossary `~/entrosana-i18n/GLOSSARY.md` |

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
