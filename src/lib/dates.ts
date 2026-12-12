/**
 * Dates are stored as UTC midnight and are Gregorian in every language. Evaluation periods follow the
 * calendar year.
 */

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Arabic (or Persian) digits typed on an Arabic keyboard become 0–9; Arabic separators become . and nothing. */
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

/**
 * Reads a typed date: "2025-08-27" (also with / or .) or "27/08/2025", day first as in French and Arabic.
 * Returns null for empty or impossible dates.
 */
export function parseDate(input: string | null | undefined): Date | null {
  if (!input) return null;
  const s = latinDigits(input.trim());
  const ymd = s.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
  const dmy = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  const parts = ymd ? [ymd[1], ymd[2], ymd[3]] : dmy ? [dmy[3], dmy[2], dmy[1]] : null;
  if (!parts) return null;
  const [y, mo, d] = parts.map(Number);
  if (mo < 1 || mo > 12 || d < 1) return null;
  const date = utcDate(y, mo, d);
  return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? date : null;
}

/** The value for a date box: ISO 2025-08-27. */
export function dateInputValue(d: Date | null | undefined): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

/** A date for display in the viewer's language and calendar. */
export function formatDate(d: Date | null | undefined, locale: string): string {
  if (!d) return "";
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC" }).format(d);
}

export type Freq = "YEARLY" | "HALF" | "QUARTER" | "MONTH";

/** How many months one period lasts, and how many periods a year has. */
export const MONTHS: Record<Freq, number> = { YEARLY: 12, HALF: 6, QUARTER: 3, MONTH: 1 };
export const PER_YEAR: Record<Freq, number> = { YEARLY: 1, HALF: 2, QUARTER: 4, MONTH: 12 };

/** First and last day of a period of the calendar year: index 1 is the first half, quarter or month. */
export function periodRange(year: number, freq: Freq, index: number) {
  const m = MONTHS[freq];
  const first = (index - 1) * m + 1;
  const last = first + m - 1;
  // Day 0 of the next month is the last day of this one.
  return { start: utcDate(year, first, 1), end: new Date(Date.UTC(year, last, 0)) };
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
  return { year: d.getUTCFullYear(), index: Math.floor(d.getUTCMonth() / MONTHS[freq]) + 1 };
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
