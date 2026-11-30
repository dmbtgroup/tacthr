import Link from "next/link";
import { makeT } from "@/lib/i18n";
import { twinOf, type SiteLang } from "@/lib/site";
import { jalaliYear } from "@/lib/dates";
import "./landing/landing.css";

/**
 * The top bar of the public pages: the logo on one side; Pricing, Sign in and the EN | فا switch on the
 * other. Each link stays in the page's language; the switch opens the same page in the other language.
 */
export function PublicHeader({ lang, path, active }: { lang: SiteLang; path: string; active?: "pricing" | "signin" }) {
  const t = makeT(lang);
  return (
    <header className="lp-header">
      <div className="lp-wrap">
        <Link href={twinOf("/", lang)} className="lp-logo" aria-label="tactHR">
          <LpBrand />
        </Link>
        <nav className="lp-nav">
          <Link href={twinOf("/pricing", lang)} aria-current={active === "pricing" ? "page" : undefined}>{t("Pricing")}</Link>
          <Link href={twinOf("/signin", lang)} aria-current={active === "signin" ? "page" : undefined}>{t("Sign in")}</Link>
        </nav>
        <span className="lp-pill" role="group" aria-label={t("Language")}>
          <a href={`/lang?to=en&from=${encodeURIComponent(path)}`} aria-current={lang === "en"} hrefLang="en" lang="en">EN</a>
          <a href={`/lang?to=fa&from=${encodeURIComponent(path)}`} aria-current={lang === "fa"} hrefLang="fa" lang="fa">فا</a>
        </span>
      </div>
    </header>
  );
}

/** The figures and the wordmark; "tact" takes the text colour, so it reads in light and dark mode. */
export function LpBrand() {
  return (
    <span className="lp-brand" dir="ltr">
      <img src="/tacthr-mark.png" alt="" />
      <span>tact</span>
      <span className="lp-hr">HR</span>
    </span>
  );
}

export function PublicFooter({ lang }: { lang: SiteLang }) {
  const t = makeT(lang);
  return (
    <footer className="lp-footer">
      <div className="lp-wrap">
        <span>© {lang === "fa" ? new Intl.NumberFormat("fa-IR", { useGrouping: false }).format(jalaliYear(new Date())) : new Date().getFullYear()} tactHR</span>
        <span><Link href={twinOf("/pricing", lang)}>{t("Pricing")}</Link></span>
        <span><a href="mailto:support@dmbtgroup.com" dir="ltr">support@dmbtgroup.com</a></span>
      </div>
    </footer>
  );
}
