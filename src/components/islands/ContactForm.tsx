import { useEffect, useRef, useState } from "preact/hooks";
import { idle, send, type Status } from "../../lib/contact";
import { useUnsent } from "../../lib/unsent";
import MailNote from "./MailNote";
import StatusLine from "./StatusLine";

// Request-access form. `?interest=<id>` (from a call to action elsewhere)
// preselects the topic. Without JS the form still works: it posts to the
// visitor's mail app (mailto action, plain text).
// Texts come in the page's language (`text`, from src/i18n/form). The mail to
// info@ stays English: each topic's `value` is its English label, and a page in
// another language adds its language code (lib/contact.ts).

import type en from "../../i18n/form/en.json";

interface Props {
  interests: readonly { id: string; value: string; label: string }[];
  mail: string;
  /** The mail section of the privacy page. */
  privacy: string;
  text: typeof en;
  /** Language of the page; English when left out. */
  lang?: string;
}

export default function ContactForm({ interests, mail, privacy, text, lang }: Props) {
  const [status, setStatus] = useState<Status>(idle);
  const [busy, setBusy] = useState(false);
  const select = useRef<HTMLSelectElement>(null);
  const form = useUnsent(text.unsent);

  useEffect(() => {
    const want = new URLSearchParams(location.search).get("interest");
    const hit = interests.find((i) => i.id === want);
    if (hit && select.current) select.current.value = hit.value;
  }, []);

  const onSubmit = async (e: Event) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setBusy(true);
    setStatus({ state: "", parts: [text.sending] });
    const r = await send({
      name: f.name, email: f.email, org: f.org ?? "", interest: f.interest, msg: f.msg ?? "",
      subject: `Access request: ${f.interest}`,
      body: `Name: ${f.name}\nOrganisation: ${f.org || "—"}\nEmail: ${f.email}\nInterested in: ${f.interest}\n\n${f.msg || ""}`,
      honeypot: form.elements.namedItem("website") as HTMLInputElement,
      lang,
    }, text);
    setStatus(r.status);
    setBusy(false);
    if (r.sent) form.reset();
  };

  return (
    <form class="form" ref={form} action={`mailto:${mail}`} method="post" encType="text/plain" onSubmit={onSubmit}>
      <div class="form__row">
        <label class="field">
          <span>{text.name}</span>
          <input name="name" type="text" autocomplete="name" required />
        </label>
        <label class="field">
          <span>{text.email}</span>
          <input name="email" type="email" autocomplete="email" required />
        </label>
      </div>
      <div class="form__row">
        <label class="field">
          <span>{`${text.org} `}<span class="opt">{text.optional}</span></span>
          <input name="org" type="text" autocomplete="organization" />
        </label>
        <label class="field">
          <span>{text.interest}</span>
          <select name="interest" required ref={select}>
            <option value="" disabled selected>{text.choose}</option>
            {interests.map((i) => <option key={i.id} value={i.value}>{i.label}</option>)}
          </select>
        </label>
      </div>
      <label class="field">
        <span>{`${text.message} `}<span class="opt">{text.optional}</span></span>
        <span class="hint">{text.messageHint}</span>
        <textarea name="msg" rows={5} />
      </label>
      {/* honeypot: hidden from people and assistive tech */}
      <div class="vh" aria-hidden="true">
        <label>{`${text.website} `}<input name="website" type="text" tabIndex={-1} autocomplete="off" /></label>
      </div>
      <div class="form__foot">
        <button class="btn" type="submit" disabled={busy}>{text.send}</button>
        <StatusLine status={status} />
      </div>
      <MailNote mail={mail} text={text} privacy={privacy} />
    </form>
  );
}
