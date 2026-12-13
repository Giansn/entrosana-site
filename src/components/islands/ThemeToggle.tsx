import { useEffect, useState } from "preact/hooks";

// Dark/light switch: light is [data-theme="light"] and the default (owner
// 2026-12-07, set in Layout's <html>), dark is the state without the
// attribute; the choice is remembered under
// the live storage key. The OS preference is not consulted (owner's decision).
// The half disc is drawn in CSS (nav.css, .theme__glyph), so it has the same
// size and weight on every system; it turns half a turn when the theme
// changes. The island adds the click and the pressed state.
const KEY = "entrosana-theme";
const isLight = () => document.documentElement.getAttribute("data-theme") === "light";

export default function ThemeToggle({ toLight, toDark, label }: { toLight: string; toDark: string; label: string }) {
  const [light, setLight] = useState(false);
  useEffect(() => setLight(isLight()), []);

  const toggle = () => {
    const root = document.documentElement;
    const next = !isLight();
    if (next) root.setAttribute("data-theme", "light");
    else root.removeAttribute("data-theme");
    try { localStorage.setItem(KEY, next ? "light" : "dark"); } catch { /* private mode: choice lasts this page */ }
    setLight(next);
  };

  return (
    <button
      class="theme"
      type="button"
      aria-pressed={light}
      title={light ? toDark : toLight}
      onClick={toggle}
    >
      <span class="vh">{label}</span>
      <span class="theme__glyph" aria-hidden="true" />
    </button>
  );
}
