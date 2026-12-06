import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n/server";
import { startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { demoCompany, demoUser, type DemoRole } from "@/lib/demo";
import { LangSwitch } from "@/components/LangSwitch";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/AppShell";

const ROLES: DemoRole[] = ["HR", "CEO", "MANAGER", "EMPLOYEE"];

/** Signs the visitor in to the demo company as the chosen role, with no password. */
async function enter(form: FormData) {
  "use server";
  const role = String(form.get("role")) as DemoRole;
  if (!ROLES.includes(role)) redirect("/try");
  const user = await demoUser(role);
  if (!user) redirect("/try");
  await startSession({ userId: user!.id, accounts: [user!.id], keep: false });
  redirect("/home");
}

/** The demo: one card per role; one click opens the sample company as that person. */
export default async function TryPage() {
  const t = await getT();
  const org = await demoCompany();
  const people = await Promise.all(
    ROLES.map((role) =>
      db.user.findFirst({
        where: { organizationId: org.id, role, active: true },
        include: { employee: { select: { jobTitle: true, code: true } } },
        orderBy: { employee: { code: "asc" } },
      }),
    ),
  );
  const cards: { role: DemoRole; title: string; text: string; icon: "staff" | "platform" | "evaluations" | "home" }[] = [
    { role: "HR", title: t("HR"), text: t("Manage staff, scorers, factors and evaluation periods, and follow everyone's results."), icon: "staff" },
    { role: "CEO", title: t("CEO / board"), text: t("See the whole company's results and reports, and everything HR sees."), icon: "platform" },
    { role: "MANAGER", title: t("Supervisor"), text: t("Score your team on the factors and follow their results."), icon: "evaluations" },
    { role: "EMPLOYEE", title: t("Employee"), text: t("See your own results for every period."), icon: "home" },
  ];
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center gap-4 px-4 py-4">
        <Link href="/"><Logo className="h-10 w-auto sm:h-11" textClassName="text-3xl" /></Link>
        <span className="ms-auto" />
        <LangSwitch />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10">
        <div className="max-w-2xl space-y-2">
          <h1 className="text-3xl font-bold text-ink">{t("Try RASAD")}</h1>
          <p className="text-lg text-slate-600">{t("Choose who you want to be in a sample company with made-up staff and results.")}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c, i) => {
            const u = people[i];
            return (
              <form key={c.role} action={enter}>
                <input type="hidden" name="role" value={c.role} />
                <button
                  type="submit"
                  disabled={!u}
                  className="card flex h-full w-full flex-col items-start gap-3 text-start transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50"
                >
                  <span className="rounded-xl bg-brand-50 p-3 text-brand-700"><Icon name={c.icon} className="h-6 w-6" /></span>
                  <span className="text-lg font-semibold">{c.title}</span>
                  {u && (
                    <span className="text-sm text-slate-500">
                      {u.name}
                      {u.employee?.jobTitle && ` · ${u.employee.jobTitle}`}
                    </span>
                  )}
                  <span className="flex-1 text-sm text-slate-600">{c.text}</span>
                  <span className="btn-primary mt-1">{t("Enter as {role}", { role: c.title })}</span>
                </button>
              </form>
            );
          })}
        </div>
      </main>
    </div>
  );
}
