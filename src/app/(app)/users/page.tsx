import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";
import { Flash } from "@/components/Flash";
import { Modal } from "@/components/Modal";
import { EditIcon } from "@/components/EditIcon";
import { TrashIcon } from "@/components/TrashIcon";
import { deleteUser, removeScorer, saveScorer, saveUser } from "./actions";
import { roleName } from "@/lib/roles";
import { num } from "@/lib/format";
import { Help } from "@/components/Help";
import { PopupForm } from "@/components/PopupForm";

type Person = {
  id: string;
  firstName: string;
  lastName: string;
  departmentId: string | null;
  department: { name: string } | null;
  scorer2Id: string | null;
  scorer3Id: string | null;
  user: { id: string; active: boolean } | null;
};

type Field = "scorer2Id" | "scorer3Id";

/** Who a scorer scores in one place: no one, everyone, or whole departments plus any other people. */
function reach(staff: Person[], scorerId: string, field: Field) {
  const mine = staff.filter((e) => e[field] === scorerId);
  const others = staff.filter((e) => e.id !== scorerId);
  if (!mine.length) return { kind: "none" as const, depts: [] as string[], rest: [] as Person[] };
  if (mine.length === others.length) return { kind: "all" as const, depts: [] as string[], rest: [] as Person[] };
  const depts = new Map<string, { all: number; mine: number }>();
  for (const e of others) {
    if (!e.departmentId) continue;
    const d = depts.get(e.departmentId) ?? { all: 0, mine: 0 };
    d.all++;
    if (e[field] === scorerId) d.mine++;
    depts.set(e.departmentId, d);
  }
  const full = [...depts].filter(([, d]) => d.all === d.mine).map(([id]) => id);
  const rest = mine.filter((e) => !e.departmentId || !full.includes(e.departmentId));
  return { kind: "depts" as const, depts: full, rest };
}

/** The same, as text: everyone, whole departments, then any other people by name. */
function coverage(t: T, staff: Person[], names: Map<string, string>, scorerId: string, field: Field) {
  const r = reach(staff, scorerId, field);
  if (r.kind === "none") return "—";
  if (r.kind === "all") return t("Everyone");
  const parts = r.depts.map((id) => names.get(id)!).sort();
  if (r.rest.length > 3) parts.push(t.n(r.rest.length, "{n} person", "{n} people", { n: num(t, r.rest.length) }));
  else parts.push(...r.rest.map((e) => `${e.firstName} ${e.lastName}`));
  return parts.join(" · ");
}

/** The pencil's popup: who this person scores as second and as third scorer. */
function ScorerForm({ t, e, staff, depts }: { t: T; e: Person; staff: Person[]; depts: { id: string; name: string }[] }) {
  const place = (field: Field, prefix: string, title: string) => {
    const r = reach(staff, e.id, field);
    const mode = r.rest.length ? "keep" : r.kind;
    const opt = (value: string, label: string) => (
      <label className="flex items-center gap-2 text-sm">
        <input type="radio" name={`${prefix}mode`} value={value} defaultChecked={mode === value} /> {label}
      </label>
    );
    return (
      <fieldset className="space-y-2">
        <legend className="label">{title}</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {r.rest.length > 0 && opt("keep", t("Keep as it is"))}
          {opt("none", t("No one"))}
          {opt("all", t("Everyone"))}
          {opt("depts", t("These departments"))}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 ps-6">
          {depts.map((d) => (
            <label key={d.id} className="flex items-center gap-1.5 text-sm text-slate-700">
              <input type="checkbox" name={`${prefix}dept`} value={d.id} defaultChecked={r.depts.includes(d.id)} /> {d.name}
            </label>
          ))}
        </div>
      </fieldset>
    );
  };
  return (
    <PopupForm action={saveScorer} className="space-y-4 text-start">
      <input type="hidden" name="id" value={e.id} />
      {place("scorer2Id", "s2", t("Second scorer"))}
      {place("scorer3Id", "s3", t("Third scorer"))}
      <button className="btn-primary" type="submit">{t("Save")}</button>
    </PopupForm>
  );
}

type U = { id: string; name: string; email: string; role: Role; employeeId: string | null; active: boolean };

function UserForm({ t, u, people }: { t: T; u?: U; people: { id: string; name: string; taken: boolean }[] }) {
  return (
    <PopupForm action={saveUser} className="space-y-3 text-start">
      {u && <input type="hidden" name="id" value={u.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">{t("Name")}</label>
          <input className="input" name="name" defaultValue={u?.name} required />
        </div>
        <div>
          <label className="label">{t("Email")}</label>
          <input className="input" name="email" type="email" defaultValue={u?.email} dir="ltr" required />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">{t("Role")}</label>
          <select className="input" name="role" defaultValue={u?.role ?? "EMPLOYEE"}>
            {(["EMPLOYEE", "MANAGER", "HR", "CEO"] as Role[]).map((r) => (
              <option key={r} value={r}>{roleName(t, r)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t("Staff record")}</label>
          <select className="input" name="employeeId" defaultValue={u?.employeeId ?? ""}>
            <option value="">—</option>
            {people
              .filter((p) => !p.taken || p.id === u?.employeeId)
              .map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
          </select>
        </div>
        <div>
          <label className="label">{u ? t("New password") : t("Password")}</label>
          <input className="input" name="password" type="password" minLength={8} dir="ltr" required={!u} autoComplete="new-password" />
        </div>
      </div>
      {u && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={u.active} /> {t("Active (can sign in)")}
        </label>
      )}
      <button className="btn-primary" type="submit">{t("Save")}</button>
    </PopupForm>
  );
}

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const me = await requireUser(canManage);
  const t = await getT();
  const [users, employees] = await Promise.all([
    db.user.findMany({ where: { organizationId: me.org.id }, orderBy: { name: "asc" }, include: { employee: true } }),
    db.employee.findMany({
      where: { organizationId: me.org.id, active: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      include: { user: { select: { id: true, active: true } }, department: { select: { name: true } } },
    }),
  ]);
  const people = employees.map((e) => ({ id: e.id, name: `${e.firstName} ${e.lastName}`, taken: !!e.user }));
  const scorerIds = new Set(employees.flatMap((e) => [e.scorer2Id, e.scorer3Id]).filter((id): id is string => !!id));
  const scorers = employees.filter((e) => scorerIds.has(e.id));
  const depts = await db.department.findMany({ where: { organizationId: me.org.id }, orderBy: { name: "asc" }, select: { id: true, name: true } });
  const deptNames = new Map(depts.map((d) => [d.id, d.name]));
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="flex items-center me-auto text-2xl font-semibold">{t("Users")}<Help t={t} k="users" /></h1>
        <Modal buttonLabel={`+ ${t("New user")}`} title={t("New user")} titleExtra={<Help t={t} k="newUser" />}>
          <UserForm t={t} people={people} />
        </Modal>
      </div>
      <p className="text-sm text-slate-600">
        {t("Everyone signs in at")}{" "}
        <span className="font-medium" dir="ltr">tacthr.dmbtgroup.com/{me.org.slug}</span>
      </p>
      <Flash {...await searchParams} />
      <div className="card overflow-x-auto p-0">
        <table className="table table-stack">
          <thead>
            <tr>
              <th className="ps-4">{t("Name")}</th>
              <th>{t("Email")}</th>
              <th>{t("Role")}</th>
              <th>{t("Staff record")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className={u.active ? "" : "text-slate-400"}>
                <td data-label={t("Name")} className="ps-4 font-medium">{u.name}</td>
                <td data-label={t("Email")} dir="ltr" className="text-start">{u.email}</td>
                <td data-label={t("Role")}>{roleName(t, u.role)}</td>
                <td data-label={t("Staff record")}>{u.employee && `${u.employee.firstName} ${u.employee.lastName}`}</td>
                <td className="whitespace-nowrap text-end">
                  <Modal
                    buttonLabel={<EditIcon />}
                    buttonAriaLabel={t("Edit")}
                    buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    title={u.name}
                  >
                    <UserForm t={t} u={u} people={people} />
                  </Modal>
                  {u.id !== me.id && (
                    <form action={deleteUser} className="inline">
                      <input type="hidden" name="id" value={u.id} />
                      <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="submit" aria-label={t("Delete")} title={t("Delete")}>
                        <TrashIcon />
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card overflow-x-auto p-0">
        <h2 className="px-4 pt-4 text-lg font-semibold">{t("Second and third scorers")}</h2>
        {scorers.length ? (
          <table className="table table-stack">
            <thead>
              <tr>
                <th className="ps-4">{t("Scorer")}</th>
                <th>{t("Second scorer")}</th>
                <th>{t("Third scorer")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {scorers.map((e) => (
                <tr key={e.id}>
                  <td data-label={t("Scorer")} className="ps-4 font-medium">
                    {e.firstName} {e.lastName}
                    {!e.user?.active && <span className="ms-2 text-xs font-normal text-amber-700">{t("No user account")}</span>}
                  </td>
                  <td data-label={t("Second scorer")}>{coverage(t, employees, deptNames, e.id, "scorer2Id")}</td>
                  <td data-label={t("Third scorer")}>{coverage(t, employees, deptNames, e.id, "scorer3Id")}</td>
                  <td className="whitespace-nowrap text-end">
                    <Modal
                      buttonLabel={<EditIcon />}
                      buttonAriaLabel={t("Edit")}
                      buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      title={`${e.firstName} ${e.lastName}`}
                    >
                      <ScorerForm t={t} e={e} staff={employees} depts={depts} />
                    </Modal>
                    <form action={removeScorer} className="inline">
                      <input type="hidden" name="id" value={e.id} />
                      <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="submit" aria-label={t("Delete")} title={t("Delete")}>
                        <TrashIcon />
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="px-4 py-4 text-sm text-slate-500">{t("No second or third scorers yet.")}</p>
        )}
      </div>
    </div>
  );
}
