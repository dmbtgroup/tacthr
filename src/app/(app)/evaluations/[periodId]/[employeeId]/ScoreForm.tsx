"use client";

import { useState } from "react";
import { useT } from "@/components/I18nProvider";
import { averageScores, points, result, type Factor } from "@/lib/calc";
import { num, pct, pointsOf } from "@/lib/format";
import { saveSheet } from "../../actions";
import { Help } from "@/components/Help";
import { GridExport } from "@/components/GridExport";

export type FormFactor = Factor & { name: string; description: string | null };

/** The 1–5 scale; each option's meaning is shown with it (specification 4-2). */
export const LEVELS: { n: number; label: string; hint: string }[] = [
  { n: 1, label: "Not achieved", hint: "Not achieved, or far below the minimum standard" },
  { n: 2, label: "Weak", hint: "The factor partly achieved; needs real improvement" },
  { n: 3, label: "Acceptable", hint: "The basic, expected standard met as usual" },
  { n: 4, label: "Good", hint: "Above expectations; the factor achieved well" },
  { n: 5, label: "Excellent", hint: "Beyond the standard; the factor fully achieved, with quality" },
];

/** One scorer's form: 1–5 per factor, with each factor's points and the totals as you score. */
export function ScoreForm({
  sheetId,
  efficiencyShare,
  factors,
  initial,
  notes,
  editable,
}: {
  sheetId: string;
  efficiencyShare: number;
  factors: FormFactor[];
  initial: Record<string, number>;
  notes: string | null;
  editable: boolean;
}) {
  const t = useT();
  const [scores, setScores] = useState<Record<string, number>>(initial);
  const counted = factors.filter((f) => f.weight > 0);
  const avg = averageScores([new Map(Object.entries(scores))], counted.map((f) => f.id));
  const r = result(counted, avg, efficiencyShare);
  const complete = counted.every((f) => scores[f.id] != null);

  const table = (title: string, kind: Factor["kind"], group: typeof r.efficiency) => {
    const list = counted.filter((f) => f.kind === kind);
    return (
      <section className="card space-y-2 p-0">
        <h2 className="flex items-center px-4 pt-4 text-lg font-semibold">{title}<Help t={t} k={kind === "EFFICIENCY" ? "scoreEfficiency" : "scoreEffectiveness"} /></h2>
        <GridExport title={title}>
        <table className="table table-stack">
          <thead>
            <tr>
              <th className="ps-4">{t("Factor")}</th>
              <th className="text-center">{t("Weight")}</th>
              <th>
                {t("Score")}
                <span className="ms-0.5 text-red-600" aria-hidden>*</span>
              </th>
              <th className="pe-4 text-end">{t("Points")}</th>
            </tr>
          </thead>
          <tbody>
            {list.map((f) => {
              const s = scores[f.id];
              return (
                <tr key={f.id}>
                  <td data-label={t("Factor")} className="ps-4">
                    <p className="font-medium">{f.name}</p>
                    {f.description && <p className="text-xs text-slate-500">{f.description}</p>}
                  </td>
                  <td data-label={t("Weight")} className="text-center">{num(t, f.weight)}</td>
                  <td data-label={t("Score")}>
                    <input type="hidden" name={`score_${f.id}`} value={s ?? ""} />
                    <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={f.name}>
                      {LEVELS.map((l) => {
                        const on = s === l.n;
                        return (
                          <button
                            key={l.n}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            title={t(l.hint)}
                            disabled={!editable}
                            onClick={() => setScores((x) => ({ ...x, [f.id]: l.n }))}
                            className={`min-w-16 rounded-md border px-1 py-1 text-center leading-tight ${
                              on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                            } disabled:cursor-default ${on ? "" : "disabled:hover:bg-white"}`}
                          >
                            <span className="block font-semibold">{num(t, l.n)}</span>
                            <span className="block text-[11px]">{t(l.label)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td data-label={t("Points")} className="whitespace-nowrap pe-4 text-end">
                    {s != null ? t("{points} of {max}", { points: num(t, points(f.weight, s)), max: num(t, f.weight) }) : "—"}
                  </td>
                </tr>
              );
            })}
            <tr className="font-semibold">
              <td className="ps-4">{t("Total")}</td>
              <td className="text-center">{num(t, group.max)}</td>
              <td />
              <td className="whitespace-nowrap pe-4 text-end">{pointsOf(t, group.points, group.max, group.pct)}</td>
            </tr>
          </tbody>
        </table>
        </GridExport>
      </section>
    );
  };

  return (
    <form action={saveSheet} className="space-y-5">
      <input type="hidden" name="sheetId" value={sheetId} />
      {table(t("Efficiency"), "EFFICIENCY", r.efficiency)}
      {table(t("Effectiveness"), "EFFECTIVENESS", r.effectiveness)}
      <section className="card space-y-4">
        <div>
          <label className="label">{t("Notes")}</label>
          <textarea className="input" name="notes" rows={2} defaultValue={notes ?? ""} disabled={!editable} />
        </div>
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <p className="text-sm text-slate-500">{t("Efficiency")}</p>
            <p className="text-2xl font-semibold">{pointsOf(t, r.efficiency.points, r.efficiency.max, r.efficiency.pct) || "—"}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">{t("Effectiveness")}</p>
            <p className="text-2xl font-semibold">{pointsOf(t, r.effectiveness.points, r.effectiveness.max, r.effectiveness.pct) || "—"}</p>
          </div>
          <div className="me-auto">
            <p className="text-sm text-slate-500">
              {t("Total ({a} / {b})", { a: num(t, efficiencyShare), b: num(t, 100 - efficiencyShare) })}
            </p>
            <p className="text-2xl font-semibold">{r.total == null ? "—" : pct(t, r.total)}</p>
          </div>
          {editable && (
            <div className="flex gap-2">
              <button className="btn-secondary" type="submit" name="intent" value="save">{t("Save")}</button>
              <button className="btn-primary" type="submit" name="intent" value="complete" disabled={!complete}>{t("Complete")}</button>
            </div>
          )}
        </div>
      </section>
    </form>
  );
}
