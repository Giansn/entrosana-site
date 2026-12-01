// Legal pages: titles and framing of imprint and privacy (the legal text itself is src/legal/<page>.<lang>.html).
import en from "./en.json";
import de from "./de.json";
import es from "./es.json";
import type { Bundle } from "../t";

export const bundle: Bundle<typeof en> = { en, de, es };
