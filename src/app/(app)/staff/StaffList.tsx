import Link from "next/link";
import { db } from "@/lib/db";
import { canManage, canScore, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";
import { formatDate } from "@/lib/dates";
import { Flash } from "@/components/Flash";
import { Modal } from "@/components/Modal";
import { EditIcon } from "@/components/EditIcon";
import { TrashIcon } from "@/components/TrashIcon";
import { DateField } from "@/components/DateField";
import { assignScorer, deleteEmployee, importStaff, saveEmployee } from "./actions";
import { num } from "@/lib/format";
import { Help } from "@/components/Help";
import { PopupForm } from "@/components/PopupForm";
import { fold } from "@/lib/search";
import { BackLink } from "./StaffPanel";
import { importColumns } from "./import-columns";
import { GridExport } from "@/components/GridExport";
import { hasRoles, rolesFrom, type Roles } from "@/lib/handover";

export type Person = {
  id: string;
  code: string | null;
  firstName: string;
  lastName: string;
  fatherName: string | null;
  nationalId: string | null;
  idCardNo: string | null;
  birthDate: Date | null;
  married: boolean | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  jobTitle: string | null;
  departmentId: string | null;
  managerId: string | null;
  scorer2Id: string | null;
  scorer3Id: string | null;
  startDate: Date | null;
  fullTime: boolean;
  education: string | null;
  fieldOfStudy: string | null;
  priorExperience: number | null;
  active: boolean;
  aiOff: boolean;
};

const EDUCATION = [
  { value: "DIPLOMA", label: "Diploma or less" },
  { value: "ASSOCIATE", label: "Associate degree" },
  { value: "BACHELOR", label: "Bachelor's" },
  { value: "MASTER", label: "Master's" },
  { value: "DOCTORATE", label: "Doctorate or higher" },
];

/** A field label, with a red star when the field is required. */
export function L({ t, text, req }: { t: T; text: string; req?: boolean }) {
  return (
    <label className="label">
      {t(text)}
      {req && <span className="ms-0.5 text-red-600" aria-hidden>*</span>}
    </label>
  );
}

function Section({ title, help }: { title: string; help?: React.ReactNode }) {
  return (
    <h3 className="flex items-center border-b border-slate-200 pb-1 pt-2 text-sm font-semibold text-brand-700">
      {title}
      {help}
    </h3>
  );
}

/** Who takes over each of the person's roles, before they leave or are deleted. In the edit form it shows once Active is unticked. */
function HandoverFields({ t, e, roles, people, inEdit }: { t: T; e: Person; roles: Roles; people: Person[]; inEdit?: boolean }) {
  if (!hasRoles(roles)) return null;
  const options = people
    .filter((p) => p.active && p.id !== e.id)
    .map((p) => (
      <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
    ));
  const forN = (n: number) => <p className="mt-1 text-xs text-slate-500">{t.n(n, "For {n} person", "For {n} people")}</p>;
  return (
    <div className={`space-y-3 ${inEdit ? "handover" : ""}`}>
      <Section title={t("Who takes over from {name}", { name: `${e.firstName} ${e.lastName}` })} />
      <div className="grid gap-3 sm:grid-cols-3">
        {(roles.head || roles.reports > 0) && (
          <div>
            <L t={t} text={roles.head ? "New head of the company" : "New supervisor"} req />
            <select className="input" name="newManager" defaultValue="">
              <option value="">—</option>
              {options}
            </select>
            {roles.reports > 0 && forN(roles.reports)}
          </div>
        )}
        {(["scorer2", "scorer3"] as const).map((k) =>
          roles[k] > 0 ? (
            <div key={k}>
              <L t={t} text={k === "scorer2" ? "New second scorer" : "New third scorer"} req />
              <select className="input" name={k === "scorer2" ? "newScorer2" : "newScorer3"} defaultValue="">
                <option value="">—</option>
                <option value="none">{t("No one")}</option>
                {options}
              </select>
              {forN(roles[k])}
            </div>
          ) : null,
        )}
      </div>
    </div>
  );
}

function EmployeeForm({
  t,
  e,
  departments,
  people,
  ai,
  roles,
}: {
  t: T;
  e?: Person;
  departments: { id: string; name: string }[];
  people: Person[];
  /** The company's AI scorer, when it has one. */
  ai?: string | null;
  /** What the person being edited is responsible for, handed over if they leave. */
  roles?: Roles;
}) {
  const nameOf = (id: string | null) => {
    const p = id ? people.find((x) => x.id === id) : null;
    return p ? `${p.firstName} ${p.lastName}` : "";
  };
  return (
    <PopupForm action={saveEmployee} className="space-y-3 text-start">
      {e && <input type="hidden" name="id" value={e.id} />}
      <Section title={t("Personal details")} help={<Help t={t} k="personal" />} />
      <div className="grid gap-3 sm:grid-cols-4">
        <div>
          <L t={t} text="First name" req />
          <input className="input" name="firstName" defaultValue={e?.firstName} required />
        </div>
        <div>
          <L t={t} text="Last name" req />
          <input className="input" name="lastName" defaultValue={e?.lastName} required />
        </div>
        <div>
          <L t={t} text="Father's name" />
          <input className="input" name="fatherName" defaultValue={e?.fatherName ?? ""} />
        </div>
        <div>
          <L t={t} text="National ID" />
          <input className="input text-start" name="nationalId" defaultValue={e?.nationalId ?? ""} inputMode="numeric" dir="ltr" />
        </div>
        <div>
          <L t={t} text="ID card number" />
          <input className="input text-start" name="idCardNo" defaultValue={e?.idCardNo ?? ""} inputMode="numeric" dir="ltr" />
        </div>
        <div>
          <L t={t} text="Date of birth" />
          <DateField name="birthDate" value={e?.birthDate} />
        </div>
        <div>
          <L t={t} text="Marital status" />
          <select className="input" name="married" defaultValue={e?.married == null ? "" : e.married ? "yes" : "no"}>
            <option value="">—</option>
            <option value="no">{t("Single")}</option>
            <option value="yes">{t("Married")}</option>
          </select>
        </div>
        <div>
          <L t={t} text="Phone" />
          <input className="input text-start" name="phone" defaultValue={e?.phone ?? ""} inputMode="tel" dir="ltr" />
        </div>
        <div>
          <L t={t} text="Email" req />
          <input className="input text-start" name="email" type="email" defaultValue={e?.email ?? ""} dir="ltr" required />
        </div>
        <div className="sm:col-span-2">
          <L t={t} text="Home address" />
          <input className="input" name="address" defaultValue={e?.address ?? ""} />
        </div>
      </div>
      <Section title={t("Job")} help={<Help t={t} k="job" />} />
      <div className="grid gap-3 sm:grid-cols-4">
        <div>
          <L t={t} text="Personnel no." req />
          <input className="input text-start" name="code" defaultValue={e?.code ?? ""} dir="ltr" required />
        </div>
        <div>
          <L t={t} text="Job title" req />
          <input className="input" name="jobTitle" defaultValue={e?.jobTitle ?? ""} required />
        </div>
        <div>
          <L t={t} text="Department" req />
          {/* Not required in the browser: the person at the top (no supervisor) has no department. */}
          <select className="input" name="departmentId" defaultValue={e?.departmentId ?? ""}>
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
        <div>
          <L t={t} text="Start date" req />
          <DateField name="startDate" value={e?.startDate} required />
        </div>
        <div>
          <L t={t} text="Education level" />
          <select className="input" name="education" defaultValue={e?.education ?? ""}>
            <option value="">—</option>
            {EDUCATION.map((x) => (
              <option key={x.value} value={x.value}>{t(x.label)}</option>
            ))}
          </select>
        </div>
        <div>
          <L t={t} text="Prior experience (years)" />
          <input className="input" name="priorExperience" type="number" min={0} step={1} defaultValue={e?.priorExperience ?? ""} />
        </div>
        <div>
          <L t={t} text="Field of study" />
          <input className="input" name="fieldOfStudy" defaultValue={e?.fieldOfStudy ?? ""} />
        </div>
        <div className="flex items-end gap-4 pb-2 text-sm">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" name="fullTime" defaultChecked={e?.fullTime ?? true} /> {t("Full-time")}
          </label>
          {e && (
            <label className="flex items-center gap-1.5">
              <input type="checkbox" name="active" defaultChecked={e.active} /> {t("Active")}
            </label>
          )}
        </div>
      </div>
      {e?.active && roles && <HandoverFields t={t} e={e} roles={roles} people={people} inEdit />}
      <Section title={t("Scorers")} help={<Help t={t} k="scorers" />} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <L t={t} text="Supervisor" req />
          <select className="input" name="managerId" defaultValue={e?.managerId ?? ""}>
            <option value="">—</option>
            {people
              .filter((p) => p.id !== e?.id && p.active)
              .map((p) => (
                <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
              ))}
          </select>
        </div>
        <div>
          <L t={t} text="Second scorer" />
          <p className="input bg-slate-50">{nameOf(e?.scorer2Id ?? null) || <span className="text-slate-400">{t("None")}</span>}</p>
        </div>
        <div>
          <L t={t} text="Third scorer" />
          <p className="input bg-slate-50">{nameOf(e?.scorer3Id ?? null) || <span className="text-slate-400">{t("None")}</span>}</p>
        </div>
      </div>
      {ai && (
        <label className="flex items-center gap-1.5 text-sm">
          <input type="hidden" name="aiField" value="1" />
          <input type="checkbox" name="aiScored" defaultChecked={!e?.aiOff} /> {t("Scored by {name}", { name: ai })}
        </label>
      )}
      <div className="flex justify-end">
        <button className="btn-primary" type="submit">{t("Save")}</button>
      </div>
    </PopupForm>
  );
}

/** Second or third scorer for all active staff or one department. */
export function ScorerForAll({ t, departments, people }: { t: T; departments: { id: string; name: string }[]; people: Person[] }) {
  return (
    <PopupForm action={assignScorer} className="space-y-3 text-start">
      <div>
        <L t={t} text="Scorer" req />
        <select className="input" name="scorerId" required defaultValue="">
          <option value="" disabled>—</option>
          {people
            .filter((p) => p.active)
            .map((p) => (
              <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
            ))}
        </select>
      </div>
      <div>
        <L t={t} text="As which scorer?" req />
        <div className="flex gap-4 py-1 text-sm">
          <label className="flex items-center gap-1.5">
            <input type="radio" name="slot" value="2" defaultChecked /> {t("Second scorer")}
          </label>
          <label className="flex items-center gap-1.5">
            <input type="radio" name="slot" value="3" /> {t("Third scorer")}
          </label>
        </div>
      </div>
      <div className="grid items-end gap-3 sm:grid-cols-2">
        <div>
          <L t={t} text="Apply their scoring to" req />
          <div className="flex flex-col gap-1 py-1 text-sm">
            <label className="flex items-center gap-1.5">
              <input type="radio" name="scope" value="all" defaultChecked /> {t("All active staff")}
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" name="scope" value="department" /> {t("One department")}
            </label>
          </div>
        </div>
        <div>
          <L t={t} text="Department" />
          <select className="input" name="departmentId" defaultValue="">
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex justify-end">
        <button className="btn-primary" type="submit">{t("Save")}</button>
      </div>
    </PopupForm>
  );
}

export type ListParams = { error?: string; notice?: string; dept?: string; left?: string; q?: string; code?: string; edit?: string; remove?: string };

/** The staff list: HR and the CEO see everyone, a manager the people below them. */
export async function StaffList({ sp }: { sp: ListParams }) {
  const user = await requireUser(canScore);
  const t = await getT();
  const manage = canManage(user);
  const orgId = user.org.id;
  const [departments, all, ai] = await Promise.all([
    db.department.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" }, include: { _count: { select: { employees: true } } } }),
    db.employee.findMany({
      where: { organizationId: orgId },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      include: { department: true, manager: true, user: { select: { email: true } } },
    }),
    db.aiScorer.findUnique({ where: { organizationId: orgId }, select: { name: true } }),
  ]);
  // A manager sees the people they supervise, directly or through their supervisors.
  let visible = all;
  if (!manage) {
    const mine = new Set<string>();
    let frontier = user.employeeId ? [user.employeeId] : [];
    while (frontier.length) {
      const next = all.filter((e) => e.managerId && frontier.includes(e.managerId) && !mine.has(e.id)).map((e) => e.id);
      next.forEach((id) => mine.add(id));
      frontier = next;
    }
    visible = all.filter((e) => mine.has(e.id));
  }
  // Name and personnel no. match any part, whatever the keyboard's digits or Arabic/Persian letter forms.
  const q = fold(sp.q ?? "");
  const code = fold(sp.code ?? "");
  const shown = visible.filter(
    (e) =>
      (sp.left ? !e.active : e.active) &&
      (!sp.dept || (sp.dept === "none" ? !e.departmentId : e.departmentId === sp.dept)) &&
      (!q || fold(`${e.firstName} ${e.lastName}`).includes(q)) &&
      (!code || fold(e.code ?? "").includes(code)),
  );

  const activeCount = all.filter((e) => e.active).length;
  // The edit popup is built only for the person being edited, so a long list stays light.
  const filters = Object.fromEntries(
    (["q", "code", "dept", "left"] as const).flatMap((k) => (sp[k] ? [[k, sp[k] as string]] : [])),
  );
  const listHref = (edit?: string, remove?: string) => {
    const qs = new URLSearchParams({ ...filters, ...(edit ? { edit } : {}), ...(remove ? { remove } : {}) }).toString();
    return qs ? `?${qs}` : "/staff/people";
  };
  const editing = manage && sp.edit ? all.find((e) => e.id === sp.edit) : undefined;
  const removing = manage && sp.remove ? all.find((e) => e.id === sp.remove) : undefined;
  const scored = removing
    ? (await db.evaluation.count({ where: { employeeId: removing.id } })) + (await db.scoreSheet.count({ where: { scorerId: removing.id } })) > 0
    : false;
  const rolesOf = (id: string) => rolesFrom(id, all, departments);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="me-auto">
          {manage && <BackLink t={t} />}
          <h1 className="flex items-center text-2xl font-semibold">{manage ? t("Staff") : t("My team")}{manage && <Help t={t} k="staff" />}</h1>
          {manage && (
            <p className="text-sm text-slate-500">
              {t("Active: {n} of {max}", { n: num(t, activeCount), max: num(t, user.org.allowedStaff) })}
            </p>
          )}
        </div>
        {manage && (
          <>
            <Modal buttonLabel={t("Import from Excel")} buttonClassName="btn-secondary" title={t("Import staff from Excel")}>
              <PopupForm action={importStaff} className="space-y-3">
                <p className="text-sm text-slate-600">
                  {t("One person per row, under a heading row, in these columns:")}
                </p>
                <ol className="list-decimal space-y-0.5 ps-6 text-sm text-slate-700">
                  {importColumns(t).map((c) => (
                    <li key={c.label}>
                      {c.label}
                      {c.required && <span className="ms-0.5 text-red-600" aria-hidden>*</span>}
                      {c.note && <span className="ms-1 text-slate-500">({c.note})</span>}
                    </li>
                  ))}
                </ol>
                <p className="text-sm text-slate-600">
                  <span className="text-red-600">*</span> {t("Required")}. {t("People already here with the same personnel no. are updated.")}
                </p>
                <a className="btn bg-emerald-600 text-white hover:bg-emerald-700" href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/staff/template`} download>
                  <svg className="me-2 h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" /></svg>
                  {t("Download the template")}
                </a>
                <input className="input" type="file" name="file" accept=".xlsx" required />
                <button className="btn-primary" type="submit">{t("Import")}</button>
              </PopupForm>
            </Modal>
            <Modal buttonLabel={`+ ${t("New person")}`} title={t("New person")} titleExtra={<Help t={t} k="editPerson" />} wide>
              <EmployeeForm t={t} departments={departments} people={all} ai={ai?.name} />
            </Modal>
          </>
        )}
      </div>
      <Flash error={sp.error} notice={sp.notice} />
      <form className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label">{t("Name")}</label>
          <input className="input" name="q" defaultValue={sp.q ?? ""} />
        </div>
        <div>
          <label className="label">{t("Personnel no.")}</label>
          <input className="input w-36 text-start" name="code" defaultValue={sp.code ?? ""} dir="ltr" />
        </div>
        <div>
          <label className="label">{t("Department")}</label>
          <select className="input" name="dept" defaultValue={sp.dept ?? ""}>
            <option value="">{t("All")}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
            <option value="none">{t("No department")}</option>
          </select>
        </div>
        <label className="flex items-center gap-2 py-2 text-sm">
          <input type="checkbox" name="left" value="1" defaultChecked={!!sp.left} /> {t("People who left")}
        </label>
        <button className="btn-secondary" type="submit">{t("Show")}</button>
      </form>

      <div className="card overflow-x-auto p-0">
        <GridExport title={t("Staff")}>
        <table className="table table-stack">
          <thead>
            <tr>
              <th className="ps-4">{t("Name")}</th>
              <th>{t("Personnel no.")}</th>
              <th>{t("Job title")}</th>
              <th>{t("Department")}</th>
              <th>{t("Supervisor")}</th>
              <th>{t("Start date")}</th>
              {manage && <th />}
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <tr key={e.id}>
                <td data-label={t("Name")} className="ps-4 font-medium">
                  {e.firstName} {e.lastName}
                  {!e.fullTime && <span className="ms-2 rounded bg-slate-100 px-1.5 text-xs text-slate-600">{t("Part-time")}</span>}
                </td>
                <td data-label={t("Personnel no.")}>{e.code}</td>
                <td data-label={t("Job title")}>{e.jobTitle}</td>
                <td data-label={t("Department")}>{e.department?.name}</td>
                <td data-label={t("Supervisor")}>{e.manager && `${e.manager.firstName} ${e.manager.lastName}`}</td>
                <td data-label={t("Start date")}>{formatDate(e.startDate, t.locale)}</td>
                {manage && (
                  <td className="whitespace-nowrap text-end">
                    <Link
                      href={listHref(e.id)}
                      scroll={false}
                      aria-label={t("Edit")}
                      title={t("Edit")}
                      className="inline-block rounded p-1.5 align-middle text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <EditIcon />
                    </Link>
                    <Link
                      href={listHref(undefined, e.id)}
                      scroll={false}
                      aria-label={t("Delete")}
                      title={t("Delete")}
                      className="inline-block rounded p-1.5 align-middle text-red-600 hover:bg-red-50"
                    >
                      <TrashIcon />
                    </Link>
                  </td>
                )}
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={7} className="ps-4 text-slate-500">{t("No one to show.")}</td>
              </tr>
            )}
          </tbody>
        </table>
        </GridExport>
      </div>
      {editing && (
        <Modal key={editing.id} noButton defaultOpen closeHref={listHref()} title={t("Edit person")} titleExtra={<Help t={t} k="editPerson" />} wide>
          <EmployeeForm t={t} e={editing} departments={departments} people={all} ai={ai?.name} roles={rolesOf(editing.id)} />
        </Modal>
      )}
      {removing && (
        <Modal key={`remove-${removing.id}`} noButton defaultOpen closeHref={listHref()} title={t("Delete {name}", { name: `${removing.firstName} ${removing.lastName}` })} wide>
          {scored ? (
            <p className="text-start text-sm text-slate-600">
              {t("{name} has scores on record. Untick Active instead of deleting.", { name: `${removing.firstName} ${removing.lastName}` })}
            </p>
          ) : (
            <PopupForm action={deleteEmployee} className="space-y-3 text-start">
              <input type="hidden" name="id" value={removing.id} />
              <p className="text-sm text-slate-600">{t("The person is deleted for good.")}</p>
              <HandoverFields t={t} e={removing} roles={rolesOf(removing.id)} people={all} />
              <div className="flex justify-end">
                <button className="btn-danger" type="submit">{t("Delete")}</button>
              </div>
            </PopupForm>
          )}
        </Modal>
      )}

    </div>
  );
}
