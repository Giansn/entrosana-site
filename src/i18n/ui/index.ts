// Shared chrome: layout, header, theme switch, footer.
import en from "./en.json";
import de from "./de.json";
import es from "./es.json";
import type { Bundle } from "../t";

export const ui: Bundle<typeof en> = { en, de, es };
