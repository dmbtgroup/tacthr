import Link from "next/link";
import { requireUser, canManage, canScore } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { AppShell, Icon, type ShellLink } from "@/components/AppShell";
import { LangSwitch } from "@/components/LangSwitch";
import { logout } from "../login/actions";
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

  return (
    <AppShell
      links={links}
      brand={
        <Link href="/home" className="flex items-center gap-2">
          <span className="hidden sm:inline-flex"><Logo className="h-7 w-auto" textClassName="text-lg" /></span>
          <span className="truncate font-semibold">{user.org.name}</span>
        </Link>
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
      {user.org.slug === DEMO_SLUG && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-brand-200 print:hidden bg-brand-50 px-4 py-2 text-sm text-brand-800">
          <span className="me-auto">{t("Demo company with made-up data. You are signed in as {name}.", { name: user.name })}</span>
          <Link className="font-medium hover:underline" href="/try">{t("Choose another role")}</Link>
        </div>
      )}
      {children}
    </AppShell>
  );
}
