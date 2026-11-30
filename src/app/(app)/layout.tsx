import Link from "next/link";
import { requireUser, canManage, canScore } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { AppShell, Icon, type ShellLink } from "@/components/AppShell";
import { LangSwitch } from "@/components/LangSwitch";
import { logout } from "../login/actions";
import { LogoOnDark } from "@/components/Logo";
import { DEMO_SLUG } from "@/lib/demo";

/** Every company page: the menu shows what the user's role may open. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const t = await getT();
  const links: ShellLink[] = [{ href: "/home", label: t("Home"), icon: "home" }];
  if (canScore(user)) links.push({ href: "/evaluations", label: t("Evaluations"), icon: "evaluations" });
  if (user.role !== "EMPLOYEE") links.push({ href: "/reports", label: t("Reports"), icon: "reports" });
  if (canManage(user)) {
    links.push(
      { href: "/staff", label: t("Staff"), icon: "staff" },
      { href: "/factors", label: t("Factors"), icon: "factors" },
      { href: "/users", label: t("Users"), icon: "users" },
      { href: "/settings", label: t("Settings"), icon: "settings" },
    );
  } else if (user.role === "MANAGER") links.push({ href: "/staff", label: t("My team"), icon: "staff" });
  if (user.employeeId) links.push({ href: "/me", label: t("My results"), icon: "home" });
  if (user.isPlatformAdmin) links.push({ href: "/platform", label: t("Platform"), icon: "platform" });

  return (
    <AppShell
      links={links}
      brand={
        <Link href="/home" className="block">
          <span className="mb-2 block"><LogoOnDark /></span>
          <span className="block truncate font-semibold">{user.org.name}</span>
        </Link>
      }
      account={
        <>
          <Link href="/account" className="hidden hover:text-brand-700 sm:inline">{user.name}</Link>
          <LangSwitch />
        </>
      }
      signOut={
        <form action={logout}>
          <button className="flex items-center gap-2 text-sm text-slate-300 hover:text-white" type="submit">
            <Icon name="home" className="h-4 w-4 rtl:-scale-x-100" />
            {t("Sign out")}
          </button>
        </form>
      }
    >
      {user.org.slug === DEMO_SLUG && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-2 text-sm text-brand-800">
          <span className="me-auto">{t("Demo company with made-up data. You are signed in as {name}.", { name: user.name })}</span>
          <Link className="font-medium hover:underline" href="/try">{t("Choose another role")}</Link>
        </div>
      )}
      {children}
    </AppShell>
  );
}
