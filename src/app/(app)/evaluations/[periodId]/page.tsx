import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, canScore, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { formatDate, today } from "@/lib/dates";
import { num, periodLabel, pointsOf } from "@/lib/format";
import { finalizeDue, reopenable, scoredBy, teamOf } from "@/lib/evaluations";
import { Flash } from "@/components/Flash";
import { ScorePct, StatusBadge } from "@/components/Score";
import { addNewPeople, deletePeriod, setClosed } from "../actions";
import { Modal } from "@/components/Modal";
import { PopupForm } from "@/components/PopupForm";
import { TrashIcon } from "@/components/TrashIcon";
import { GridExport } from "@/components/GridExport";

export default async function PeriodPage({
  params,
  searchParams,
}: {
  params: Promise<{ periodId: string }>;
  searchParams: Promise<{ error?: string; notice?: string; dept?: string; status?: string }>;
}) {
  const user = await requireUser(canScore);
  const t = await getT();
  const sp = await searchParams;
  const { periodId } = await params;
  await finalizeDue(user.org.id);
  const period = await db.period.findFirst({
    where: { id: periodId, organizationId: user.org.id },
    include: {
      evaluations: {
        include: { employee: { include: { department: true } }, sheets: { select: { completedAt: true, scorerId: true } } },
        orderBy: [{ employee: { lastName: "asc" } }, { employee: { firstName: "asc" } }],
      },
    },
  });
  if (!period) notFound();
  const manage = canManage(user);
  const visible = manage
    ? null
    : new Set([...(await teamOf(user.org.id, user.employeeId)), ...(await scoredBy(user.org.id, user.employeeId))]);
  const mine = visible ? period.evaluations.filter((e) => visible.has(e.employeeId)) : period.evaluations;
  const shown = mine.filter(
    (e) => (!sp.dept || e.employee.departmentId === sp.dept) && (!sp.status || (sp.status === "final" ? e.final : !e.final)),
  );
  const departments = [...new Map(mine.filter((e) => e.employee.department).map((e) => [e.employee.department!.id, e.employee.department!])).values()].sort(
    (a, b) => a.name.localeCompare(b.name, t.locale),
  );
  const finals = mine.filter((e) => e.final).length;
  const late = !period.closed && period.deadline < today() && finals < mine.length;
  const tiles = [
    { id: "", label: t("Everyone"), n: mine.length },
    { id: "scoring", label: t("Being scored"), n: mine.length - finals },
    { id: "final", label: t("Final"), n: finals },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="me-auto">
          <Link href="/evaluations" className="text-sm text-slate-500 hover:text-brand-700">
            <span className="inline-block rtl:rotate-180" aria-hidden>←</span> {t("Evaluations")}
          </Link>
          <h1 className="text-2xl font-semibold">{periodLabel(t, period)}</h1>
          <p className={`text-sm ${late ? "font-medium text-red-700" : "text-slate-500"}`}>
            {formatDate(period.start, t.locale)} – {formatDate(period.end, t.locale)} · {t("Deadline: {date}", { date: formatDate(period.deadline, t.locale) })}
            {period.closed && ` · ${t("Closed")}`}
          </p>
        </div>
        {manage && !period.closed && (
          <form action={addNewPeople}>
            <input type="hidden" name="periodId" value={period.id} />
            <button className="btn-secondary" type="submit">{t("Add new staff")}</button>
          </form>
        )}
        {manage && reopenable(period, user) && (
          <form action={setClosed}>
            <input type="hidden" name="periodId" value={period.id} />
            <input type="hidden" name="closed" value={period.closed ? "0" : "1"} />
            <button className="btn-secondary" type="submit">{period.closed ? t("Reopen") : t("Close period")}</button>
          </form>
        )}
        {manage && !period.closed && (
          <Modal
            buttonLabel={<TrashIcon />}
            buttonAriaLabel={t("Delete")}
            buttonClassName="rounded p-1.5 text-red-600 hover:bg-red-50"
            title={t("Delete {period}?", { period: periodLabel(t, period) })}
            small
          >
            <PopupForm action={deletePeriod} className="space-y-4">
              <input type="hidden" name="periodId" value={period.id} />
              <p className="text-sm text-slate-700">
                {t("All its score sheets and results are deleted too. This can't be undone.")}
              </p>
              <button className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700" type="submit">
                {t("Delete")}
              </button>
            </PopupForm>
          </Modal>
        )}
      </div>
      <Flash error={sp.error} notice={sp.notice} />

      <div className="grid grid-cols-3 gap-3">
        {tiles.map((s) => (
          <Link
            key={s.id}
            href={`?status=${s.id}${sp.dept ? `&dept=${sp.dept}` : ""}`}
            className={`card py-3 hover:shadow-md ${(sp.status ?? "") === s.id ? "ring-2 ring-brand-500" : ""}`}
          >
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className="text-2xl font-semibold">{num(t, s.n)}</p>
          </Link>
        ))}
      </div>

      {departments.length > 1 && (
        <form className="flex flex-wrap items-end gap-3">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <div>
            <label className="label">{t("Department")}</label>
            <select className="input" name="dept" defaultValue={sp.dept ?? ""}>
              <option value="">{t("All")}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <button className="btn-secondary" type="submit">{t("Show")}</button>
        </form>
      )}

      <div className="card overflow-x-auto p-0">
        <GridExport title={periodLabel(t, period)}>
        <table className="table table-stack">
          <thead>
            <tr>
              <th className="ps-4">{t("Name")}</th>
              <th>{t("Department")}</th>
              <th className="text-end">{t("Efficiency")}</th>
              <th className="text-end">{t("Effectiveness")}</th>
              <th className="text-end">{t("Total score")}</th>
              <th>{t("Status")}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <tr key={e.id}>
                <td data-label={t("Name")} className="ps-4 font-medium">
                  <Link className="text-brand-700 hover:underline" href={`/evaluations/${period.id}/${e.employeeId}`}>
                    {e.employee.firstName} {e.employee.lastName}
                  </Link>
                </td>
                <td data-label={t("Department")}>{e.employee.department?.name}</td>
                <td data-label={t("Efficiency")} className="text-end">{pointsOf(t, e.efficiencyPoints, e.efficiencyMax, e.efficiency)}</td>
                <td data-label={t("Effectiveness")} className="text-end">{pointsOf(t, e.effectivenessPoints, e.effectivenessMax, e.effectiveness)}</td>
                <td data-label={t("Total score")} className="text-end"><ScorePct t={t} value={e.total} /></td>
                <td data-label={t("Status")}>
                  <StatusBadge t={t} final={e.final} done={e.sheets.filter((s) => s.scorerId && s.completedAt).length} total={e.sheets.filter((s) => s.scorerId).length} />
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={6} className="ps-4 text-slate-500">{t("No one to show.")}</td>
              </tr>
            )}
          </tbody>
        </table>
        </GridExport>
      </div>
    </div>
  );
}
