import { useEffect, useRef, useState } from "preact/hooks";
import Mark from "./Mark";
import ThemeToggle from "./ThemeToggle";
import "../../styles/nav.css";

// Site header as one island (client:load), laid out as on entrosana.com:
// the header itself is the floating pill; brand, links, theme switch, then
// the call to action as a tonal pill (soft fills, no outlines: owner
// 2026-12-13). Below 760px: burger, theme switch, and a floating menu panel
// under the pill. With the language button in the bar the burger stays up to
// 900px: the links do not fit beside it below that (nav.css, last block).
// Server-rendered first, so every link works before and without JS; with JS
// off the narrow-screen menu simply stays expanded (see nav.css).

/** `sub`: a dropdown of sections on that page (About: Team, Philosophy). */
export interface NavLink { href: string; label: string; current: boolean; sub?: { href: string; label: string; desc?: string }[] }
/** `href` null: this page does not exist in that language. `note`: said in the page's language. */
export interface LanguageLink { lang: string; name: string; href: string | null; current: boolean; note: string }
export interface NavText {
  homeAria: string; primaryAria: string; menu: string; subToggle: string; languageAria: string;
  toLight: string; toDark: string; themeLabel: string;
}
interface Props {
  home: string;
  homeCurrent: boolean;
  links: NavLink[];
  cta: { href: string; label: string; current: boolean };
  /** Empty while the site is published in one language only. */
  languages: LanguageLink[];
  /** Language of the page: the notes beside the language names are written in it. */
  pageLang: string;
  text: NavText;
}

const WIDE = "(min-width: 47.5em)";         // 760px with letters of 16px; em follows the letter size set in the browser
const WIDE_LANGS = "(min-width: 56.25em)";  // 900px, with the language button in the bar; nav.css must name the same widths

export default function SiteNav({ home, homeCurrent, links, cta, languages, pageLang, text }: Props) {
  const [open, setOpen] = useState(false);
  // wide bar: which dropdown is open by click or keyboard (hover opens it in CSS)
  const [subOpen, setSubOpen] = useState<string | null>(null);
  const header = useRef<HTMLElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const langMenu = useRef<HTMLDetailsElement>(null);

  // the language list in the wide bar closes on Escape and on a click elsewhere
  useEffect(() => {
    const d = langMenu.current;
    if (!d) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && d.open) { d.open = false; d.querySelector("summary")?.focus(); }
    };
    const onClick = (e: MouseEvent) => { if (d.open && !d.contains(e.target as Node)) d.open = false; };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("click", onClick); };
  }, []);

  const currentLanguage = languages.find((l) => l.current);
  // one language entry: its own name, a real link to this page in that language
  const option = (l: LanguageLink) => {
    const inner = (
      <>
        <span lang={l.lang}>{l.name}</span>
        {l.note && <span class="lang__note" lang={pageLang}>{l.note}</span>}
      </>
    );
    return l.href
      ? <a href={l.href} hreflang={l.lang} class="lang__opt" aria-current={l.current ? "true" : undefined}>{inner}</a>
      : <span class="lang__opt lang__opt--none">{inner}</span>;
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); burger.current?.focus(); }
    };
    const onClick = (e: MouseEvent) => {
      if (header.current && !header.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  // growing past the breakpoint must not leave a stale open panel behind
  const wide = languages.length > 1 ? WIDE_LANGS : WIDE;   // the condition that renders .nav__langs below
  useEffect(() => {
    const mq = matchMedia(wide);
    const onChange = () => setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [wide]);

  useEffect(() => {
    if (!subOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSubOpen(null);
        header.current?.querySelector<HTMLButtonElement>(`[data-sub="${subOpen}"]`)?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      const item = header.current?.querySelector(`[data-sub-item="${subOpen}"]`);
      if (item && !item.contains(e.target as Node)) setSubOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [subOpen]);

  const close = () => { setOpen(false); setSubOpen(null); };

  return (
    <header class="nav" data-open={String(open)} ref={header}>
      <div class="nav__bar">
        <a href={home} class="brand" aria-label={text.homeAria} aria-current={homeCurrent ? "page" : undefined}>
          <Mark size={40} class="brand__mark" />
          <span class="brand__word">entrosana</span>
        </a>

        <nav class="nav__menu" id="site-menu" aria-label={text.primaryAria}>
          <ul class="nav__links">
            {links.map((l) => l.sub?.length ? (
              <li key={l.href} class="nav__item--sub" data-sub-item={l.href} data-sub-open={String(subOpen === l.href)}>
                <a href={l.href} class="nav__link" aria-current={l.current ? "page" : undefined} onClick={close}>{l.label}</a>
                <button
                  type="button"
                  class="nav__sub-toggle"
                  data-sub={l.href}
                  aria-expanded={subOpen === l.href}
                  aria-controls={`sub-${l.href.replace(/\W+/g, "")}`}
                  aria-label={`${l.label}, ${text.subToggle}`}
                  onClick={() => setSubOpen(subOpen === l.href ? null : l.href)}
                />
                <ul class="nav__sub" id={`sub-${l.href.replace(/\W+/g, "")}`}>
                  {l.sub.map((s) => (
                    <li key={s.href}><a href={s.href} class={s.desc ? "nav__sub-link nav__sub-link--desc" : "nav__sub-link"} onClick={close}>{s.desc ? <><span class="nav__sub-label">{s.label}</span><span class="nav__sub-desc">{s.desc}</span></> : s.label}</a></li>
                  ))}
                </ul>
              </li>
            ) : (
              <li key={l.href}>
                <a href={l.href} class="nav__link" aria-current={l.current ? "page" : undefined} onClick={close}>{l.label}</a>
              </li>
            ))}
            {/* the call to action as the last row of the open phone menu */}
            <li class="nav__cta-item">
              <a href={cta.href} class="nav__link nav__link--cta" aria-current={cta.current ? "page" : undefined} onClick={close}>{cta.label}</a>
            </li>
          </ul>
        </nav>

        <button
          ref={burger}
          class="nav__burger"
          type="button"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => { setOpen(!open); setSubOpen(null); }}
        >
          <span class="vh">{text.menu}</span>
          <span class="nav__burger-lines" aria-hidden="true" />
        </button>
        {languages.length > 1 && (
          <nav class="nav__langs" aria-label={text.languageAria}>
            <details class="lang" ref={langMenu}>
              <summary class="lang__button">
                <span class="vh">{`${text.languageAria}: `}</span>
                <span class="lang__name" lang={currentLanguage?.lang}>{currentLanguage?.name}</span>
                {/* narrow bar: the code stands for the name, which is read out instead */}
                <span class="lang__code" aria-hidden="true">{currentLanguage?.lang.toUpperCase()}</span>
              </summary>
              <ul class="lang__list lang__menu">
                {languages.map((l) => <li key={l.lang}>{option(l)}</li>)}
              </ul>
            </details>
          </nav>
        )}
        <ThemeToggle toLight={text.toLight} toDark={text.toDark} label={text.themeLabel} />
        <a href={cta.href} class="nav__cta" aria-current={cta.current ? "page" : undefined}>{cta.label}</a>
      </div>
    </header>
  );
}
