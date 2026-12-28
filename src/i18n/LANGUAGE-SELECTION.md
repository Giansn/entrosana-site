# Language selection (UX pass 2026-12-01)

Owner decision 2026-12-01: the visitor chooses the language. No country detection, no cookie, no
automatic redirect. The privacy line «We set no cookies ourselves» stays true.

## What the visitor sees

Nothing of this shows while only English is published (`config.ts`, `PUBLISHED`).

| Where | What |
|---|---|
| Header, wide | A button with the current language in its own name («English»). It opens a list: English, Deutsch, Español. |
| Header, phone | The same button with the language code («EN»); the full name is read out. |
| Footer | A column «Language» with the same list. With one language the footer says «We work in English, German and Spanish» instead, so nothing looks like a switch that is not there. |

Every entry is a real link to the same page in that language (`/de/modules/`), so nothing has to be
stored. Each name is marked in its own language (`lang`), the link carries `hreflang`, the language
being read carries `aria-current="true"` plus a tick and the accent colour. Targets are 44 px high.
While a form on the page holds text that was not sent, the link asks first (`lib/unsent.ts`).

## When a page is not translated

`pages.ts` knows which bundles a page is made of (`translatedShare`), and for every kind of page
how much of it a visitor gets in a language (`pageShare`: legal pages count as translated when the
language has its own file).

- The page has no version in a language (`onlyPages`): the language is listed without a link, with
  the note «this page is in English only».
- The page exists but none of its texts are translated: the entry says «not translated yet, shown in
  English» before the click. The page itself carries the note «This page is not translated yet. It
  is shown in English.» and marks its content `lang="en"` for screen readers.
- Some texts are translated: the page carries «Parts of this page are not translated yet. They are
  shown in English.»

Legal pages keep their own note on the page (`views/Legal.astro`); in the list they are marked like
any other page.

## The platform

Links to entrosana.app from a German or Spanish page carry `?lang=` (`paths.ts`, `appLink`). Beside
those buttons the page says what the visitor will find there (`components/HubLangNote.astro`; English
pages do not show it): «The platform is in English only for now.», or «The platform opens in the same
language.» once `appLocales` in `config.ts` names the page's language. Change `appLocales` in the same
release in which the platform publishes a language.

## The one-time hint

`components/LanguageHint.astro`, off by default (`config.ts`, `HINT`). It stands in the page flow
under the header, never over content, and is closed with a 44 px button.

**What it offers.** Only a language into which this page is fully translated (`pages.ts`,
`fullyTranslated(path, lang)`: every text of the page and of the header and footer, worked out at
build time and handed to the script). A German browser
on an English page gets «Diese Seite gibt es auch auf Deutsch.» only if the German version of that
page has every text; otherwise there is no hint. So the hint can never offer what the switcher
calls «not translated yet, shown in English».

**What it stores.** One flag: `localStorage["entrosana-lang-hint"] = "1"`, meaning «the hint is
done in this browser». It is set when the hint is closed, and when any language link of this site
is clicked (header list, footer list, the hint's own link): whoever picks a language by hand needs
no hint. The flag holds no language. Nothing reads storage to choose a language or to redirect;
the language of a page is its address, nothing else. No cookie is set.

## Phones

The button in the bar is the switcher on a phone: it is visible without opening anything. The
burger menu carries no second language list (it had one in the first draft; shown twice, it only
made the menu longer).

## Texts

`ui` bundle: `lang.onlyEnglish`, `lang.notYet`, `lang.fallback.all`, `lang.fallback.part`,
`lang.hubSame`, `lang.hubEnglish`, `foot.language`, `nav.languageAria`, `hint.*`.

## Test build

`I18N_LOCALES=en,de,es I18N_HINT=1 npx astro build --outDir /tmp/lang-test` (never deployed).
