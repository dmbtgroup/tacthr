import Link from "next/link";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { dateToJalali, daysBetween, formatDate, periodDeadline, periodRange, today } from "@/lib/dates";
import { num, periodLabel } from "@/lib/format";
import { finalizeDue, periodChoices, scoredBy, teamOf } from "@/lib/evaluations";
import { ScorePct } from "@/components/Score";

/** HR records the meeting's decision: an improvement plan, or the end of employment (the person is marked as left). */
async function resolveAlert(form: FormData) {
  "use server";
  const user = await requireUser(canManage);
  const alert = await db.alert.findFirst({ where: { id: String(form.get("id")), organizationId: user.org.id } });
  const decision = String(form.get("decision"));
  if (!alert || (decision !== "PLAN" && decision !== "END")) return;
  await db.$transaction(async (tx) => {
    await tx.alert.update({ where: { id: alert.id }, data: { resolved: true, decision } });
    if (decision === "END" && alert.employeeId) await tx.employee.update({ where: { id: alert.employeeId }, data: { active: false } });
  });
  revalidatePath("/home");
}

/** The start page: the scoring waiting for the user, the open periods' progress, and alerts for HR. */
export default async function HomePage() {
  const user = await requireUser();
  const t = await getT();
  const orgId = user.org.id;
  const manage = canManage(user);
  await finalizeDue(orgId);
  const visible =
    manage || user.role === "EMPLOYEE"
      ? null
      : new Set([...(await teamOf(orgId, user.employeeId)), ...(await scoredBy(orgId, user.employeeId))]);
  const periods =
    manage || visible
      ? await db.period.findMany({
          where: { organizationId: orgId, closed: false },
          orderBy: { end: "desc" },
          include: { evaluations: { select: { employeeId: true, final: true } } },
        })
      : [];
  const waiting = user.employeeId
    ? await db.scoreSheet.count({
        where: { scorerId: user.employeeId, completedAt: null, evaluation: { final: false, period: { organizationId: orgId, closed: false } } },
      })
    : 0;

  const alerts = manage
    ? await db.alert.findMany({ where: { organizationId: orgId, resolved: false }, include: { employee: true }, orderBy: { createdAt: "desc" } })
    : [];
  // The two periods behind each "two in a row under 50" alert.
  const lows = await Promise.all(
    alerts.map((a) =>
      db.evaluation.findMany({
        where: { employeeId: a.employeeId ?? "", final: true },
        include: { period: true },
        orderBy: { period: { end: "desc" } },
        take: 2,
      }),
    ),
  );
  const opened = await db.period.findMany({ where: { organizationId: orgId }, select: { year: true, frequency: true, index: true } });
  // Periods to open now: those whose scoring deadline hasn't passed.
  const toOpen = manage
    ? periodChoices(user.org.frequency, dateToJalali(today()).jy, new Set(opened.map((p) => `${p.year}-${p.frequency}-${p.index}`))).filter(
        (c) => periodDeadline(periodRange(c.year, user.org.frequency, c.index).end, user.org.frequency) >= today(),
      )
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("Welcome, {name}", { name: user.name })}</h1>

      {waiting > 0 && (
        <section className="card flex flex-wrap items-center gap-3">
          <p className="me-auto">{t.n(waiting, "{n} person is waiting for your scoring.", "{n} people are waiting for your scoring.", { n: num(t, waiting) })}</p>
          <Link className="btn-primary" href="/evaluations">{t("Score now")}</Link>
        </section>
      )}

      {toOpen.length > 0 && (
        <section className="card flex flex-wrap items-center gap-3">
          <p className="me-auto">
            {t("{period} can be opened for scoring.", { period: periodLabel(t, { ...toOpen[0], frequency: user.org.frequency }) })}
          </p>
          <Link className="btn-primary" href="/evaluations">{t("Open a period")}</Link>
        </section>
      )}

      {periods.map((period) => {
        const evs = visible ? period.evaluations.filter((e) => visible.has(e.employeeId)) : period.evaluations;
        if (!evs.length) return null;
        const final = evs.filter((e) => e.final).length;
        const days = daysBetween(today(), period.deadline);
        return (
          <section key={period.id} className="card space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="me-auto font-semibold">{periodLabel(t, period)}</h2>
              <span className={`text-sm ${days < 0 ? "font-medium text-red-700" : "text-slate-500"}`}>
                {days < 0
                  ? t("Deadline: {date}", { date: formatDate(period.deadline, t.locale) })
                  : t("Deadline: {date} ({n} days left)", { date: formatDate(period.deadline, t.locale), n: num(t, days) })}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
              <div className="h-full rounded-full bg-emerald-600" style={{ width: `${(final / evs.length) * 100}%` }} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <p className="me-auto text-sm text-slate-600">{t("{final} of {total} results in", { final: num(t, final), total: num(t, evs.length) })}</p>
              <Link className="btn-secondary" href={`/evaluations/${period.id}`}>{t("Open the period")}</Link>
            </div>
          </section>
        );
      })}

      {alerts.length > 0 && (
        <section className="card space-y-3">
          <div>
            <h2 className="font-semibold">{t("Two periods in a row under 50 %")}</h2>
            <p className="text-sm text-slate-500">{t("HR meeting with the supervisor, manager and CEO on continuing employment.")}</p>
          </div>
          <ul className="divide-y divide-slate-100">
            {alerts.map((a, i) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                {a.employee && (
                  <Link className="font-medium text-brand-700 hover:underline" href={`/people/${a.employee.id}`}>
                    {a.employee.firstName} {a.employee.lastName}
                  </Link>
                )}
                <span className="flex gap-2 text-slate-600">
                  {[...lows[i]].reverse().map((e) => (
                    <span key={e.id}>
                      {periodLabel(t, e.period)}: <ScorePct t={t} value={e.total} />
                    </span>
                  ))}
                </span>
                <form action={resolveAlert} className="ms-auto flex items-center gap-2">
                  <input type="hidden" name="id" value={a.id} />
                  <select className="input w-auto py-1 text-xs" name="decision" required defaultValue="" aria-label={t("Decision")}>
                    <option value="" disabled>{t("Decision")}</option>
                    <option value="PLAN">{t("Improvement plan")}</option>
                    <option value="END">{t("End of employment")}</option>
                  </select>
                  <button className="btn-secondary px-2 py-1 text-xs" type="submit">{t("Done")}</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      {user.role === "EMPLOYEE" && user.employeeId && (
        <section className="card flex flex-wrap items-center gap-3">
          <p className="me-auto text-slate-600">{t("See your results for every period.")}</p>
          <Link className="btn-secondary" href="/me">{t("My results")}</Link>
        </section>
      )}
    </div>
  );
}
