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

/** Status texts, in the page's language (src/i18n/form); English if not given. */
export interface SendText {
  sent: string; mailAppOpens: string; tryAgain: string; orWriteTo: string;
  tooMany: string; failed: string; stillHere: string; fromMailApp: string;
  /** The Hub API's error messages (English) in the page's language. */
  "err.badEmail"?: string; "err.nameMissing"?: string; "err.interestMissing"?: string;
}
// error texts of POST /api/contact (entrosana-app api/server.mjs) → key in src/i18n/form
const API_ERRORS: Record<string, keyof SendText> = {
  "bad email": "err.badEmail",
  "name missing": "err.nameMissing",
  "interest missing": "err.interestMissing",
};
const EN: SendText = {
  sent: "Sent.",
  mailAppOpens: "Your mail app opens with the message filled in. Nothing opened? ",
  tryAgain: "Try again",
  orWriteTo: " or write to ",
  tooMany: "Too many messages from here in the last hour.",
  failed: "Sending failed.",
  stillHere: "Your text is still here: ",
  fromMailApp: "send it from your mail app",
};

const SET = import.meta.env.PUBLIC_CONTACT_ENDPOINT as string | undefined;
const ENDPOINT: string | undefined =
  SET !== undefined ? SET || undefined : import.meta.env.BASE_URL === "/" ? "/api/contact" : undefined;

/** Status line: text, with [label, href] pairs rendered as links. */
export interface Status { state: "" | "ok" | "warn"; parts: (string | [string, string])[] }
export const idle: Status = { state: "", parts: [] };

export interface Message {
  name: string; email: string; org: string; interest: string; msg: string;
  subject: string; body: string;
  honeypot: string;
  /** Language of the page the form is on; anything but English is passed on. */
  lang?: string;
}

export async function send(m: Message, x: SendText = EN): Promise<{ status: Status; sent: boolean }> {
  // honeypot: people never see this field, bots fill it in
  if (m.honeypot) return { status: { state: "ok", parts: [x.sent] }, sent: true };

  const lang = m.lang && m.lang !== "en" ? m.lang : "";
  if (lang) {
    m = { ...m, interest: `${m.interest} [${lang}]`, subject: `${m.subject} [${lang}]`, body: `${m.body}\n\nLanguage: ${lang}` };
  }
  const mailto = `mailto:${MAIL}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;

  if (!ENDPOINT) {
    location.href = mailto;
    return {
      sent: false,
      status: { state: "ok", parts: [
        x.mailAppOpens,
        [x.tryAgain, mailto], x.orWriteTo, [MAIL, `mailto:${MAIL}`], ".",
      ] },
    };
  }

  try {
    const r = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: m.name, org: m.org, email: m.email, interest: m.interest, msg: m.msg, ...(lang ? { lang } : {}) }),
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      const said = j && typeof j.error === "string" ? j.error : "";
      const known = API_ERRORS[said] && x[API_ERRORS[said]];
      throw new Error(r.status === 429 ? x.tooMany : known || said || x.failed);
    }
    return { status: { state: "ok", parts: [x.sent] }, sent: true };
  } catch (err) {
    return {
      sent: false,
      status: { state: "warn", parts: [
        `${err instanceof Error ? err.message : x.failed} ${x.stillHere}`,
        [x.fromMailApp, mailto], ".",
      ] },
    };
  }
}
