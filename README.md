# entrosana-site

The website of [entrosana](https://entrosana.com): learning modules for schools and families, consulting and pilots for the back office, and an open-source platform. In English, German and Spanish. The platform is a separate application at [entrosana.app](https://entrosana.app) ([source](https://github.com/Giansn/entrosana-app)).

The branch `com-live` is what is online at entrosana.com.

## Stack
- **Astro 5** (static): every page is a finished HTML file
- **Preact islands** only for the interactive parts: the header with menu, languages and theme (`client:load`) and the two forms (`client:idle`)
- Hand-written CSS design system (`src/styles/`), no Tailwind
- Self-hosted fonts: **Carlito** (metric twin of Calibri) for text, **Inconsolata** for labels and the wordmark. No third-party font calls. The licence texts of the fonts and of the code by others are in `public/licences.txt`, delivered as `/licences.txt`.
- `server.mjs`: a small server (sirv) for trying out the built files on your own machine, with redirects, security headers and the 404 page

## Design
In light, the default: a light cyan ground `#cdeef4`, paper `#f5fffe`, teal `#06606f`. In dark: graphite `#1b1e24` with cyan `#2bd4e8`. And the spiral mark. Only the switch in the header changes the theme (`localStorage["entrosana-theme"]`); the setting of the operating system does not (owner's decision).

There is one dividing line, everywhere and also inside boxes: it fades out at both ends (`--trenn`, upright between columns `--trenn-hoch`, both in `src/styles/global.css`). Buttons, fields, menus, chips and drawings keep a closed outline; boxes have none in light and this line on all four edges in dark. One line per heading: a section whose heading stands directly before a group with a line of its own draws none (`section--open`).

## Languages
English is the source and has the plain addresses, German and Spanish have their own (`/de/…`, `/es/…`). The texts are in `src/i18n/<bundle>/{en,de,es}.json`; `pnpm i18n:check` finds missing and outdated translations. The legal texts are in `src/legal/<page>.<language>.html`; there the German version binds. More in [`src/i18n/README.md`](src/i18n/README.md).

## Routes
Every page also exists under `/de/` and `/es/`.

- `/`: home
- `/modules/`: learning modules (first module, three areas, request form `#request`)
- `/service/`: back office (consulting `#consulting`, what we can build on request, pilot `#pilot`)
- `/technology/`: for IT and data protection, linked from the footer only (tools `#tools`, data `#data`, where it runs `#deploy`, connectors `#connectors`, source code `#source`)
- `/app/`: the platform
- `/voice-room/`: about the voice chat in the browser; the chat itself is at voice.entrosana.com
- `/request-access/`: contact form (`?interest=<id>` preselects; ids in `src/lib/site.ts`)
- `/imprint/`, `/privacy/`: legal texts
- `/sitemap.xml` (built from `src/pages/`), `/robots.txt`, `/licences.txt`
- `/wp-content/uploads/…`: files of the earlier website that others link to, kept at their old addresses
- `/hub`, `/tools`, `/learn`, `/hosted`, `/hybrid`, `/on-premises`, `/privacy/de/`: old addresses, forwarded to today's pages

Both forms send through `POST /api/contact`.

## Build-time settings
| Variable | Effect |
|---|---|
| `ASTRO_BASE` | Serve from a sub-path, for a preview |
| `ASTRO_NOINDEX=1` | Adds `noindex` (sub-path builds get it automatically) |
| `PUBLIC_PROTOTYPE=1` | Marks every page as a prototype and shows open points in the legal texts; without it, a legal text with open points stops the build |
| `PUBLIC_CONTACT_ENDPOINT` | Where the forms send JSON. Unset: `/api/contact` on the same host. Set to an empty value, or built under a base path: the forms open the visitor's mail app with the message filled in |
| `I18N_LOCALES`, `I18N_PSEUDO` | Which languages are built, and a pseudo-language for layout tests (see `src/i18n/README.md`) |

## Develop
```sh
pnpm install
pnpm dev        # http://localhost:4321, for this machine only: never with --host
pnpm build      # → dist/
pnpm serve      # serves dist/ on http://127.0.0.1:4321
```

## Where it runs
The built files are on a virtual server in Switzerland, delivered through Cloudflare. The web server passes `/api/contact` to the platform's API, which sends the request on as one mail to info@entrosana.com and does not store it. What that means for visitors is in the [privacy statement](https://entrosana.com/privacy/).

`konsole/` is a small editor for the texts, for the team only: it shows the texts in `src/i18n/` and some of the legal texts in `src/legal/` as fields and writes changes back in place (the list is at the top of `konsole.py`). `KONSOLE_ROOT=$PWD python3 konsole/konsole.py --pruefen` checks without writing.
