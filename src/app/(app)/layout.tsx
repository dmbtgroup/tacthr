import Link from "next/link";
import { requireUser, canManage, canScore, myAccounts } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { AppShell, Icon, type ShellLink } from "@/components/AppShell";
import { LangSwitch } from "@/components/LangSwitch";
import { chooseAccount, logout } from "../login/actions";
import { leaveCompany } from "../platform/actions";
import { roleName } from "@/lib/roles";
import { Logo } from "@/components/Logo";
import { db } from "@/lib/db";
import { runRulesSometimes } from "@/lib/notify";
import { DEMO_SLUG } from "@/lib/demo";

/** Every company page: the menu shows what the user's role may open. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const t = await getT();
  // The Dock's order: Home, Staff, Evaluations, Reports, Factors, Users, Settings.
  const manage = canManage(user);
  const links: ShellLink[] = [{ href: "/home", label: t("Home"), icon: "home" }];
  if (manage) links.push({ href: "/staff", label: t("Staff"), icon: "staff", extra: true });
  else if (user.role === "MANAGER") links.push({ href: "/staff", label: t("My team"), icon: "staff" });
  if (canScore(user)) links.push({ href: "/evaluations", label: t("Evaluations"), icon: "evaluations" });
  if (user.role !== "EMPLOYEE") links.push({ href: "/reports", label: t("Reports"), icon: "reports" });
  if (manage)
    links.push(
      { href: "/factors", label: t("Factors"), icon: "factors", extra: true },
      { href: "/users", label: t("Users"), icon: "users", extra: true },
      { href: "/settings", label: t("Settings"), icon: "settings", extra: true },
    );
  if (user.employeeId) links.push({ href: "/me", label: t("My results"), icon: "me" });
  if (user.isPlatformAdmin) links.push({ href: "/platform", label: t("Platform"), icon: "platform", extra: true });

  await runRulesSometimes(user.org.id);
  const unread = await db.notification.count({ where: { userId: user.id, readAt: null } });
  // The other companies this sign-in opened, for the menu on the company's name.
  const others = (await myAccounts()).filter((a) => a.id !== user.id);

  return (
    <AppShell
      links={links}
      meId={user.employeeId}
      brand={
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/home" className="hidden sm:inline-flex"><Logo className="h-7 w-auto" textClassName="text-lg" /></Link>
          {others.length ? (
            <details className="relative min-w-0">
              <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold [&::-webkit-details-marker]:hidden">
                <span className="truncate">{user.org.name}</span>
                <span aria-hidden className="text-xs text-slate-500">▾</span>
              </summary>
              <div className="absolute start-0 z-30 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                <p className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-brand-700">
                  <span aria-hidden>✓</span>
                  {user.org.name}
                </p>
                {others.map((a) => (
                  <form key={a.id} action={chooseAccount}>
                    <input type="hidden" name="id" value={a.id} />
                    <button type="submit" className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-start text-sm hover:bg-slate-100">
                      <span className="ps-5">{a.platform ? t("Platform") : a.company}</span>
                      <span className="text-xs text-slate-500">{a.platform ? t("Platform admin") : roleName(t, a.role)}</span>
                    </button>
                  </form>
                ))}
              </div>
            </details>
          ) : (
            <Link href="/home" className="truncate font-semibold">{user.org.name}</Link>
          )}
        </div>
      }
      account={
        <>
          <Link
            href="/notifications"
            className="relative rounded-full p-1.5 text-slate-600 hover:bg-slate-100 hover:text-ink"
            aria-label={unread ? t("Notifications ({n} unread)", { n: unread }) : t("Notifications")}
            title={t("Notifications")}
          >
            <Icon name="bell" className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute -end-0.5 -top-0.5 min-w-[1.1rem] rounded-full bg-red-600 px-1 text-center text-[10px] font-semibold leading-[1.1rem] text-white">
                {new Intl.NumberFormat(t.locale).format(Math.min(unread, 99))}
              </span>
            )}
          </Link>
          <Link href="/account" className="hidden hover:text-brand-700 sm:inline">{user.name}</Link>
          <LangSwitch />
          <form action={logout}>
            <button className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100 hover:text-ink" type="submit" aria-label={t("Sign out")} title={t("Sign out")}>
              <Icon name="signout" className="h-5 w-5 rtl:-scale-x-100" />
            </button>
          </form>
        </>
      }
    >
      {user.viewing && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg bg-slate-800 px-4 py-2 text-sm text-white print:hidden">
          <span className="me-auto">{t("Platform admin: you are viewing {company}.", { company: user.org.name })}</span>
          <form action={leaveCompany}>
            <button type="submit" className="font-medium hover:underline">
              <span aria-hidden className="inline-block rtl:rotate-180">←</span> {t("Back to platform")}
            </button>
          </form>
        </div>
      )}
      {!user.viewing && user.org.slug === DEMO_SLUG && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-brand-200 print:hidden bg-brand-50 px-4 py-2 text-sm text-brand-800">
          <span className="me-auto">{t("Demo company with made-up data. You are signed in as {name}.", { name: user.name })}</span>
          <Link className="font-medium hover:underline" href="/try">{t("Choose another role")}</Link>
        </div>
      )}
      {children}
    </AppShell>
  );
}
