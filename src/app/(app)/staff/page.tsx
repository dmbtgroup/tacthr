import { db } from "@/lib/db";
import { canManage, canScore, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { Flash } from "@/components/Flash";
import { Help } from "@/components/Help";
import { StaffList, type ListParams } from "./StaffList";
import { StaffPanel } from "./StaffPanel";

/** The Staff tab: for HR and the CEO, panels opening the staff list, the departments and the evaluators; a manager sees their team. */
export default async function StaffPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const user = await requireUser(canScore);
  const sp = await searchParams;
  if (!canManage(user)) return <StaffList sp={sp} />;
  const t = await getT();
  const orgId = user.org.id;
  const [total, active, departments, withStaff, staff] = await Promise.all([
    db.employee.count({ where: { organizationId: orgId } }),
    db.employee.count({ where: { organizationId: orgId, active: true } }),
    db.department.count({ where: { organizationId: orgId } }),
    db.department.count({ where: { organizationId: orgId, employees: { some: { active: true } } } }),
    db.employee.findMany({ where: { organizationId: orgId, active: true }, select: { scorer2Id: true, scorer3Id: true } }),
  ]);
  const second = new Set(staff.map((e) => e.scorer2Id).filter(Boolean)).size;
  const third = new Set(staff.map((e) => e.scorer3Id).filter(Boolean)).size;
  return (
    <div className="space-y-6">
      <h1 className="flex items-center text-2xl font-semibold">{t("Staff")}<Help t={t} k="staff" /></h1>
      <Flash error={sp.error} notice={sp.notice} />
      <StaffPanel
        t={t}
        href="/staff/people"
        title={t("Staff")}
        note={t("Open to add, import, filter and edit staff, with their supervisors.")}
        stats={[
          [t("Staff"), total],
          [t("Active"), active],
          [t("Allowed"), user.org.allowedStaff],
        ]}
      />
      <StaffPanel
        t={t}
        href="/staff/departments"
        title={t("Departments")}
        note={t("Open to add and edit the departments staff belong to.")}
        stats={[
          [t("Departments"), departments],
          [t("With staff"), withStaff],
        ]}
      />
      <StaffPanel
        t={t}
        href="/staff/scorers"
        title={t("Evaluators")}
        note={t("Open to set the second and third scorers, for everyone or a department.")}
        stats={[
          [t("Second scorers"), second],
          [t("Third scorers"), third],
        ]}
      />
    </div>
  );
}
