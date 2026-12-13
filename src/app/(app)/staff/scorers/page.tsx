import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { num } from "@/lib/format";
import { Flash } from "@/components/Flash";
import { Modal } from "@/components/Modal";
import { Help } from "@/components/Help";
import { PopupForm } from "@/components/PopupForm";
import { assignScorer } from "../actions";
import { ScorersPanel } from "../ScorersPanel";
import { ScorerForAll, type Person } from "../StaffList";
import { BackLink } from "../StaffPanel";

/** The second and third scorers: set for everyone or a department, and who each one scores. */
export default async function ScorersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string; dept?: string; replace?: string; slot?: string }>;
}) {
  const user = await requireUser(canManage);
  const t = await getT();
  const sp = await searchParams;
  const manage = true;
  const orgId = user.org.id;
  const [departments, all] = await Promise.all([
    db.department.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } }),
    db.employee.findMany({ where: { organizationId: orgId }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] }),
  ]);

  // After "Scorer for everyone": who already has a scorer in that place, grouped by the current scorer.
  let replace: {
    scorer: Person;
    slot: 2 | 3;
    dept: { id: string; name: string } | null;
    rows: { name: string; setFor: string; count: number }[];
  } | null = null;
  const replacer = manage && sp.replace ? all.find((e) => e.id === sp.replace) : undefined;
  if (replacer) {
    const slot = sp.slot === "3" ? 3 : 2;
    const dept = sp.dept ? (departments.find((d) => d.id === sp.dept) ?? null) : null;
    const key = slot === 2 ? "scorer2Id" : "scorer3Id";
    const activeAll = all.filter((e) => e.active);
    const inScope = activeAll.filter((e) => e.id !== replacer.id && (!dept || e.departmentId === dept.id));
    const byScorer = new Map<string, typeof all>();
    for (const e of inScope) {
      const cur = e[key];
      if (cur && cur !== replacer.id) byScorer.set(cur, [...(byScorer.get(cur) ?? []), e]);
    }
    const rows = [...byScorer.entries()].map(([id, list]) => {
      const s = all.find((e) => e.id === id);
      // Where this scorer is set: everyone, a whole department, or some people.
      const everywhere = activeAll.filter((e) => e[key] === id);
      const depts = [...new Set(everywhere.map((e) => e.departmentId))];
      const whole = activeAll.filter((e) => e.id !== id).every((e) => e[key] === id);
      const setFor = whole
        ? t("All active staff")
        : depts.length === 1 && depts[0] && activeAll.filter((e) => e.departmentId === depts[0] && e.id !== id).every((e) => e[key] === id)
          ? t("{department} department", { department: departments.find((d) => d.id === depts[0])?.name ?? "" })
          : t("Some people");
      return { name: s ? `${s.firstName} ${s.lastName}` : "", setFor, count: list.length };
    });
    if (rows.length) replace = { scorer: replacer, slot, dept, rows };
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="me-auto">
          <BackLink t={t} />
          <h1 className="text-2xl font-semibold">{t("Evaluators")}</h1>
        </div>
        <Modal buttonLabel={t("Scorer for everyone")} buttonClassName="btn-secondary" title={t("Scorer for everyone")} titleExtra={<Help t={t} k="scorerAll" />}>
              <ScorerForAll t={t} departments={departments} people={all} />
        </Modal>
      </div>
      <Flash error={sp.error} notice={sp.notice} />
      {replace && (
        <Modal noButton defaultOpen wide titleExtra={<Help t={t} k="replace" />} title={replace.slot === 2 ? t("Some people already have a second scorer") : t("Some people already have a third scorer")}>
          <div className="space-y-4">
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {replace.dept
                ? t(replace.slot === 2 ? "In the {department} department, these second scorers are already set:" : "In the {department} department, these third scorers are already set:", { department: replace.dept.name })
                : t(replace.slot === 2 ? "These second scorers are already set:" : "These third scorers are already set:")}
            </p>
            <table className="table">
              <thead>
                <tr>
                  <th>{t("Current scorer")}</th>
                  <th>{t("Scorer")}</th>
                  <th>{t("Set for")}</th>
                  <th className="text-end">{t("People")}</th>
                </tr>
              </thead>
              <tbody>
                {replace.rows.map((r) => (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td>{replace.slot === 2 ? t("Second scorer") : t("Third scorer")}</td>
                    <td>{r.setFor}</td>
                    <td className="text-end">{num(t, r.count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PopupForm action={assignScorer} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="scorerId" value={replace.scorer.id} />
              <input type="hidden" name="slot" value={replace.slot} />
              <input type="hidden" name="scope" value={replace.dept ? "department" : "all"} />
              <input type="hidden" name="departmentId" value={replace.dept?.id ?? ""} />
              <input type="hidden" name="confirm" value="1" />
              <p className="me-auto text-sm font-medium">
                {t(replace.slot === 2 ? "Do you want {name} to replace them as second scorer?" : "Do you want {name} to replace them as third scorer?", {
                  name: `${replace.scorer.firstName} ${replace.scorer.lastName}`,
                })}
              </p>
              <button className="btn-primary" type="submit">{t("Replace")}</button>
            </PopupForm>
          </div>
        </Modal>
      )}

      <ScorersPanel t={t} orgId={orgId} />
    </div>
  );
}
