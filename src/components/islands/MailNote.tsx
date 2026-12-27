import type en from "../../i18n/form/en.json";

interface Props {
  /** A sentence of the form's own, in front. */
  before?: string;
  mail: string;
  text: typeof en;
  /** The mail section of the privacy page, in the page's language. */
  privacy: string;
}

/** Under both forms: where the message goes, and that a language model can read it (decided 2026-12-27). */
export default function MailNote({ before, mail, text, privacy }: Props) {
  return (
    <p class="small muted">
      {`${before ? `${before} ` : ""}${text.goesTo} `}<a href={`mailto:${mail}`}>{mail}</a>{`. ${text.llm} `}<a href={privacy}>{text.mailPrivacy}</a>
    </p>
  );
}
