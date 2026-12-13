import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { appliesTo, averageScores } from "@/lib/calc";
import { formatDate } from "@/lib/dates";
import { factorText } from "@/lib/defaults";
import { num, periodLabel, periodShort, pointsOf } from "@/lib/format";
import { finalizeDue, maySee } from "@/lib/evaluations";
import { LineChart, BarList } from "@/components/Charts";
import { ScorePct, StatusBadge } from "@/components/Score";
import { GridExport } from "@/components/GridExport";

/** One person's results: every period, and the factors of the latest final result (the scorers' average). */
export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const t = await getT();
  const { id } = await params;
  if (!(await maySee(user, id))) redirect("/home");
  await finalizeDue(user.org.id);
  const self = id === user.employeeId;
  const p = await db.employee.findFirst({
    where: { id, organizationId: user.org.id },
    include: {
      department: true,
      manager: true,
      evaluations: {
        where: self ? { final: true } : undefined,
        include: {
          period: { include: { indicators: { orderBy: { position: "asc" } } } },
          sheets: { where: { completedAt: { not: null } }, include: { scores: true } },
        },
        orderBy: { period: { end: "asc" } },
      },
    },
  });
  if (!p) notFound();
  const evs = p.evaluations;
  const finals = evs.filter((e) => e.final && e.total != null);
  const latest = finals[finals.length - 1];
  const before = finals[finals.length - 2];

  let factors: { label: string; value: number; text: string; detail: string }[] = [];
  if (latest) {
    const weighted = latest.period.indicators.filter((f) => f.weight > 0);
    const avg = averageScores(
      latest.sheets.map((s) => new Map(s.scores.map((x) => [x.indicatorId, x.score]))),
      weighted.map((f) => f.id),
    );
    // Factors for other departments or job titles don't show.
    const list = weighted.filter((f) => appliesTo(f, p));
    factors = list.map((f) => {
      const s = avg.get(f.id) ?? 0;
      const pts = (f.weight * s) / 5;
      return {
        label: factorText(t.lang, f).name,
        value: s * 20,
        text: t("{points} of {max}", { points: num(t, pts), max: num(t, f.weight) }),
        detail: f.kind === "EFFICIENCY" ? t("Efficiency") : t("Effectiveness"),
      };
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{p.firstName} {p.lastName}</h1>
        <p className="text-sm text-slate-500">
          {[
            p.jobTitle,
            p.department?.name,
            p.manager && t("Supervisor: {name}", { name: `${p.manager.firstName} ${p.manager.lastName}` }),
            p.startDate && t("Since {date}", { date: formatDate(p.startDate, t.locale) }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <p className="text-sm text-slate-500">{latest ? t("Total score: {period}", { period: periodLabel(t, latest.period) }) : t("Total score")}</p>
          <p className="text-3xl font-semibold"><ScorePct t={t} value={latest?.total} /></p>
          {latest && before?.total != null && (
            <p className="text-xs text-slate-500">
              {t("{change} since the period before", { change: `${latest.total! >= before.total ? "+" : ""}${num(t, latest.total! - before.total, 1)}` })}
            </p>
          )}
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">{t("Efficiency")}</p>
          <p className="text-2xl font-semibold">{latest ? pointsOf(t, latest.efficiencyPoints, latest.efficiencyMax, latest.efficiency) : "—"}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">{t("Effectiveness")}</p>
          <p className="text-2xl font-semibold">{latest ? pointsOf(t, latest.effectivenessPoints, latest.effectivenessMax, latest.effectiveness) : "—"}</p>
        </div>
      </div>

      {finals.length > 1 && (
        <section className="card space-y-2">
          <h2 className="font-semibold">{t("Score over time")}</h2>
          <LineChart
            labels={finals.map((e) => periodShort(t, e.period))}
            series={[{ name: `${p.firstName} ${p.lastName}`, values: finals.map((e) => e.total) }]}
            locale={t.locale}
            floorLabel={t("50 % floor")}
          />
        </section>
      )}

      <section className="card overflow-x-auto p-0">
        <h2 className="px-4 pt-4 font-semibold">{t("Results per period")}</h2>
        <GridExport title={`${p.firstName} ${p.lastName} – ${t("Results per period")}`}>
        <table className="table table-stack">
          <thead>
            <tr>
              <th className="ps-4">{t("Evaluation period")}</th>
              <th className="text-end">{t("Efficiency")}</th>
              <th className="text-end">{t("Effectiveness")}</th>
              <th className="text-end">{t("Total score")}</th>
              {!self && <th>{t("Status")}</th>}
            </tr>
          </thead>
          <tbody>
            {[...evs].reverse().map((e) => (
              <tr key={e.id}>
                <td data-label={t("Evaluation period")} className="ps-4">
                  {self ? (
                    periodLabel(t, e.period)
                  ) : (
                    <Link className="text-brand-700 hover:underline" href={`/evaluations/${e.periodId}/${p.id}`}>{periodLabel(t, e.period)}</Link>
                  )}
                </td>
                <td data-label={t("Efficiency")} className="text-end">{pointsOf(t, e.efficiencyPoints, e.efficiencyMax, e.efficiency)}</td>
                <td data-label={t("Effectiveness")} className="text-end">{pointsOf(t, e.effectivenessPoints, e.effectivenessMax, e.effectiveness)}</td>
                <td data-label={t("Total score")} className="text-end"><ScorePct t={t} value={e.total} /></td>
                {!self && (
                  <td data-label={t("Status")}><StatusBadge t={t} final={e.final} /></td>
                )}
              </tr>
            ))}
            {evs.length === 0 && (
              <tr>
                <td colSpan={5} className="ps-4 text-slate-500">{t("No evaluations yet.")}</td>
              </tr>
            )}
          </tbody>
        </table>
        </GridExport>
      </section>

      {latest && factors.length > 0 && (
        <section className="card space-y-3">
          <h2 className="font-semibold">{t("Factors in {period}", { period: periodLabel(t, latest.period) })}</h2>
          <BarList rows={factors} />
        </section>
      )}
    </div>
  );
}
