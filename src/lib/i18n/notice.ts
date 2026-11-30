import type { T } from ".";
import { parseMsg } from "./message";
import { formatDate } from "../dates";
import { periodLabel } from "../format";

/** A stored notification in the reader's language: "@period:…" and "@date:…" values are written out for them. */
export function noticeText(t: T, stored: string) {
  const { key, vars } = parseMsg(stored);
  if (!vars) return t(key);
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(vars)) {
    const s = String(v);
    const period = s.match(/^@period:(\d+):(YEARLY|HALF|QUARTER|MONTH):(\d+)$/);
    const date = s.match(/^@date:(\d{4}-\d{2}-\d{2})$/);
    out[k] = period
      ? periodLabel(t, { year: Number(period[1]), frequency: period[2] as "HALF", index: Number(period[3]) })
      : date
        ? formatDate(new Date(`${date[1]}T00:00:00Z`), t.locale)
        : typeof v === "number"
          ? new Intl.NumberFormat(t.locale).format(v)
          : v;
  }
  return t(key, out);
}
