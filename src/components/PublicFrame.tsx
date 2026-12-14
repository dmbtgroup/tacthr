import Link from "next/link";
import { dirOf, LANG_NAMES, makeT } from "@/lib/i18n";
import { SITE_LANGS, twinOf, type SiteLang } from "@/lib/site";
import { APP_FULL_NAME, appName, INFO_EMAIL, MAKER_CONTACT, makerPhone, SUPPORT_EMAIL } from "@/lib/brand";
import "./landing/landing.css";

/**
 * The top bar of the public pages: the logo on one side; Pricing, Sign in and the EN | FR | ع switch on the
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
          {SITE_LANGS.map((l) => (
            <a key={l} href={`/lang?to=${l}&from=${encodeURIComponent(path)}`} aria-current={lang === l} hrefLang={l} lang={l} title={LANG_NAMES[l]}>
              {l === "ar" ? "ع" : l.toUpperCase()}
            </a>
          ))}
        </span>
      </div>
    </header>
  );
}

/** The figures and the name, in the logo blue (lighter in dark mode). */
export function LpBrand({ lang }: { lang: SiteLang }) {
  return (
    <span className="lp-brand" dir={dirOf(lang)}>
      <img src="/tacthr-mark.png" alt="" />
      <span className={lang === "ar" ? "lp-name lp-name-ar" : "lp-name"}>{appName(lang)}</span>
    </span>
  );
}

export function PublicFooter({ lang }: { lang: SiteLang }) {
  const t = makeT(lang);
  return (
    <footer className="lp-footer">
      <div className="lp-wrap">
        <span>© {new Date().getFullYear()} {appName(lang)}{lang !== "ar" && ` · ${APP_FULL_NAME}`}</span>
        <span><Link href={twinOf("/pricing", lang)}>{t("Pricing")}</Link></span>
        <span><a href={`mailto:${INFO_EMAIL}`} dir="ltr">{INFO_EMAIL}</a></span>
        <span><a href={`mailto:${SUPPORT_EMAIL}`} dir="ltr">{SUPPORT_EMAIL}</a></span>
        <div className="lp-made">
          <a href="https://dmbtgroup.com" target="_blank" rel="noopener"><img src="/dmbt-logo.webp" width={240} height={83} alt="DMBT" /></a>
          <span className="lp-made-text">
            <span>{t("Created by DMBT")}</span>
            <span>
              {t("Phone")}: <a href={`tel:${MAKER_CONTACT.phone.tel}`} dir="ltr">{makerPhone()}</a>
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}
