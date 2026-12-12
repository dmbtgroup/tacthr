import { latinDigits } from "@/lib/dates";

/** Text for matching a search: any keyboard's digits, Arabic/Persian letter forms, case and spacing alike. */
export function fold(s: string) {
  return latinDigits(s).replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\s+/g, " ").trim().toLowerCase();
}
