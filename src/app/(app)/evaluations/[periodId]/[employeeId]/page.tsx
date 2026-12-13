import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, canScore, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { formatDate } from "@/lib/dates";
import { factorText } from "@/lib/defaults";
import { num, pct, periodLabel, pointsOf } from "@/lib/format";
import { factorsFor, finalizeDue, maySee } from "@/lib/evaluations";
import { Flash } from "@/components/Flash";
import { ScorePct, StatusBadge } from "@/components/Score";
import { ScoreForm } from "./ScoreForm";
import { GridExport } from "@/components/GridExport";

export default async function ScorePage({
  params,
  searchParams,
}: {
  params: Promise<{ periodId: string; employeeId: string }>;
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const user = await requireUser(canScore);
  const t = await getT();
  const { periodId, employeeId } = await params;
  if (employeeId === user.employeeId) redirect("/me");
  await finalizeDue(user.org.id);
  const ev = await db.evaluation.findFirst({
    where: { periodId, employeeId, period: { organizationId: user.org.id } },
    include: {
      sheets: { include: { scores: true, scorer: { select: { firstName: true, lastName: true } } }, orderBy: { slot: "asc" } },
      period: { include: { indicators: { orderBy: { position: "asc" } } } },
      employee: { include: { department: true, manager: { select: { firstName: true, lastName: true } } } },
    },
  });
  if (!ev) notFound();
  const mySheet = user.employeeId ? ev.sheets.find((s) => s.scorerId === user.employeeId) : undefined;
  if (!mySheet && !(await maySee(user, employeeId))) redirect(`/evaluations/${periodId}`);

  const p = ev.employee;
  const factors = factorsFor(ev.period.indicators, ev.employee)
    .filter((f) => f.weight > 0)
    .map((f) => ({ id: f.id, kind: f.kind, weight: f.weight, ...factorText(t.lang, f) }));
  const slotName = (slot: number) => (slot === 1 ? t("Supervisor") : slot === 2 ? t("Second scorer") : slot === 3 ? t("Third scorer") : t("AI scorer"));
  const done = ev.sheets.filter((s) => s.completedAt);
  // The company's AI scores without a staff record; nobody waits for it.
  const ai = await db.aiScorer.findUnique({ where: { organizationId: user.org.id }, select: { name: true } });
  const who = (s: { scorer: { firstName: string; lastName: string } | null }) => (s.scorer ? `${s.scorer.firstName} ${s.scorer.lastName}` : (ai?.name ?? t("AI scorer")));
  const people = ev.sheets.filter((s) => s.scorerId);
  const aiSheet = done.find((s) => !s.scorerId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="me-auto">
          <Link href={`/evaluations/${periodId}`} className="text-sm text-slate-500 hover:text-brand-700">
            <span className="inline-block rtl:rotate-180" aria-hidden>←</span> {periodLabel(t, ev.period)}
          </Link>
          <h1 className="text-2xl font-semibold">
            <Link href={`/people/${p.id}`} className="hover:text-brand-700">{p.firstName} {p.lastName}</Link>
          </h1>
          <p className="text-sm text-slate-500">
            {[p.jobTitle, p.department?.name, p.manager && t("Supervisor: {name}", { name: `${p.manager.firstName} ${p.manager.lastName}` })]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge t={t} final={ev.final} done={people.filter((s) => s.completedAt).length} total={people.length} />
          <p className="text-xs text-slate-500">{t("Deadline: {date}", { date: formatDate(ev.period.deadline, t.locale) })}</p>
        </div>
      </div>
      <Flash {...await searchParams} />

      {mySheet ? (
        <>
          {mySheet.completedAt && (
            <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {t("You completed your scoring on {date}.", { date: formatDate(mySheet.completedAt, t.locale) })}
            </p>
          )}
          <ScoreForm
            sheetId={mySheet.id}
            efficiencyShare={ev.period.efficiencyShare}
            factors={factors}
            initial={Object.fromEntries(mySheet.scores.map((s) => [s.indicatorId, s.score]))}
            notes={mySheet.notes}
            editable={!mySheet.completedAt && !ev.final && !ev.period.closed}
          />
        </>
      ) : (
        <>
          <section className="card grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-slate-500">{t("Efficiency")}</p>
              <p className="text-xl font-semibold">{pointsOf(t, ev.efficiencyPoints, ev.efficiencyMax, ev.efficiency) || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">{t("Effectiveness")}</p>
              <p className="text-xl font-semibold">{pointsOf(t, ev.effectivenessPoints, ev.effectivenessMax, ev.effectiveness) || "—"}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">
                {t("Total ({a} / {b})", { a: num(t, ev.period.efficiencyShare), b: num(t, 100 - ev.period.efficiencyShare) })}
              </p>
              <p className="text-xl"><ScorePct t={t} value={ev.total} /></p>
            </div>
          </section>

          <section className="card space-y-2 p-0">
            <h2 className="px-4 pt-4 font-semibold">{t("Scorers")}</h2>
            <GridExport title={`${p.firstName} ${p.lastName} – ${t("Scorers")}`}>
            <table className="table table-stack">
              <thead>
                <tr>
                  <th className="ps-4">{t("Scorer")}</th>
                  <th>{t("As")}</th>
                  <th>{t("Completed")}</th>
                </tr>
              </thead>
              <tbody>
                {ev.sheets.map((s) => (
                  <tr key={s.id}>
                    <td data-label={t("Scorer")} className="ps-4">{who(s)}</td>
                    <td data-label={t("As")}>{slotName(s.slot)}</td>
                    <td data-label={t("Completed")}>
                      {s.completedAt ? formatDate(s.completedAt, t.locale) : <span className="text-slate-400">{t("Not yet")}</span>}
                    </td>
                  </tr>
                ))}
                {ev.sheets.length === 0 && (
                  <tr>
                    <td colSpan={3} className="ps-4 text-slate-500">{t("This person has no supervisor or scorer.")}</td>
                  </tr>
                )}
              </tbody>
            </table>
            </GridExport>
          </section>

          {canManage(user) && done.length > 0 && (
            <section className="card overflow-x-auto p-0">
              <h2 className="px-4 pt-4 font-semibold">{t("Scores by scorer")}</h2>
              <GridExport title={`${p.firstName} ${p.lastName} – ${t("Scores by scorer")}`}>
              <table className="table">
                <thead>
                  <tr>
                    <th className="ps-4">{t("Factor")}</th>
                    <th className="text-center">{t("Weight")}</th>
                    {done.map((s) => (
                      <th key={s.id} className="text-center">{who(s)}</th>
                    ))}
                    <th className="text-center">{t("Average (of 5)")}</th>
                    <th className="text-center">{t("Share of the weight")}</th>
                    <th className="pe-4 text-end">{t("Points (of the weight)")}</th>
                  </tr>
                </thead>
                <tbody>
                  {factors.map((f) => {
                    const given = done.map((s) => s.scores.find((x) => x.indicatorId === f.id)?.score ?? null);
                    const valid = given.filter((v): v is number => v != null);
                    const avg = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
                    return (
                      <tr key={f.id}>
                        <td className="ps-4">{f.name}</td>
                        <td className="text-center">{num(t, f.weight)}</td>
                        {given.map((g, i) => (
                          <td key={i} className="text-center">{g == null ? "—" : num(t, g)}</td>
                        ))}
                        <td className="whitespace-nowrap text-center">{avg == null ? "—" : t("{points} of {max}", { points: num(t, avg), max: num(t, 5) })}</td>
                        <td className="text-center">{avg == null ? "—" : pct(t, avg * 20)}</td>
                        <td className="whitespace-nowrap pe-4 text-end">
                          {avg == null ? "—" : t("{points} of {max}", { points: num(t, (f.weight * avg) / 5), max: num(t, f.weight) })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </GridExport>
              {aiSheet && (
                <div className="space-y-1 px-4 pb-4 text-sm">
                  <p className="font-medium">{t("Reasons of {name}", { name: who(aiSheet) })}</p>
                  {factors.map((f) => {
                    const r = aiSheet.scores.find((x) => x.indicatorId === f.id)?.reason;
                    return r ? (
                      <p key={f.id}>
                        <span className="text-slate-500">{f.name}:</span> {r}
                      </p>
                    ) : null;
                  })}
                </div>
              )}
              {done.some((s) => s.notes) && (
                <div className="space-y-1 px-4 pb-4 text-sm">
                  {done
                    .filter((s) => s.notes)
                    .map((s) => (
                      <p key={s.id}>
                        <span className="font-medium">{who(s)}:</span> {s.notes}
                      </p>
                    ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
