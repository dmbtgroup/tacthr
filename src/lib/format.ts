import type { T } from "./i18n";
import { latinDigits } from "./dates";

/** A number in the viewer's digits, with up to `digits` decimals. */
export function num(t: T, n: number | null | undefined, digits = 2): string {
  if (n == null) return "";
  return new Intl.NumberFormat(t.locale, { maximumFractionDigits: digits }).format(n);
}

/** A percentage, e.g. 86.5 → "86.5 %". */
export function pct(t: T, n: number | null | undefined, digits = 2): string {
  if (n == null) return "";
  return new Intl.NumberFormat(t.locale, { style: "percent", maximumFractionDigits: digits }).format(n / 100);
}

/** Reads a typed number (Arabic digits and separators allowed); null when empty or not a number. */
export function parseNum(v: FormDataEntryValue | null): number | null {
  if (v == null) return null;
  const s = latinDigits(String(v)).trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** A year as written, without a thousands separator: 2026. */
export function year(t: T, y: number): string {
  return new Intl.NumberFormat(t.locale, { useGrouping: false }).format(y);
}

const MONTH_NAMES = Object.values({
  JANUARY: "January",
  FEBRUARY: "February",
  MARCH: "March",
  APRIL: "April",
  MAY: "May",
  JUNE: "June",
  JULY: "July",
  AUGUST: "August",
  SEPTEMBER: "September",
  OCTOBER: "October",
  NOVEMBER: "November",
  DECEMBER: "December",
});
const QUARTERS = Object.values({
  FIRST: "First quarter",
  SECOND: "Second quarter",
  THIRD: "Third quarter",
  FOURTH: "Fourth quarter",
});

type Freq = "YEARLY" | "HALF" | "QUARTER" | "MONTH";

/** The part of the year a period covers: "First half", "Third quarter", "October"; empty for a yearly one. */
export function periodPart(t: T, freq: Freq, index: number): string {
  if (freq === "HALF") return t(index === 1 ? "First half" : "Second half");
  if (freq === "QUARTER") return t(QUARTERS[index - 1]);
  if (freq === "MONTH") return t(MONTH_NAMES[index - 1]);
  return "";
}

/** "First half 2026", "Third quarter 2026", "October 2026" or "2026". */
export function periodLabel(t: T, p: { year: number; frequency: Freq; index: number }): string {
  const part = periodPart(t, p.frequency, p.index);
  return part ? `${part} ${year(t, p.year)}` : year(t, p.year);
}

/** A short two-line label for chart axes: "2026" over "First half". */
export function periodShort(t: T, p: { year: number; frequency: Freq; index: number }): string {
  const part = periodPart(t, p.frequency, p.index);
  return part ? `${year(t, p.year)}\n${part}` : year(t, p.year);
}

/** "45 of 60 (75 %)". */
export function pointsOf(t: T, points: number | null | undefined, max: number | null | undefined, percent: number | null | undefined): string {
  if (points == null || max == null) return "";
  const base = t("{points} of {max}", { points: num(t, points), max: num(t, max) });
  return percent == null ? base : `${base} (${pct(t, percent)})`;
}

export function frequencyName(t: T, f: Freq): string {
  return { YEARLY: t("Once a year"), HALF: t("Every 6 months"), QUARTER: t("Every 3 months"), MONTH: t("Every month") }[f];
}

export type Mode = "STANDARD" | "OWN" | "AI";

/** The evaluation mode a form sent; standard when it sent nothing known. */
export function readMode(v: FormDataEntryValue | null): Mode {
  return v === "OWN" || v === "AI" ? v : "STANDARD";
}

export function modeName(t: T, m: Mode): string {
  return { STANDARD: t("Standard"), OWN: t("Custom"), AI: t("AI-built") }[m];
}

export function modeNames(t: T): Record<Mode, string> {
  return { STANDARD: modeName(t, "STANDARD"), OWN: modeName(t, "OWN"), AI: modeName(t, "AI") };
}
