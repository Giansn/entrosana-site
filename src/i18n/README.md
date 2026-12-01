# Languages

English is the source. German and Spanish fall back to English key by key, so a half-translated
page never shows an empty spot.

## Layout

- `config.ts`: the languages, and `enabledLocales`, the switch that publishes a language. Only
  `"en"` is enabled until a translation has been reviewed.
- `paths.ts`: URLs per language. English keeps its paths (`/modules/`), the others get a prefix
  (`/de/modules/`). Links to a page that has no translated version stay on the English page.
- `t.ts`: `translator(bundle, lang)` for `.astro` files, `resolved(bundle, lang)` for islands (the
  island gets plain strings in one language).
- One folder per bundle (`ui`, `form`, one per page) with `en.json`, `de.json` and `es.json`.
  - Keys ending in `_html` hold markup and are rendered with `set:html`.
  - `{name}` marks a placeholder.
- `sources.json`: for every translated key, a hash of the English it was translated from. It is
  written by the check tool, not by hand.

## Making a page translatable

The pattern is `request-access`:

1. Move the page body to `src/views/<Page>.astro` with a `lang` prop. All of its text goes into
   `src/i18n/<page>/en.json` and is read through `t()`.
2. `src/pages/<page>.astro` renders the view with `lang="en"`.
3. `src/pages/[lang]/<page>.astro` renders it with `getStaticPaths = translatedPaths`. While only
   English is enabled, this builds nothing.
4. Build and compare against the build before the change. The English pages must stay the same:
   same text, same pixels at 1366 and 390 px.

## Translating

1. Write `de.json` or `es.json` in the page's folder. Keys left out stay English.
2. German follows the house rules: ss, never the eszett, and the `form-check` tool before review.
3. After review, run `node tools/i18n-check.mjs --mark de <bundle>`.
4. Run `node tools/i18n-check.mjs`. It fails on:
   - STALE keys (the English changed since the translation);
   - keys that no longer exist in English;
   - placeholders or markup that differ from the English.

## Publishing a language

Add it to `enabledLocales`. That changes four things:

- the `/de/` pages are built;
- the header shows the switcher on pages that exist in more than one language;
- `hreflang` and `x-default` go into the head;
- the sitemap pairs the versions.

The German privacy page that predates this (`/privacy/de/`) has to move to `/de/privacy/` in the
same step, with a redirect from the old address.
