// Module request form on the modules page (the shared field texts are in form).
import en from "./en.json";
import de from "./de.json";
import es from "./es.json";
import type { Bundle } from "../t";

export const bundle: Bundle<typeof en> = { en, de, es };
