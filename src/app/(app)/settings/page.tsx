import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/message";
import { validShare } from "@/lib/calc";
import { frequencyName, modeNames, parseNum, readMode } from "@/lib/format";
import { Flash } from "@/components/Flash";
import { SplitField } from "@/components/SplitField";
import { Help } from "@/components/Help";
import { TrashIcon } from "@/components/TrashIcon";
import { hrUsers } from "@/lib/signer";
import { seedFactors } from "@/lib/orgs";
import { ModeField } from "@/components/ModeField";
import { removeAiScores } from "@/lib/ai";
import type { EvalMode } from "@prisma/client";

/** Logos up to this size, in these types, become part of the company record. */
const LOGO_MAX = 300 * 1024;
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

async function saveSettings(form: FormData) {
  "use server";
  const user = await requireUser(canManage);
  const share = parseNum(form.get("efficiencyShare"));
  if (share == null || !validShare(share))
    redirect(`/settings?error=${encodeURIComponent(msg("The efficiency share is a whole number from 0 to 100."))}`);
  const languages = ["fa", "en"].filter((l) => form.get(`lang_${l}`));
  const signer = String(form.get("reportHrId") ?? "");
  const hr = await hrUsers(user.org.id);
  const file = form.get("logo");
  let logo: string | undefined;
  if (file instanceof File && file.size > 0) {
    if (!LOGO_TYPES.includes(file.type)) redirect(`/settings?error=${encodeURIComponent(msg("The logo must be a PNG, JPEG or WebP picture."))}`);
    if (file.size > LOGO_MAX) redirect(`/settings?error=${encodeURIComponent(msg("The logo must be 300 KB or smaller."))}`);
    logo = `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
  }
  const mode: EvalMode = readMode(form.get("mode"));
  // The AI can only build the factors once the company has one.
  if (mode === "AI" && user.org.mode !== "AI" && !(await db.aiScorer.findUnique({ where: { organizationId: user.org.id } })))
    redirect(`/settings?error=${encodeURIComponent(msg("Connect the company's AI before choosing this mode."))}`);
  await db.$transaction(async (tx) => {
    await tx.organization.update({
      where: { id: user.org.id },
      data: {
        efficiencyShare: share!,
        languages: languages.length ? languages : ["fa"],
        reportHrId: hr.some((u) => u.id === signer) ? signer : null,
        mode,
        ...(logo ? { logo } : {}),
      },
    });
    // A new mode brings its own default factors, in open periods too.
    if (user.org.mode !== mode) await seedFactors(tx, user.org.id, mode);
    // Whom the company's AI scores: switched off, its scores go.
    if (form.get("aiField")) {
      await tx.organization.update({ where: { id: user.org.id }, data: { aiScoring: !!form.get("aiScoring") } });
      const depts = await tx.department.findMany({ where: { organizationId: user.org.id }, select: { id: true } });
      for (const d of depts) await tx.department.update({ where: { id: d.id }, data: { aiOff: !form.get(`aiDept_${d.id}`) } });
      await removeAiScores(tx, user.org.id);
    }
  }, { timeout: 60_000 });
  revalidatePath("/", "layout");
  redirect(`/settings?notice=${encodeURIComponent(msg("Settings saved."))}`);
}

async function removeLogo() {
  "use server";
  const user = await requireUser(canManage);
  await db.organization.update({ where: { id: user.org.id }, data: { logo: null } });
  revalidatePath("/settings");
  redirect(`/settings?notice=${encodeURIComponent(msg("Logo removed."))}`);
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const user = await requireUser(canManage);
  const t = await getT();
  const org = user.org;
  const [extra, hr, ai, depts] = await Promise.all([
    db.organization.findUnique({ where: { id: org.id }, select: { logo: true, reportHrId: true, aiScoring: true } }),
    hrUsers(org.id),
    db.aiScorer.findUnique({ where: { organizationId: org.id }, select: { name: true } }),
    db.department.findMany({ where: { organizationId: org.id }, orderBy: { name: "asc" }, select: { id: true, name: true, aiOff: true } }),
  ]);
  return (
    <form action={saveSettings} className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center me-auto text-2xl font-semibold">{t("Settings")}<Help t={t} k="settings" /></h1>
        <button className="btn-primary" type="submit">{t("Save")}</button>
      </div>
      <Flash {...await searchParams} />
      <section className="card space-y-3">
        <h2 className="flex items-center font-semibold">{t("Efficiency / effectiveness split")}<Help t={t} k="split" /></h2>
        <SplitField name="efficiencyShare" value={org.efficiencyShare} />
      </section>
      <section className="card space-y-3">
        <h2 className="flex items-center font-semibold">{t("Reports")}<Help t={t} k="reportSettings" /></h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="logo">{t("Company logo")}</label>
            <div className="flex items-center gap-3">
              {extra?.logo ? (
                <>
                  <img src={extra.logo} alt={t("Company logo")} className="h-12 max-w-[9rem] rounded border border-slate-200 bg-white object-contain p-1" />
                  <button
                    type="submit"
                    formAction={removeLogo}
                    formNoValidate
                    className="rounded p-1.5 text-red-600 hover:bg-red-50"
                    aria-label={t("Remove the logo")}
                    title={t("Remove the logo")}
                  >
                    <TrashIcon />
                  </button>
                </>
              ) : null}
              <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="min-w-0 flex-1 text-sm" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="reportHrId">{t("HR manager who signs reports")}</label>
            <select id="reportHrId" name="reportHrId" className="input" defaultValue={hr.some((u) => u.id === extra?.reportHrId) ? extra!.reportHrId! : (hr[0]?.id ?? "")}>
              {hr.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>
      </section>
      {ai && (
        <section className="card space-y-3">
          <input type="hidden" name="aiField" value="1" />
          <h2 className="flex items-center font-semibold">{t("AI scorer")}<Help t={t} k="aiSwitches" /></h2>
          <label className="flex items-center gap-1.5 text-sm font-medium">
            <input type="checkbox" name="aiScoring" defaultChecked={extra?.aiScoring ?? true} /> {t("{name} scores the company's staff", { name: ai.name })}
          </label>
          {depts.length > 0 && (
            <div>
              <span className="label">{t("Departments scored by the AI")}</span>
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                {depts.map((d) => (
                  <label key={d.id} className="flex items-center gap-1.5">
                    <input type="checkbox" name={`aiDept_${d.id}`} defaultChecked={!d.aiOff} /> {d.name}
                  </label>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
      <section className="card space-y-3">
        <h2 className="flex items-center font-semibold">{t("Company")}<Help t={t} k="company" /></h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">{t("Company name")}</label>
            <p className="input bg-slate-50">{org.name}</p>
          </div>
          <div>
            <label className="label">{t("Evaluation mode")}</label>
            <ModeField value={org.mode} names={modeNames(t)} aiReady={!!ai} />
          </div>
          <div>
            <label className="label">{t("Evaluation frequency")}</label>
            <p className="input bg-slate-50">{frequencyName(t, org.frequency)}</p>
          </div>
        </div>
        <div>
          <label className="label">{t("Languages")}</label>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" name="lang_fa" defaultChecked={org.languages.includes("fa")} /> فارسی
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" name="lang_en" defaultChecked={org.languages.includes("en")} /> English
            </label>
          </div>
        </div>
      </section>
    </form>
  );
}
