import { db } from "@/lib/db";
import type { T } from "@/lib/i18n";
import { num } from "@/lib/format";
import { Modal } from "@/components/Modal";
import { EditIcon } from "@/components/EditIcon";
import { TrashIcon } from "@/components/TrashIcon";
import { PopupForm } from "@/components/PopupForm";
import { removeScorer, saveScorer } from "./actions";
import { GridExport } from "@/components/GridExport";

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

/** The Staff page's last panel: each second or third scorer, who they score, with edit and remove. */
export async function ScorersPanel({ t, orgId }: { t: T; orgId: string }) {
  const [staff, depts] = await Promise.all([
    db.employee.findMany({
      where: { organizationId: orgId, active: true },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      include: { user: { select: { id: true, active: true } }, department: { select: { name: true } } },
    }),
    db.department.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const scorerIds = new Set(staff.flatMap((e) => [e.scorer2Id, e.scorer3Id]).filter((id): id is string => !!id));
  const scorers = staff.filter((e) => scorerIds.has(e.id));
  const deptNames = new Map(depts.map((d) => [d.id, d.name]));
  return (
    <div className="card overflow-x-auto p-0">
      <h2 className="px-4 pt-4 text-lg font-semibold">{t("Second and third scorers")}</h2>
      {scorers.length ? (
        <GridExport title={t("Second and third scorers")}>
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
                <td data-label={t("Second scorer")}>{coverage(t, staff, deptNames, e.id, "scorer2Id")}</td>
                <td data-label={t("Third scorer")}>{coverage(t, staff, deptNames, e.id, "scorer3Id")}</td>
                <td className="whitespace-nowrap text-end">
                  <Modal
                    buttonLabel={<EditIcon />}
                    buttonAriaLabel={t("Edit")}
                    buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    title={`${e.firstName} ${e.lastName}`}
                  >
                    <ScorerForm t={t} e={e} staff={staff} depts={depts} />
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
        </GridExport>
      ) : (
        <p className="px-4 py-4 text-sm text-slate-500">{t("No second or third scorers yet.")}</p>
      )}
    </div>
  );
}
