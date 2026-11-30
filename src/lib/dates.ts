import { toGregorian, toJalaali, jalaaliMonthLength } from "jalaali-js";

/**
 * Dates are stored as UTC midnight. Persian screens show and accept Jalali dates (1404/06/05),
 * English screens Gregorian ones (2025-08-27). Evaluation periods always follow the Persian year.
 */

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Persian or Arabic digits typed on a Persian keyboard become 0–9; Persian separators become . and nothing. */
export function latinDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/[٬,]/g, "");
}

export function utcDate(y: number, m: number, d: number) {
  return new Date(Date.UTC(y, m - 1, d));
}

export function jalaliToDate(jy: number, jm: number, jd: number) {
  const g = toGregorian(jy, jm, jd);
  return utcDate(g.gy, g.gm, g.gd);
}

export function dateToJalali(d: Date) {
  return toJalaali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/**
 * Reads a typed date: Jalali "1404/6/5" (year below 1700) or Gregorian "2025-08-27".
 * Returns null for empty or impossible dates.
 */
export function parseDate(input: string | null | undefined): Date | null {
  if (!input) return null;
  const m = latinDigits(input.trim()).match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1) return null;
  if (y < 1700) {
    if (d > jalaaliMonthLength(y, mo)) return null;
    return jalaliToDate(y, mo, d);
  }
  const date = utcDate(y, mo, d);
  return date.getUTCMonth() === mo - 1 ? date : null;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The value for a date box: Jalali for Persian, Gregorian ISO for English. */
export function dateInputValue(d: Date | null | undefined, lang: "fa" | "en"): string {
  if (!d) return "";
  if (lang === "fa") {
    const j = dateToJalali(d);
    return `${j.jy}/${pad(j.jm)}/${pad(j.jd)}`;
  }
  return d.toISOString().slice(0, 10);
}

/** A date for display in the viewer's language and calendar. */
export function formatDate(d: Date | null | undefined, locale: string): string {
  if (!d) return "";
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC" }).format(d);
}

/** The Jalali year that a date falls in. */
export function jalaliYear(d: Date) {
  return dateToJalali(d).jy;
}

export type Freq = "YEARLY" | "HALF" | "QUARTER" | "MONTH";

/** How many months one period lasts, and how many periods a year has. */
export const MONTHS: Record<Freq, number> = { YEARLY: 12, HALF: 6, QUARTER: 3, MONTH: 1 };
export const PER_YEAR: Record<Freq, number> = { YEARLY: 1, HALF: 2, QUARTER: 4, MONTH: 12 };

/** First and last day of a period of the Persian year: index 1 is the first half, season or month. */
export function periodRange(year: number, freq: Freq, index: number) {
  const m = MONTHS[freq];
  const first = (index - 1) * m + 1;
  const last = first + m - 1;
  return { start: jalaliToDate(year, first, 1), end: jalaliToDate(year, last, jalaaliMonthLength(year, last)) };
}

/** Days after the end of a period that scoring stays open, and that HR is told before the end. */
export function graceDays(freq: Freq) {
  return freq === "MONTH" ? 10 : 20;
}

/** The last day for scoring: 20 days after the period ends (10 for monthly evaluation). */
export function periodDeadline(end: Date, freq: Freq) {
  const d = new Date(end);
  d.setUTCDate(d.getUTCDate() + graceDays(freq));
  return d;
}

/** The period a date falls in. */
export function periodOf(d: Date, freq: Freq) {
  const j = dateToJalali(d);
  return { year: j.jy, index: Math.floor((j.jm - 1) / MONTHS[freq]) + 1 };
}

/** The period before. */
export function previousPeriod(year: number, freq: Freq, index: number) {
  return index > 1 ? { year, index: index - 1 } : { year: year - 1, index: PER_YEAR[freq] };
}

/** Today at UTC midnight. */
export function today() {
  const n = new Date();
  return utcDate(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate());
}

/** Whole days from a to b. */
export function daysBetween(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}
