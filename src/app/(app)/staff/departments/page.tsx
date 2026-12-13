import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { Flash } from "@/components/Flash";
import { Modal } from "@/components/Modal";
import { EditIcon } from "@/components/EditIcon";
import { TrashIcon } from "@/components/TrashIcon";
import { Help } from "@/components/Help";
import { PopupForm } from "@/components/PopupForm";
import { deleteDepartment, saveDepartment } from "../actions";
import { BackLink } from "../StaffPanel";

export default async function DepartmentsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const user = await requireUser(canManage);
  const t = await getT();
  const sp = await searchParams;
  const departments = await db.department.findMany({
    where: { organizationId: user.org.id },
    orderBy: { name: "asc" },
    include: { _count: { select: { employees: true } } },
  });
  return (
    <div className="space-y-6">
      <div>
        <BackLink t={t} />
        <h1 className="text-2xl font-semibold">{t("Departments")}</h1>
      </div>
      <Flash error={sp.error} notice={sp.notice} />
        <section className="card space-y-3">
          <div className="flex items-center gap-3">
            <h2 className="me-auto text-lg font-semibold">{t("Departments")}</h2>
            <Modal buttonLabel={`+ ${t("Add")}`} buttonClassName="btn-secondary" title={t("New department")} titleExtra={<Help t={t} k="department" />}>
              <PopupForm action={saveDepartment} className="space-y-3">
                <div className="flex gap-2">
                  <input className="input" name="name" required />
                  <button className="btn-primary shrink-0" type="submit">{t("Add")}</button>
                </div>
              </PopupForm>
            </Modal>
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            {departments.map((d) => (
              <li key={d.id} className="flex items-center gap-2 py-1.5">
                <span className="me-auto">
                  {d.name} <span className="text-slate-400">({new Intl.NumberFormat(t.locale).format(d._count.employees)})</span>
                </span>
                <Modal
                  buttonLabel={<EditIcon />}
                  buttonAriaLabel={t("Edit")}
                  buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  title={t("Rename department")}
                >
                  <PopupForm action={saveDepartment} className="space-y-3">
                    <input type="hidden" name="id" value={d.id} />
                    <div className="flex gap-2">
                      <input className="input" name="name" defaultValue={d.name} required />
                      <button className="btn-primary shrink-0" type="submit">{t("Save")}</button>
                    </div>
                  </PopupForm>
                </Modal>
                <form action={deleteDepartment}>
                  <input type="hidden" name="id" value={d.id} />
                  <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="submit" aria-label={t("Delete")} title={t("Delete")}>
                    <TrashIcon />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
    </div>
  );
}
