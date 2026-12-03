import Link from "next/link";
import { makeT } from "@/lib/i18n";
import { twinOf, type SiteLang } from "@/lib/site";
import { jalaliYear } from "@/lib/dates";
import { APP_FULL_NAME, appName, INFO_EMAIL, MAKER_CONTACT, makerAddress, makerPhone, SUPPORT_EMAIL } from "@/lib/brand";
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
        <Link href={twinOf("/", lang)} className="lp-logo" aria-label={appName(lang)}>
          <LpBrand lang={lang} />
        </Link>
        <nav className="lp-nav">
          <Link className="lp-nav-wide" href={`${twinOf("/", lang)}#how`}>{t("How it works")}</Link>
          <Link className="lp-nav-wide" href={`${twinOf("/", lang)}#faq`}>{t("FAQ")}</Link>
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

/** The figures and the name, in the logo blue (lighter in dark mode). */
export function LpBrand({ lang }: { lang: SiteLang }) {
  return (
    <span className="lp-brand" dir={lang === "fa" ? "rtl" : "ltr"}>
      <img src="/tacthr-mark.png" alt="" />
      <span className={lang === "fa" ? "lp-name lp-name-fa" : "lp-name"}>{appName(lang)}</span>
    </span>
  );
}

export function PublicFooter({ lang }: { lang: SiteLang }) {
  const t = makeT(lang);
  return (
    <footer className="lp-footer">
      <div className="lp-wrap">
        <span>© {lang === "fa" ? new Intl.NumberFormat("fa-IR", { useGrouping: false }).format(jalaliYear(new Date())) : new Date().getFullYear()} {appName(lang)}{lang === "en" && ` · ${APP_FULL_NAME}`}</span>
        <span><Link href={twinOf("/pricing", lang)}>{t("Pricing")}</Link></span>
        <span><a href={`mailto:${INFO_EMAIL}`} dir="ltr">{INFO_EMAIL}</a></span>
        <span><a href={`mailto:${SUPPORT_EMAIL}`} dir="ltr">{SUPPORT_EMAIL}</a></span>
        <div className="lp-made">
          <img src="/home-logo.webp" width={120} height={59} alt={t("House Of Management Engineering")} />
          <span className="lp-made-text">
            <span>{t("Created by House Of Management Engineering")}</span>
            <span>
              {makerAddress(lang)} · {t("Phone")}: <a href={`tel:${MAKER_CONTACT.phone.tel}`} dir="ltr">{makerPhone(lang)}</a>
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}
