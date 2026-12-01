# Language selection (UX pass 2026-12-01)

Owner decision 2026-12-01: the visitor chooses the language. No country detection, no cookie, no
automatic redirect. The privacy line «We set no cookies ourselves» stays true.

## What the visitor sees

Nothing of this shows while only English is published (`config.ts`, `PUBLISHED`).

| Where | What |
|---|---|
| Header, wide | A button with the current language in its own name («English»). It opens a list: English, Deutsch, Español. |
| Header, phone | The same button with the language code («EN»); the full name is read out. |
| Phone menu | A closing row «Language» with the same list. |
| Footer | A column «Language» with the same list. With one language the footer says «We work in English, German and Spanish» instead, so nothing looks like a switch that is not there. |

Every entry is a real link to the same page in that language (`/de/modules/`), so nothing has to be
stored. Each name is marked in its own language (`lang`), the link carries `hreflang`, the language
being read carries `aria-current="true"` plus a tick and the accent colour. Targets are 44 px high.

## When a page is not translated

`pages.ts` knows which bundles a page is made of.

- The page has no version in a language (`onlyPages`): the language is listed without a link, with
  the note «this page is in English only».
- The page exists but none of its texts are translated: the entry says «not translated yet, shown in
  English» before the click. The page itself carries the note «This page is not translated yet. It
  is shown in English.» and marks its content `lang="en"` for screen readers.
- Some texts are translated: the page carries «Parts of this page are not translated yet. They are
  shown in English.»

Legal pages keep their own note (`views/Legal.astro`).

## The Hub

Links to entrosana.app from a German or Spanish page carry `?lang=` (`paths.ts`, `appLink`). Beside
those buttons the page says «The Hub opens in the same language.» (`components/HubLangNote.astro`;
English pages do not show it).

## The one-time hint

`components/LanguageHint.astro`, off by default (`config.ts`, `HINT`). It stands in the page flow
under the header, never over content, and is closed with a 44 px button. This pass changed its
style only; the script is as on the i18n branch.

## Texts

`ui` bundle: `lang.onlyEnglish`, `lang.notYet`, `lang.fallback.all`, `lang.fallback.part`,
`lang.hubSame`, `foot.language`, `nav.languageAria`, `hint.*`.

## Test build

`I18N_LOCALES=en,de,es I18N_HINT=1 npx astro build --outDir /tmp/lang-test` (never deployed).
