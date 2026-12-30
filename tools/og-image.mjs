#!/usr/bin/env node
// Link preview image for one language: public/og.<lang>.png (English: --out public/og.png), 1200×630, drawn
// the same way in every language, centred, from the texts
// og.tagline and og.residency in src/i18n/ui/<lang>.json. The layout picks the
// file up by itself once it exists.
//
//   node tools/og-image.mjs de [--out FILE]
//
// Uses headless Chrome and the site's own fonts: /usr/bin/google-chrome, or the binary named in CHROME
// (a chrome-headless-shell works too: CHROME=/path/to/chrome-headless-shell node tools/og-image.mjs de).

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const [lang, ...rest] = process.argv.slice(2);
if (!/^[a-z]{2}$/.test(lang ?? "")) { console.error("usage: og-image.mjs <lang> [--out FILE]"); process.exit(2); }
const at = rest.indexOf("--out");
const out = at >= 0 && rest[at + 1] ? rest[at + 1] : join(root, "public", `og.${lang}.png`);

const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});
const en = read(join(root, "src/i18n/ui/en.json"));
const tr = read(join(root, `src/i18n/ui/${lang}.json`));
const text = (k) => tr[k] ?? en[k];
if (lang !== "en" && !(tr["og.tagline"] && tr["og.residency"])) console.warn(`warning: og.tagline / og.residency not translated in ${lang}.json; the image shows English`);

const mark = readFileSync(join(root, "src/lib/mark.ts"), "utf8");
const paths = [...mark.matchAll(/"(M[^"]+)"/g)].map((m) => `<path fill="currentColor" d="${m[1]}"/>`).join("");
const font = (f) => `data:font/woff2;base64,${readFileSync(f).toString("base64")}`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// the residency line on two lines of about equal length, split between two items, so no dot hangs at the break
const resLines = (t) => {
  const it = t.split(" · ");
  let best = 1, diff = Infinity;
  for (let i = 1; i < it.length; i++) {
    const d = Math.abs(it.slice(0, i).join(" · ").length - it.slice(i).join(" · ").length);
    if (d < diff) { diff = d; best = i; }
  }
  return it.length < 2 ? [t] : [it.slice(0, best).join(" · "), it.slice(best).join(" · ")];
};
const page = `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
@font-face { font-family: Inc; src: url(${font(join(root, "src/fonts/inconsolata-latin.woff2"))}); }
@font-face { font-family: Inc; src: url(${font(join(root, "src/fonts/inconsolata-latin-ext.woff2"))}); unicode-range: U+0100-024F, U+1E00-1EFF; }
@font-face { font-family: Car; src: url(${font(join(root, "node_modules/@fontsource/carlito/files/carlito-latin-400-normal.woff2"))}); }
@font-face { font-family: Car; src: url(${font(join(root, "node_modules/@fontsource/carlito/files/carlito-latin-ext-400-normal.woff2"))}); unicode-range: U+0100-024F, U+1E00-1EFF; }
html, body { margin: 0; width: 1200px; height: 630px; }
body { background: radial-gradient(120% 90% at 85% 0%, #1f2d33 0%, #1b1e24 60%); color: #E9EBE7; position: relative; overflow: hidden; }
/* everything centred: WhatsApp and other apps show a centred square crop (about 630×630) of the image,
   so the mark and the name have to sit in the middle third; Telegram and others show the whole width */
.wrap { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.brand { display: flex; align-items: center; gap: 36px; color: #2BD4E8; font: 400 88px/1 Inc, monospace; }
.brand svg { width: 84px; height: 84px; }
.rule { width: 1008px; height: 2px; margin: 52px 0 40px; background: linear-gradient(90deg, transparent, rgba(43,212,232,.55) 12%, rgba(43,212,232,.55) 88%, transparent); }
.tag { max-width: 600px; font: 400 40px/1.22 Car, sans-serif; color: #F2F3F1; }
.res { margin-top: 24px; max-width: 600px; font: 400 23px/1.6 Inc, monospace; letter-spacing: ${text("og.residency").length > 55 ? ".08em" : ".14em"}; text-transform: uppercase; color: #9298A3; }   /* two lines (resLines), so it stays inside the centred square */
</style><body>
<div class="wrap"><div class="brand"><svg viewBox="0 0 100 100">${paths}</svg><span>entrosana</span></div>
<div class="rule"></div>
<div class="tag">${esc(text("og.tagline"))}</div><div class="res">${resLines(text("og.residency")).map(esc).join("<br>")}</div></div>
</body></html>`;

const prof = mkdtempSync(join(tmpdir(), "og-"));
const file = join(prof, "og.html");
writeFileSync(file, page);
const bin = process.env.CHROME || "/usr/bin/google-chrome";
if (!existsSync(bin)) { console.error(`no browser at ${bin}; set CHROME to a Chrome or chrome-headless-shell binary`); process.exit(1); }
const chrome = spawn(bin, [...(/headless[-_]shell/.test(bin) ? [] : ["--headless=new"]), "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--hide-scrollbars",
  `--user-data-dir=${prof}`, "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=3000", `--screenshot=${out}`, `file://${file}`], { stdio: "ignore" });
chrome.on("exit", (code) => {
  rmSync(prof, { recursive: true, force: true });
  if (code === 0 && existsSync(out)) console.log(`wrote ${out}`);
  else { console.error(`chrome exited ${code}`); process.exitCode = 1; }
});
