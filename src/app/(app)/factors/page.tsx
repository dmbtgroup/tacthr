import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";
import { MAX_WEIGHT_OWN, MAX_WEIGHT_STANDARD_EFFECTIVENESS, MAX_WEIGHT_STANDARD_EFFICIENCY } from "@/lib/calc";
import { factorText } from "@/lib/defaults";
import { modeName, num } from "@/lib/format";
import { Flash } from "@/components/Flash";
import { Modal } from "@/components/Modal";
import { EditIcon } from "@/components/EditIcon";
import { TrashIcon } from "@/components/TrashIcon";
import { SplitField } from "@/components/SplitField";
import { deleteFactor, resetFactors, saveFactor, saveWeights } from "./actions";
import { Help } from "@/components/Help";

type Kind = "EFFICIENCY" | "EFFECTIVENESS";
type F = { id: string; name: string; description: string | null; weight: number; locked: boolean };

function FactorForm({ t, f, kind }: { t: T; f?: F; kind: Kind }) {
  return (
    <form action={saveFactor} className="space-y-3 text-start">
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
      <button className="btn-primary" type="submit">{t("Save")}</button>
    </form>
  );
}

/** Mode A: the organization's own factors, each edited in a popup. */
function OwnGroup({ t, title, kind, factors }: { t: T; title: string; kind: Kind; factors: F[] }) {
  const sum = factors.reduce((s, f) => s + f.weight, 0);
  return (
    <section className="card space-y-2 p-0">
      <div className="flex items-center gap-3 px-4 pt-4">
        <h2 className="me-auto flex items-center text-lg font-semibold">{title}<Help t={t} k={kind === "EFFICIENCY" ? "efficiencyFactors" : "effectivenessFactors"} /></h2>
        <Modal buttonLabel={`+ ${t("Add")}`} buttonClassName="btn-secondary" title={t("New factor")}>
          <FactorForm t={t} kind={kind} />
        </Modal>
      </div>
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
                <p className="font-medium">{f.name}</p>
                {f.description && <p className="text-xs text-slate-500">{f.description}</p>}
              </td>
              <td data-label={t("Weight")} className="text-center">{num(t, f.weight)}</td>
              <td className="whitespace-nowrap text-end">
                <Modal
                  buttonLabel={<EditIcon />}
                  buttonAriaLabel={t("Edit")}
                  buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  title={f.name}
                >
                  <FactorForm t={t} f={f} kind={kind} />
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
          <tr className="font-semibold">
            <td className="ps-4">{t("Total")}</td>
            <td className="text-center">{num(t, sum)}</td>
            <td />
          </tr>
        </tbody>
      </table>
    </section>
  );
}

/** Mode B: locked titles, a weight box each. */
function StandardGroup({ t, title, factors, max }: { t: T; title: string; factors: F[]; max: number }) {
  const sum = factors.reduce((s, f) => s + f.weight, 0);
  return (
    <section className="card space-y-2 p-0">
      <h2 className="px-4 pt-4 text-lg font-semibold">{title}</h2>
      <table className="table">
        <thead>
          <tr>
            <th className="ps-4">{t("Factor")}</th>
            <th className="w-24 text-center">{t("Weight (0–{max})", { max })}</th>
          </tr>
        </thead>
        <tbody>
          {factors.map((f) => {
            const text = factorText(t.lang, f);
            return (
              <tr key={f.id}>
                <td className="ps-4">
                  <p className="font-medium">
                    <svg className="me-1.5 inline h-3.5 w-3.5 align-[-2px] text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" role="img" aria-label={t("Locked")}>
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                    {text.name}
                  </p>
                  {text.description && <p className="text-xs text-slate-500">{text.description}</p>}
                </td>
                <td className="text-center">
                  <input
                    className="input w-20 text-center"
                    name={`w_${f.id}`}
                    type="number"
                    min={0}
                    max={max}
                    step={1}
                    defaultValue={f.weight}
                    aria-label={text.name}
                    required
                  />
                </td>
              </tr>
            );
          })}
          <tr className="font-semibold">
            <td className="ps-4">{t("Total")}</td>
            <td className="text-center">{num(t, sum)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

export default async function FactorsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const user = await requireUser(canManage);
  const t = await getT();
  const own = user.org.mode === "OWN";
  const factors = await db.indicator.findMany({ where: { organizationId: user.org.id }, orderBy: { position: "asc" } });
  const efficiency = factors.filter((f) => f.kind === "EFFICIENCY");
  const effectiveness = factors.filter((f) => f.kind === "EFFECTIVENESS");

  const header = (
    <div className="flex flex-wrap items-center gap-3">
      <div className="me-auto">
        <h1 className="flex items-center text-2xl font-semibold">{t("Factors")}<Help t={t} k={own ? "factorsOwn" : "factorsStandard"} /></h1>
        <p className="text-sm text-slate-500">{modeName(t, user.org.mode)}</p>
      </div>
      <Modal buttonLabel={t("Restore defaults")} buttonClassName="btn-secondary" title={t("Restore defaults")}>
        <form action={resetFactors} className="space-y-3">
          <p className="text-sm text-slate-600">{t("Replaces every factor and weight with the defaults, in open periods too. Closed periods keep theirs.")}</p>
          <button className="btn-danger" type="submit">{t("Restore defaults")}</button>
        </form>
      </Modal>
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
      {own ? (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <OwnGroup t={t} title={t("Efficiency factors")} kind="EFFICIENCY" factors={efficiency} />
          <div className="space-y-5">
            <OwnGroup t={t} title={t("Effectiveness factors")} kind="EFFECTIVENESS" factors={effectiveness} />
            {split}
          </div>
        </div>
      ) : (
        <form id="weights" action={saveWeights} className="grid items-start gap-5 lg:grid-cols-2">
          <StandardGroup t={t} title={t("The 12 efficiency factors")} factors={efficiency} max={MAX_WEIGHT_STANDARD_EFFICIENCY} />
          <div className="space-y-5">
            <StandardGroup t={t} title={t("The 4 effectiveness factors")} factors={effectiveness} max={MAX_WEIGHT_STANDARD_EFFECTIVENESS} />
            {split}
          </div>
        </form>
      )}
    </div>
  );
}
