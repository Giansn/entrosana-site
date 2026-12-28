import { useEffect, useRef } from "preact/hooks";

// Text that was typed into a form and not sent is not lost without a question
// (2026-12-28). Nothing is stored and nothing is sent: the text stays in its
// fields, and they are read at the moment someone is about to leave. So a form
// that was sent or emptied again asks nothing, and one whose text came back with
// the browser's «Back» asks again.
//
// - A language link opens the page anew, with an empty form. It asks on the
//   click, in our words: Safari on the iPhone knows no "beforeunload".
// - Every other way out (another link, reload, closing the tab) gets the
//   browser's own question, where the browser has one.

const FIELDS = "input:not([type=radio]):not([name=website]), textarea";   // website: the honeypot, never seen

let mail = false;
/** The mail app is about to open. The page stays, but Chromium and Firefox fire "beforeunload" for it too. */
export function mailOpens() {
  mail = true;
  setTimeout(() => { mail = false; }, 1000);
}

/** The ref for a form; `question` is what a language link asks while the form holds unsent text. */
export function useUnsent(question: string) {
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const el = form.current;
    if (!el) return;
    const typed = () => [...el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(FIELDS)].some((f) => f.value.trim() !== "");
    const hold = (e: BeforeUnloadEvent) => {
      if (mail || !typed()) return;
      e.preventDefault();
      e.returnValue = true;   // older browsers ask only with this
    };
    // Listens only while there is text, as MDN advises: older browsers keep no page with this listener for «Back».
    const watch = () => {
      if (typed()) window.addEventListener("beforeunload", hold);
      else window.removeEventListener("beforeunload", hold);
    };
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || !typed()) return;
      if (a.protocol === "mailto:") { mailOpens(); return; }
      if (!a.hreflang || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // with a key it opens elsewhere, and this page stays
      if (a.hasAttribute("aria-current")) { e.preventDefault(); return; }   // the language the page is in: nothing to open
      if (confirm(question)) window.removeEventListener("beforeunload", hold);   // one question, not two
      else { e.preventDefault(); e.stopPropagation(); }
    };
    watch();   // text may be there before this script is
    el.addEventListener("input", watch);
    window.addEventListener("pageshow", watch);
    document.addEventListener("click", onClick, true);   // before the links' own listeners (LanguageHint)
    return () => {
      window.removeEventListener("beforeunload", hold);
      el.removeEventListener("input", watch);
      window.removeEventListener("pageshow", watch);
      document.removeEventListener("click", onClick, true);
    };
  }, [question]);

  return form;
}
