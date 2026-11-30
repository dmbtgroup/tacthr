import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";

/** The top bar of the public pages (start page, pricing): the logo, Pricing, the demo, language, the app. */
export async function PublicHeader({ active }: { active?: "pricing" }) {
  const t = await getT();
  const user = await getCurrentUser();
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" aria-label="tactHR">
          <Logo className="h-9 w-auto sm:h-10" />
        </Link>
        <nav className="ms-auto flex items-center gap-4 text-sm font-medium">
          <Link href="/pricing" className={active === "pricing" ? "text-brand-700" : "text-slate-600 hover:text-brand-700"} aria-current={active === "pricing" ? "page" : undefined}>
            {t("Pricing")}
          </Link>
          <Link href="/try" className="hidden text-slate-600 hover:text-brand-700 sm:inline">{t("Try the demo")}</Link>
        </nav>
        <LangSwitch />
        {user && (
          <Link className="btn-primary" href={user.isPlatformAdmin ? "/platform" : "/home"}>{t("Open the app")}</Link>
        )}
      </div>
    </header>
  );
}

export async function PublicFooter() {
  const t = await getT();
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 py-6 text-sm text-slate-500">
      <Link href="/pricing" className="hover:text-brand-700">{t("Pricing")}</Link>
      <span className="mx-2">·</span>
      <Link href="/login" className="hover:text-brand-700">{t("Platform login")}</Link>
      <span className="mx-2">·</span>
      <a href="mailto:support@dmbtgroup.com" dir="ltr">support@dmbtgroup.com</a>
    </footer>
  );
}
