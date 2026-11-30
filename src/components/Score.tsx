import type { T } from "@/lib/i18n";
import { GOOD_FROM, POOR_BELOW } from "@/lib/calc";
import { pct } from "@/lib/format";

/** A percentage, green from 75 and red under 50, each with a mark so colour is never the only sign. */
export function ScorePct({ t, value }: { t: T; value: number | null | undefined }) {
  if (value == null) return <span className="text-slate-400">—</span>;
  if (value >= GOOD_FROM)
    return (
      <span className="font-medium text-emerald-700">
        {pct(t, value)} <span aria-label={t("Good")}>▲</span>
      </span>
    );
  if (value < POOR_BELOW)
    return (
      <span className="font-medium text-red-700">
        {pct(t, value)} <span aria-label={t("Poor")}>▼</span>
      </span>
    );
  return <span>{pct(t, value)}</span>;
}

/** Being scored, or the result is in. */
export function StatusBadge({ t, final, done, total }: { t: T; final: boolean; done?: number; total?: number }) {
  if (final) return <span className="inline-block whitespace-nowrap rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">{t("Final")}</span>;
  return (
    <span className="inline-block whitespace-nowrap rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {total ? t("Scored {done} of {total}", { done: pct0(t, done ?? 0), total: pct0(t, total) }) : t("Being scored")}
    </span>
  );
}

const pct0 = (t: T, n: number) => new Intl.NumberFormat(t.locale).format(n);
