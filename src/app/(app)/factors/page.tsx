import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";
import { MAX_WEIGHT_OWN, MAX_WEIGHT_STANDARD_EFFECTIVENESS, MAX_WEIGHT_STANDARD_EFFICIENCY } from "@/lib/calc";
import { factorText, reasonText } from "@/lib/defaults";
import { modeName, num } from "@/lib/format";
import { MAX_SUGGESTED_WEIGHT } from "@/lib/ai";
import { Flash } from "@/components/Flash";
import { Modal } from "@/components/Modal";
import { EditIcon } from "@/components/EditIcon";
import { TrashIcon } from "@/components/TrashIcon";
import { SplitField } from "@/components/SplitField";
import { acceptSuggestion, deleteFactor, rejectSuggestion, resetFactors, saveFactor, saveScope, saveWeights } from "./actions";
import { ScopeFields } from "@/components/ScopeFields";
import { WeightTotal } from "@/components/WeightTotal";
import { Help } from "@/components/Help";
import { PopupForm } from "@/components/PopupForm";
import { GridExport } from "@/components/GridExport";

type Kind = "EFFICIENCY" | "EFFECTIVENESS";
type F = { id: string; kind: Kind; name: string; description: string | null; weight: number; locked: boolean; fromAi: boolean; deptIds: string[]; jobTitles: string[] };
/** The departments and job titles a factor can be for. */
type Places = { depts: { id: string; name: string }[]; titles: string[]; people: { departmentId: string | null; jobTitle: string | null }[] };

/** Who a factor is for, under its name; nothing when it's for the whole company. */
function ScopeLine({ t, f, places }: { t: T; f: F; places: Places }) {
  const names = f.deptIds.length ? f.deptIds.map((id) => places.depts.find((d) => d.id === id)?.name).filter(Boolean) : f.jobTitles;
  if (!names.length) return null;
  return <p className="text-xs text-brand-700 dark:text-brand-300">{t("For: {list}", { list: names.join(" · ") })}</p>;
}
type S = { id: string; kind: Kind; name: string; description: string | null; weight: number; reason: string };

/**
 * The totals a person can have: everyone else's (the factors for the whole company), each department's
 * with its own factors added, and each job title's with its own factors and, where the people holding it
 * are in such a department, that department's too.
 */
function scopeTotals(t: T, factors: F[], places: Places) {
  const base = factors.filter((f) => !f.deptIds.length && !f.jobTitles.length);
  if (base.length === factors.length) return [{ label: t("Total"), list: factors }];
  const out = new Map<string, F[]>();
  const forDept = (id: string | null) => (id ? factors.filter((f) => f.deptIds.includes(id)) : []);
  for (const d of places.depts) {
    const own = forDept(d.id);
    if (own.length) out.set(t("Total for {name}", { name: d.name }), [...base, ...own]);
  }
  const key = (j: string) => j.trim().toLowerCase();
  const titles = new Map<string, string>();
  for (const f of factors) for (const j of f.jobTitles) if (!titles.has(key(j))) titles.set(key(j), j.trim());
  for (const [k, name] of titles) {
    const own = factors.filter((f) => f.jobTitles.some((j) => key(j) === k));
    const depts = new Set(places.people.filter((e) => e.jobTitle && key(e.jobTitle) === k).map((e) => e.departmentId));
    if (!depts.size) depts.add(null);
    for (const id of depts) {
      const extra = forDept(id);
      const dept = extra.length ? places.depts.find((d) => d.id === id)?.name : undefined;
      const label = dept ? t("Total for {title} in {department}", { title: name, department: dept }) : t("Total for {name}", { name });
      out.set(label, [...base, ...extra, ...own]);
    }
  }
  return [{ label: t("Total for everyone else"), list: base }, ...[...out].map(([label, list]) => ({ label, list }))];
}

/** Marks a factor that came from the company's AI. */
function AiBadge({ t }: { t: T }) {
  return <span className="ms-1.5 rounded bg-violet-100 px-1.5 py-0.5 align-[1px] text-[10px] font-semibold text-violet-700">{t("AI")}</span>;
}

/** The factors the company's AI suggested, each accepted with a weight or rejected by HR. */
function Suggestions({ t, list }: { t: T; list: S[] }) {
  return (
    <section className="card space-y-2 border-violet-200 p-0">
      <h2 className="flex items-center px-4 pt-4 text-lg font-semibold">{t("Suggested by the AI")}<Help t={t} k="aiSuggestions" /></h2>
      <GridExport title={t("Suggested by the AI")}>
      <table className="table table-stack">
        <thead>
          <tr>
            <th className="ps-4">{t("Factor")}</th>
            <th>{t("Why")}</th>
            <th className="w-28 whitespace-nowrap text-center">{t("Weight (0–{max})", { max: num(t, MAX_SUGGESTED_WEIGHT) })}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((s) => {
            const f = factorText(t.lang, s);
            return (
            <tr key={s.id}>
              <td data-label={t("Factor")} className="ps-4">
                <p className="font-medium">{f.name}</p>
                <p className="text-xs text-slate-500">{s.kind === "EFFICIENCY" ? t("Efficiency") : t("Effectiveness")}{f.description ? ` · ${f.description}` : ""}</p>
              </td>
              <td data-label={t("Why")} className="text-sm text-slate-600">{reasonText(t.lang, s.reason)}</td>
              <td data-label={t("Weight")} className="text-center">
                <input className="input w-20 text-center" form={`accept_${s.id}`} name="weight" type="number" min={0} max={MAX_SUGGESTED_WEIGHT} step={1} defaultValue={s.weight} aria-label={t("Weight")} required />
              </td>
              <td className="whitespace-nowrap text-end">
                <form id={`accept_${s.id}`} action={acceptSuggestion} className="inline">
                  <input type="hidden" name="id" value={s.id} />
                  <button className="btn-primary px-3 py-1.5 text-sm" type="submit">{t("Accept")}</button>
                </form>
                <form action={rejectSuggestion} className="inline">
                  <input type="hidden" name="id" value={s.id} />
                  <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="submit" aria-label={t("Reject")} title={t("Reject")}>
                    <TrashIcon />
                  </button>
                </form>
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>
      </GridExport>
    </section>
  );
}

function FactorForm({ t, f, kind, places }: { t: T; f?: F; kind: Kind; places: Places }) {
  return (
    <PopupForm action={saveFactor} className="space-y-3 text-start">
      {f && <input type="hidden" name="id" value={f.id} />}
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <div>
          <label className="label">{t("Factor")}</label>
          <input className="input" name="name" defaultValue={f?.name} required />
        </div>
        <div>
          <label className="label">{t("Weight (0–{max})", { max: MAX_WEIGHT_OWN })}</label>
          <input className="input" name="weight" type="number" min={0} max={MAX_WEIGHT_OWN} step={1} defaultValue={f?.weight} required />
        </div>
      </div>
      <div>
        <label className="label">{t("Description")}</label>
        <textarea className="input" name="description" rows={2} defaultValue={f?.description ?? ""} />
      </div>
      {kind === "EFFECTIVENESS" && !f?.locked && <ScopeFields depts={places.depts} titles={places.titles} deptIds={f?.deptIds} jobTitles={f?.jobTitles} />}
      <button className="btn-primary" type="submit">{t("Save")}</button>
    </PopupForm>
  );
}

/** Mode A: the organization's own factors, each edited in a popup. AI mode: the accepted suggestions, nothing added by hand. */
function OwnGroup({ t, title, kind, factors, places, canAdd = true }: { t: T; title: string; kind: Kind; factors: F[]; places: Places; canAdd?: boolean }) {
  return (
    <section className="card space-y-2 p-0">
      <div className="flex items-center gap-3 px-4 pt-4">
        <h2 className="me-auto flex items-center text-lg font-semibold">{title}<Help t={t} k={kind === "EFFICIENCY" ? "efficiencyFactors" : "effectivenessFactors"} /></h2>
        {canAdd && (
          <Modal buttonLabel={`+ ${t("Add")}`} buttonClassName="btn-secondary" title={t("New factor")}>
            <FactorForm t={t} kind={kind} places={places} />
          </Modal>
        )}
      </div>
      <GridExport title={title}>
      <table className="table table-stack">
        <thead>
          <tr>
            <th className="ps-4">{t("Factor")}</th>
            <th className="text-center">{t("Weight")}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {factors.map((f) => (
            <tr key={f.id} className={f.weight === 0 ? "text-slate-400" : ""}>
              <td data-label={t("Factor")} className="ps-4">
                <p className="font-medium">{f.name}{f.fromAi && <AiBadge t={t} />}</p>
                {f.description && <p className="text-xs text-slate-500">{f.description}</p>}
                <ScopeLine t={t} f={f} places={places} />
              </td>
              <td data-label={t("Weight")} className="text-center">{num(t, f.weight)}</td>
              <td className="whitespace-nowrap text-end">
                <Modal
                  buttonLabel={<EditIcon />}
                  buttonAriaLabel={t("Edit")}
                  buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  title={f.name}
                >
                  <FactorForm t={t} f={f} kind={kind} places={places} />
                </Modal>
                <form action={deleteFactor} className="inline">
                  <input type="hidden" name="id" value={f.id} />
                  <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="submit" aria-label={t("Delete")} title={t("Delete")}>
                    <TrashIcon />
                  </button>
                </form>
              </td>
            </tr>
          ))}
          {!factors.length && (
            <tr>
              <td colSpan={3} className="ps-4 text-sm text-slate-500">{t("No factors yet. Accept the AI's suggestions to add them.")}</td>
            </tr>
          )}
          {scopeTotals(t, factors, places).map((g) => (
            <tr key={g.label} className="font-semibold">
              <td className="ps-4">{g.label}</td>
              <td className="text-center">{num(t, g.list.reduce((s, f) => s + f.weight, 0))}</td>
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      </GridExport>
    </section>
  );
}

/** Mode B: locked titles, a weight box each; factors added from the AI can be removed. */
function StandardGroup({ t, title, factors, max, places }: { t: T; title: string; factors: F[]; max: number; places: Places }) {
  return (
    <section className="card space-y-2 p-0">
      <h2 className="px-4 pt-4 text-lg font-semibold">{title}</h2>
      <GridExport title={title}>
      <table className="table">
        <thead>
          <tr>
            <th className="ps-4">{t("Factor")}</th>
            <th className="w-24 text-center">{t("Weight (0–{max})", { max })}</th>
            <th className="w-20" />
          </tr>
        </thead>
        <tbody>
          {factors.map((f) => {
            const text = f.locked ? factorText(t.lang, f) : f;
            return (
              <tr key={f.id}>
                <td className="ps-4">
                  <p className="font-medium">
                    {f.locked && (
                      <svg className="me-1.5 inline h-3.5 w-3.5 align-[-2px] text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" role="img" aria-label={t("Locked")}>
                        <rect x="5" y="11" width="14" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                    )}
                    {text.name}
                    {f.fromAi && <AiBadge t={t} />}
                  </p>
                  {text.description && <p className="text-xs text-slate-500">{text.description}</p>}
                  <ScopeLine t={t} f={f} places={places} />
                </td>
                <td className="text-center">
                  <input
                    className="input w-20 text-center"
                    name={`w_${f.id}`}
                    type="number"
                    min={0}
                    max={f.locked ? max : MAX_WEIGHT_OWN}
                    step={1}
                    defaultValue={f.weight}
                    form="weights"
                    aria-label={text.name}
                    required
                  />
                </td>
                <td className="whitespace-nowrap text-end">
                  {!f.locked && f.kind === "EFFECTIVENESS" && (
                    <Modal
                      buttonLabel={<EditIcon />}
                      buttonAriaLabel={t("Edit")}
                      buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      title={f.name}
                    >
                      <PopupForm action={saveScope} className="space-y-3 text-start">
                        <input type="hidden" name="id" value={f.id} />
                        <ScopeFields depts={places.depts} titles={places.titles} deptIds={f.deptIds} jobTitles={f.jobTitles} />
                        <button className="btn-primary" type="submit">{t("Save")}</button>
                      </PopupForm>
                    </Modal>
                  )}
                  {!f.locked && (
                    <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="submit" form={`del_${f.id}`} aria-label={t("Delete")} title={t("Delete")}>
                      <TrashIcon />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
          {scopeTotals(t, factors, places).map((g) => (
            <tr key={g.label} className="font-semibold">
              <td className="ps-4">{g.label}</td>
              <td className="text-center"><WeightTotal names={g.list.map((f) => `w_${f.id}`)} value={g.list.reduce((s, f) => s + f.weight, 0)} /></td>
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      </GridExport>
    </section>
  );
}

export default async function FactorsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const user = await requireUser(canManage);
  const t = await getT();
  const mode = user.org.mode;
  const own = mode !== "STANDARD";
  const [factors, suggestions, depts, staff] = await Promise.all([
    db.indicator.findMany({ where: { organizationId: user.org.id }, orderBy: { position: "asc" } }),
    db.aiSuggestion.findMany({ where: { organizationId: user.org.id, status: "PENDING" }, orderBy: { createdAt: "asc" } }),
    db.department.findMany({ where: { organizationId: user.org.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.employee.findMany({ where: { organizationId: user.org.id, active: true, jobTitle: { not: null } }, select: { jobTitle: true, departmentId: true } }),
  ]);
  const titles = new Map<string, string>();
  for (const e of staff) {
    const title = e.jobTitle!.trim();
    if (title && !titles.has(title.toLowerCase())) titles.set(title.toLowerCase(), title);
  }
  const places: Places = { depts, titles: [...titles.values()].sort((a, b) => a.localeCompare(b, t.lang)), people: staff };
  const efficiency = factors.filter((f) => f.kind === "EFFICIENCY");
  const effectiveness = factors.filter((f) => f.kind === "EFFECTIVENESS");

  const header = (
    <div className="flex flex-wrap items-center gap-3">
      <div className="me-auto">
        <h1 className="flex items-center text-2xl font-semibold">{t("Factors")}<Help t={t} k={mode === "AI" ? "factorsAi" : own ? "factorsOwn" : "factorsStandard"} /></h1>
        <p className="text-sm text-slate-500">{modeName(t, user.org.mode)}</p>
      </div>
      {mode !== "AI" && (
        <Modal buttonLabel={t("Restore defaults")} buttonClassName="btn-secondary" title={t("Restore defaults")}>
          <form action={resetFactors} className="space-y-3">
            <p className="text-sm text-slate-600">{t("Replaces every factor and weight with the defaults, in open periods too. Closed periods keep theirs.")}</p>
            <button className="btn-danger" type="submit">{t("Restore defaults")}</button>
          </form>
        </Modal>
      )}
      {!own && (
        <button className="btn-primary" type="submit" form="weights">{t("Save")}</button>
      )}
    </div>
  );
  const split = (
    <section className="card space-y-2">
      <h2 className="flex items-center font-semibold">{t("Efficiency / effectiveness split")}<Help t={t} k="split" /></h2>
      <SplitField value={user.org.efficiencyShare} />
    </section>
  );

  return (
    <div className="space-y-5">
      {header}
      <Flash {...await searchParams} />
      {suggestions.length > 0 && <Suggestions t={t} list={suggestions} />}
      {own ? (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <OwnGroup t={t} title={t("Efficiency factors")} kind="EFFICIENCY" factors={efficiency} places={places} canAdd={mode === "OWN"} />
          <div className="space-y-5">
            <OwnGroup t={t} title={t("Effectiveness factors")} kind="EFFECTIVENESS" factors={effectiveness} places={places} canAdd={mode === "OWN"} />
            {split}
          </div>
        </div>
      ) : (
        <>
          {/* The weight boxes belong to this form from inside the tables, so the tables can hold popups with forms of their own. */}
          <form id="weights" action={saveWeights} className="hidden" />
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <StandardGroup t={t} title={efficiency.some((f) => !f.locked) ? t("Efficiency factors") : t("The 12 efficiency factors")} factors={efficiency} max={MAX_WEIGHT_STANDARD_EFFICIENCY} places={places} />
            <div className="space-y-5">
              <StandardGroup t={t} title={effectiveness.some((f) => !f.locked) ? t("Effectiveness factors") : t("The 4 effectiveness factors")} factors={effectiveness} max={MAX_WEIGHT_STANDARD_EFFECTIVENESS} places={places} />
              {split}
            </div>
          </div>
          {/* Deleting a factor the AI added: forms of their own, outside the weights form. */}
          {factors.filter((f) => !f.locked).map((f) => (
            <form key={f.id} id={`del_${f.id}`} action={deleteFactor} className="hidden">
              <input type="hidden" name="id" value={f.id} />
            </form>
          ))}
        </>
      )}
    </div>
  );
}
