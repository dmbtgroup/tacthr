import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/message";
import { validShare } from "@/lib/calc";
import { frequencyName, modeName, parseNum } from "@/lib/format";
import { Flash } from "@/components/Flash";
import { SplitField } from "@/components/SplitField";
import { Help } from "@/components/Help";

async function saveSettings(form: FormData) {
  "use server";
  const user = await requireUser(canManage);
  const share = parseNum(form.get("efficiencyShare"));
  if (share == null || !validShare(share))
    redirect(`/settings?error=${encodeURIComponent(msg("The efficiency share is a whole number from 0 to 100."))}`);
  const languages = ["fa", "en"].filter((l) => form.get(`lang_${l}`));
  await db.organization.update({
    where: { id: user.org.id },
    data: { efficiencyShare: share!, languages: languages.length ? languages : ["fa"] },
  });
  revalidatePath("/", "layout");
  redirect(`/settings?notice=${encodeURIComponent(msg("Settings saved."))}`);
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const user = await requireUser(canManage);
  const t = await getT();
  const org = user.org;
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
        <h2 className="flex items-center font-semibold">{t("Company")}<Help t={t} k="company" /></h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">{t("Company name")}</label>
            <p className="input bg-slate-50">{org.name}</p>
          </div>
          <div>
            <label className="label">{t("Sign-in address")}</label>
            <p className="input bg-slate-50 text-start" dir="ltr">tacthr.dmbtgroup.com/{org.slug}</p>
          </div>
          <div>
            <label className="label">{t("Evaluation mode")}</label>
            <p className="input bg-slate-50">{modeName(t, org.mode)}</p>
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
