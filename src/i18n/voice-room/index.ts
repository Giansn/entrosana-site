// Voice Room page. «Voice Room» is a product name: it stays «Voice Room» in
// every language (owner 2026-12-03), never «Sprachraum» or «sala de voz».
import en from "./en.json";
import de from "./de.json";
import es from "./es.json";
import type { Bundle } from "../t";

export const bundle: Bundle<typeof en> = { en, de, es };
