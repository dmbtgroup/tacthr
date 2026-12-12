import Link from "next/link";
import { db } from "@/lib/db";
import { canManage, canScore, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { formatDate, today } from "@/lib/dates";
import { num, periodLabel } from "@/lib/format";
import { finalizeDue, periodChoices, scoredBy, teamOf } from "@/lib/evaluations";
import { Flash } from "@/components/Flash";
import { openPeriodAction } from "./actions";
import { Help } from "@/components/Help";
import { PopupForm } from "@/components/PopupForm";
import { GridExport } from "@/components/GridExport";

type Tab = "done" | "open" | "new";

/**
 * The scoring waiting for the user, then the periods in tabs: completed (closed), in progress, and opening a
 * new one, which only one period at a time can be.
 */
export default async function EvaluationsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string; tab?: string }> }) {
  const user = await requireUser(canScore);
  const sp = await searchParams;
  const t = await getT();
  const manage = canManage(user);
  await finalizeDue(user.org.id);
  const visible = manage
    ? null
    : new Set([...(await teamOf(user.org.id, user.employeeId)), ...(await scoredBy(user.org.id, user.employeeId))]);
  const [periods, mySheets] = await Promise.all([
    db.period.findMany({
      where: { organizationId: user.org.id },
      orderBy: [{ end: "desc" }],
      include: { evaluations: { select: { final: true, employeeId: true } } },
    }),
    user.employeeId
      ? db.scoreSheet.findMany({
          where: { scorerId: user.employeeId, completedAt: null, evaluation: { final: false, period: { closed: false, organizationId: user.org.id } } },
          include: { evaluation: { include: { employee: true, period: true } } },
          orderBy: { evaluation: { period: { deadline: "asc" } } },
        })
      : [],
  ]);

  const opened = new Set(periods.map((p) => `${p.year}-${p.frequency}-${p.index}`));
  const choices = manage ? periodChoices(user.org.frequency, today().getUTCFullYear(), opened) : [];
  const shownPeriods = manage ? periods : periods.filter((p) => p.evaluations.some((e) => visible!.has(e.employeeId)));
  const tab: Tab = sp.tab === "done" || (sp.tab === "new" && manage) ? sp.tab : "open";
  const openNow = periods.find((p) => !p.closed);
  const listed = shownPeriods.filter((p) => (tab === "done" ? p.closed : !p.closed));
  const tabLink = (id: Tab, label: string) => (
    <Link
      href={id === "open" ? "/evaluations" : `/evaluations?tab=${id}`}
      role="tab"
      aria-selected={tab === id}
      className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
        tab === id ? "bg-white text-ink shadow-sm ring-1 ring-slate-200/70" : "text-slate-600 hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center me-auto text-2xl font-semibold">{t("Evaluations")}<Help t={t} k="evaluations" /></h1>
      </div>
      <Flash {...sp} />

      {mySheets.length > 0 && (
        <section className="card space-y-2 p-0">
          <h2 className="px-4 pt-4 font-semibold">{t("Waiting for your scoring")}</h2>
          <GridExport title={t("Waiting for your scoring")}>
          <table className="table table-stack">
            <thead>
              <tr>
                <th className="ps-4">{t("Name")}</th>
                <th>{t("Evaluation period")}</th>
                <th>{t("Deadline")}</th>
              </tr>
            </thead>
            <tbody>
              {mySheets.map((s) => {
                const ev = s.evaluation;
                const late = ev.period.deadline < today();
                return (
                  <tr key={s.id}>
                    <td data-label={t("Name")} className="ps-4 font-medium">
                      <Link className="text-brand-700 hover:underline" href={`/evaluations/${ev.periodId}/${ev.employeeId}`}>
                        {ev.employee.firstName} {ev.employee.lastName}
                      </Link>
                    </td>
                    <td data-label={t("Evaluation period")}>{periodLabel(t, ev.period)}</td>
                    <td data-label={t("Deadline")} className={late ? "font-medium text-red-700" : ""}>{formatDate(ev.period.deadline, t.locale)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </GridExport>
        </section>
      )}

      <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-slate-100/70 p-1">
        {tabLink("done", t("Completed evaluations"))}
        {tabLink("open", t("Evaluations in progress"))}
        {manage && tabLink("new", t("Open a new evaluation"))}
      </div>

      {tab === "new" ? (
        <section className="card max-w-xl space-y-3">
          <h2 className="flex items-center font-semibold">{t("Open a period")}<Help t={t} k="openPeriod" /></h2>
          {openNow ? (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {t("You already have an open evaluation. Close it before opening a new one.")}{" "}
              <Link className="font-medium underline" href={`/evaluations/${openNow.id}`}>{periodLabel(t, openNow)}</Link>
            </p>
          ) : choices.length ? (
            <PopupForm action={openPeriodAction} className="space-y-3">
              <div>
                <label className="label">{t("Evaluation period")}</label>
                <select className="input" name="period">
                  {choices.map((c) => (
                    <option key={`${c.year}-${c.index}`} value={`${c.year}-${c.index}`}>
                      {periodLabel(t, { year: c.year, frequency: user.org.frequency, index: c.index })}
                    </option>
                  ))}
                </select>
              </div>
              <button className="btn-primary" type="submit">{t("Open")}</button>
            </PopupForm>
          ) : (
            <p className="text-sm text-slate-500">{t("No period can be opened right now.")}</p>
          )}
        </section>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listed.map((p) => {
            const evs = visible ? p.evaluations.filter((e) => visible.has(e.employeeId)) : p.evaluations;
            const final = evs.filter((e) => e.final).length;
            const share = evs.length ? (final / evs.length) * 100 : 0;
            return (
              <Link key={p.id} href={`/evaluations/${p.id}`} className="card space-y-2 hover:shadow-md">
                <div className="flex items-center gap-2">
                  <h2 className="me-auto font-semibold">{periodLabel(t, p)}</h2>
                  {p.closed && <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t("Closed")}</span>}
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
                  <div className="h-full rounded-full bg-emerald-600" style={{ width: `${share}%` }} />
                </div>
                <p className="text-sm text-slate-600">{t("{final} of {total} results in", { final: num(t, final), total: num(t, evs.length) })}</p>
                <p className="text-xs text-slate-500">{t("Deadline: {date}", { date: formatDate(p.deadline, t.locale) })}</p>
              </Link>
            );
          })}
          {listed.length === 0 && (
            <p className="text-slate-500">{tab === "done" ? t("No period has been completed yet.") : t("No period is in progress.")}</p>
          )}
        </div>
      )}
    </div>
  );
}
