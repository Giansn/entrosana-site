# Parked

Pages that were written but are not published. They live outside `src/`, so the build, the language check, the
worksheets for translators and the text console do not see them: nobody translates text that no page shows.

| Folder | What | Parked |
|---|---|---|
| `about/` | The About page (five principles, the team): `About.astro` and its 29 texts in `i18n/`. It never had an address on the site. | 2026-12-27 |

To publish one: move the view back to `src/views/` and its texts to `src/i18n/<name>/` (the files are unchanged, so
their imports fit again), add `src/pages/<name>.astro` and `src/pages/[lang]/<name>.astro`, then register the bundle in
`src/i18n/pages.ts`, `tools/i18n-context.mjs` and `konsole/konsole.py`. Read every sentence against the binding
wording first: the texts were written before it.
