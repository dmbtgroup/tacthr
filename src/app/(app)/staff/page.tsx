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
import { assignScorer, deleteDepartment, deleteEmployee, importStaff, saveDepartment, saveEmployee } from "./actions";
import { num } from "@/lib/format";
import { Help } from "@/components/Help";
import { PopupForm } from "@/components/PopupForm";
import { fold } from "@/lib/search";
import { ScorersPanel } from "./ScorersPanel";

type Person = {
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
function L({ t, text, req }: { t: T; text: string; req?: boolean }) {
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

function EmployeeForm({
  t,
  e,
  departments,
  people,
  ai,
}: {
  t: T;
  e?: Person;
  departments: { id: string; name: string }[];
  people: Person[];
  /** The company's AI scorer, when it has one. */
  ai?: string | null;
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
function ScorerForAll({ t, departments, people }: { t: T; departments: { id: string; name: string }[]; people: Person[] }) {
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

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string; dept?: string; left?: string; q?: string; code?: string; replace?: string; slot?: string }>;
}) {
  const user = await requireUser(canScore);
  const t = await getT();
  const sp = await searchParams;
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
                  <li>{t("Personnel no.")}<span className="ms-0.5 text-red-600" aria-hidden>*</span></li>
                  <li>{t("First name")}<span className="ms-0.5 text-red-600" aria-hidden>*</span></li>
                  <li>{t("Last name")}<span className="ms-0.5 text-red-600" aria-hidden>*</span></li>
                  <li>{t("Job title")}<span className="ms-0.5 text-red-600" aria-hidden>*</span></li>
                  <li>{t("Department")}<span className="ms-0.5 text-red-600" aria-hidden>*</span> <span className="text-slate-500">({t("except for the person with no supervisor")})</span></li>
                  <li>{t("Supervisor's personnel no.")}</li>
                  <li>{t("Start date (e.g. 2021-01-27)")}<span className="ms-0.5 text-red-600" aria-hidden>*</span></li>
                  <li>{t("Full-time (yes / no)")}</li>
                  <li>{t("Father's name")}</li>
                  <li>{t("National ID")}</li>
                  <li>{t("ID card number")}</li>
                  <li>{t("Date of birth")}</li>
                  <li>{t("Married (yes / no)")}</li>
                  <li>{t("Phone")}</li>
                  <li>{t("Email")}<span className="ms-0.5 text-red-600" aria-hidden>*</span></li>
                  <li>{t("Home address")}</li>
                  <li>{t("Education level")}</li>
                  <li>{t("Field of study")}</li>
                  <li>{t("Prior experience (years)")}</li>
                </ol>
                <p className="text-sm text-slate-600">
                  <span className="text-red-600">*</span> {t("Required")}. {t("People already here with the same personnel no. are updated.")}
                </p>
                <input className="input" type="file" name="file" accept=".xlsx" required />
                <button className="btn-primary" type="submit">{t("Import")}</button>
              </PopupForm>
            </Modal>
            <Modal buttonLabel={t("Scorer for everyone")} buttonClassName="btn-secondary" title={t("Scorer for everyone")} titleExtra={<Help t={t} k="scorerAll" />}>
              <ScorerForAll t={t} departments={departments} people={all} />
            </Modal>
            <Modal buttonLabel={`+ ${t("New person")}`} title={t("New person")} titleExtra={<Help t={t} k="editPerson" />} wide>
              <EmployeeForm t={t} departments={departments} people={all} ai={ai?.name} />
            </Modal>
          </>
        )}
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
                    <Modal
                      buttonLabel={<EditIcon />}
                      buttonAriaLabel={t("Edit")}
                      buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      title={t("Edit person")}
                      titleExtra={<Help t={t} k="editPerson" />}
                      wide
                    >
                      <EmployeeForm t={t} e={e} departments={departments} people={all} ai={ai?.name} />
                    </Modal>
                    <form action={deleteEmployee} className="inline">
                      <input type="hidden" name="id" value={e.id} />
                      <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="submit" aria-label={t("Delete")} title={t("Delete")}>
                        <TrashIcon />
                      </button>
                    </form>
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
      </div>

      {manage && (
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
      )}
      {manage && <ScorersPanel t={t} orgId={orgId} />}
    </div>
  );
}
