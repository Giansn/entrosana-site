import { useEffect, useState } from "preact/hooks";
import { idle, send, type Status } from "../../lib/contact";
import { useUnsent } from "../../lib/unsent";
import MailNote from "./MailNote";
import StatusLine from "./StatusLine";
import type formEn from "../../i18n/form/en.json";
import type moduleEn from "../../i18n/module-form/en.json";

// Both directions of the modules market in one place. A school or family
// requests a module here; the request goes to the inbox. A proposal goes to the
// Hub, which has the real pipeline for it (confirmation by mail, a status page,
// a person deciding on each one with a reason), so the proposal choice links
// there instead of sending a second, untracked copy by mail.
// #propose or ?kind=proposal opens it in proposal mode.
// Texts come in the page's language: `text` (shared field texts, src/i18n/form)
// and `mtext` (this form, src/i18n/module-form). The mail to info@ stays
// English: each choice's `value` is its English label.

type Kind = "request" | "proposal";
export interface Choice { value: string; label: string }

interface Props {
  mail: string;
  /** The mail section of the privacy page. */
  privacy: string;
  /** The Hub's proposal page, with the language passed on (i18n/paths appLink). */
  submit: string;
  text: typeof formEn;
  mtext: typeof moduleEn;
  options: { org: Choice[]; area: Choice[] };
  /** Language of the page; English when left out. */
  lang?: string;
}

export default function ModuleForm({ mail, privacy, submit, text, mtext, options, lang }: Props) {
  const [kind, setKind] = useState<Kind>("request");
  const [status, setStatus] = useState<Status>(idle);
  const [busy, setBusy] = useState(false);
  const form = useUnsent(text.unsent);

  useEffect(() => {
    const k = new URLSearchParams(location.search).get("kind");
    // «Back»: the browser has already marked the earlier choice again
    const marked = form.current?.querySelector<HTMLInputElement>("[name=kind]:checked")?.value;
    if (k === "proposal" || location.hash === "#propose" || marked === "proposal") setKind("proposal");
  }, []);

  const onSubmit = async (e: Event) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setBusy(true);
    setStatus({ state: "", parts: [text.sending] });
    const r = await send({
      name: f.name, email: f.email, org: f.org, interest: `Module request — ${f.area}`, msg: f.msg,
      subject: `Module request: ${f.area}`,
      body: `Module request\nName: ${f.name}\nEmail: ${f.email}\nYou are: ${f.org}\nArea: ${f.area}\n\n${f.msg}`,
      honeypot: form.elements.namedItem("website") as HTMLInputElement,
      lang,
    }, text);
    setStatus(r.status);
    setBusy(false);
    if (r.sent) form.reset();
  };

  return (
    <form class="form" id="module-form" ref={form} action={`mailto:${mail}`} method="post" encType="text/plain" onSubmit={onSubmit}>
      <fieldset class="field">
        <legend>{mtext.want}</legend>
        <div class="choice">
          <label>
            <input type="radio" name="kind" value="request" checked={kind === "request"} onChange={() => setKind("request")} />{` ${mtext.request}`}
          </label>
          <label>
            <input type="radio" name="kind" value="proposal" checked={kind === "proposal"} onChange={() => setKind("proposal")} />{` ${mtext.propose}`}
          </label>
        </div>
      </fieldset>
      {kind === "proposal" && (
        <div class="form__hub">
          <p>{mtext.hubText}</p>
          <div class="form__foot">
            <a class="btn" href={submit}>{mtext.hubCta}</a>
          </div>
        </div>
      )}
      {/* While «Propose» is chosen these fields stay in the page, hidden: what was typed is still there on the way back. */}
      <div class="form__request" hidden={kind === "proposal"}>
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
            <span>{mtext.youAre}</span>
            <select name="org" required>
              <option value="" disabled selected>{text.choose}</option>
              {options.org.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <label class="field">
            <span>{mtext.area}</span>
            <select name="area" required>
              <option value="" disabled selected>{text.choose}</option>
              {options.area.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>
        <label class="field">
          <span>{mtext.details}</span>
          <span class="hint">{mtext.detailsHint}</span>
          <textarea name="msg" rows={5} required />
        </label>
        <div class="vh" aria-hidden="true">
          <label>{`${text.website} `}<input name="website" type="text" tabIndex={-1} autocomplete="off" /></label>
        </div>
        <div class="form__foot">
          <button class="btn" type="submit" disabled={busy || kind === "proposal"}>{text.send}</button>
          <StatusLine status={status} />
        </div>
      </div>
      {kind === "request" && <MailNote before={mtext.storageNote} mail={mail} text={text} privacy={privacy} />}
    </form>
  );
}
