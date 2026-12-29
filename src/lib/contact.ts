// Sending for the contact and module forms (used by the Preact islands).
//
// A form posts JSON (name, org, email, interest, msg) to the endpoint. On the
// live site that is /api/contact on the same host: the web server hands it to
// the Hub's API, which mails it to info@ with the sender as reply address and
// stores nothing. PUBLIC_CONTACT_ENDPOINT overrides the address at build time.
// Set it to an empty value, or build under a base path (a preview on a static
// host has no backend), and the same message is composed in the visitor's
// mail app instead. Either way, what was typed stays on screen until it has
// really gone out.
//
// Language: the mail to info@ stays English (topics are sent as their English
// labels), so the inbox reads the same whatever page the form was on. A form on
// a German or Spanish page adds the visitor's language: `lang` in the JSON, and
// " [de]" after the topic, which puts it in the subject line without a change
// to the Hub's API. An English form sends exactly what it sent before.
import { MAIL } from "./site";
import { mailOpens } from "./unsent";

/** Status texts, in the page's language (src/i18n/form, resolved with the English fallback). */
export interface SendText {
  sent: string; mailAppOpens: string; tryAgain: string; orWriteTo: string;
  tooMany: string; tooLong: string; failed: string; stillHere: string; fromMailApp: string;
  /** The Hub API's error messages (English) in the page's language. */
  "err.badEmail"?: string; "err.nameMissing"?: string; "err.interestMissing"?: string;
}
// error texts of POST /api/contact (entrosana-app api/server.mjs) → key in src/i18n/form
const API_ERRORS: Record<string, keyof SendText> = {
  "bad email": "err.badEmail",
  "name missing": "err.nameMissing",
  "interest missing": "err.interestMissing",
  "sending failed": "failed",   // 502: the Hub could not hand the mail to the mail server
};
// The answer waits until the mail is really out (server.mjs); after this long
// the visitor gets the mail-app way out instead of a button that spins forever.
const TIMEOUT_MS = 60_000;
// The Hub cuts a message after this many characters. So a longer one is not sent, and the visitor is
// told; maxlength on the field would cut pasted text without a word, only earlier. The mail link in
// that sentence leaves the text out: some browsers open no mail link that is this long.
const MAX_MSG = 4000;

/** An error whose message is already a text for the visitor. */
class Shown extends Error {}

const SET = import.meta.env.PUBLIC_CONTACT_ENDPOINT as string | undefined;
const ENDPOINT: string | undefined =
  SET !== undefined ? SET || undefined : import.meta.env.BASE_URL === "/" ? "/api/contact" : undefined;

/** Status line: text, with [label, href] pairs rendered as links. */
export interface Status { state: "" | "ok" | "warn"; parts: (string | [string, string])[] }
export const idle: Status = { state: "", parts: [] };

export interface Message {
  name: string; email: string; org: string; interest: string; msg: string;
  subject: string; body: string;
  /** The hidden field «website» itself, not its value: send() empties it. */
  honeypot: HTMLInputElement;
  /** Language of the page the form is on; anything but English is passed on. */
  lang?: string;
}

export async function send(m: Message, x: SendText): Promise<{ status: Status; sent: boolean }> {
  const lang = m.lang && m.lang !== "en" ? m.lang : "";
  if (lang) {
    m = { ...m, interest: `${m.interest} [${lang}]`, subject: `${m.subject} [${lang}]`, body: `${m.body}\n\nLanguage: ${lang}` };
  }
  const mailto = `mailto:${MAIL}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;

  if (!ENDPOINT) {
    mailOpens();
    location.href = mailto;
    return {
      sent: false,
      status: { state: "ok", parts: [
        x.mailAppOpens,
        [x.tryAgain, mailto], x.orWriteTo, [MAIL, `mailto:${MAIL}`], ".",
      ] },
    };
  }

  const n = m.msg.trim().length;
  if (n > MAX_MSG) {
    return {
      sent: false,
      status: { state: "warn", parts: [
        // German writes 4’321 as in the sentence itself; the browsers' own number format has ' or ’
        x.tooLong.replace("{n}", lang === "de" ? String(n).replace(/\B(?=(\d{3})+$)/g, "’") : String(n)),
        x.orWriteTo, [MAIL, `mailto:${MAIL}`], ".",
      ] },
    };
  }

  // honeypot: a field people never see. Bots fill it in, and some password managers do it for a
  // person; so nothing goes out, and nothing says that it did. The field is emptied: a person's
  // next try goes through, as on the platform.
  if (m.honeypot.value) {
    m.honeypot.value = "";
    return {
      sent: false,
      status: { state: "warn", parts: [`${x.failed} ${x.tryAgain}`, x.orWriteTo, [MAIL, mailto], "."] },
    };
  }

  try {
    const r = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: m.name, org: m.org, email: m.email, interest: m.interest, msg: m.msg, ...(lang ? { lang } : {}) }),
      // older Safari has no AbortSignal.timeout: there the browser's own limit applies
      signal: typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(TIMEOUT_MS) : undefined,
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      const said = j && typeof j.error === "string" ? j.error : "";
      const known = API_ERRORS[said] && x[API_ERRORS[said]];
      throw new Shown(r.status === 429 ? x.tooMany : known || x.failed);
    }
    return { status: { state: "ok", parts: [x.sent] }, sent: true };
  } catch (err) {
    // Only our own texts reach the page: a dropped connection or a timeout
    // («Failed to fetch», «signal timed out») reads as «Sending did not work.»
    return {
      sent: false,
      status: { state: "warn", parts: [
        `${err instanceof Shown ? err.message : x.failed} ${x.stillHere}`,
        [x.fromMailApp, mailto], ".",
      ] },
    };
  }
}
