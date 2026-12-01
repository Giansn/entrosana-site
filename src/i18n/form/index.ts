// Form labels and status lines, shared by the contact and module forms.
// The interest labels are also what the mail to info@ names as the topic.
import en from "./en.json";
import de from "./de.json";
import es from "./es.json";
import type { Bundle } from "../t";

export const bundle: Bundle<typeof en> = { en, de, es };
