import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { makeT } from "@/lib/i18n";
import { alternatesFor, SITE_URL, twinOf, type SiteLang } from "@/lib/site";
import { signIn } from "@/app/login/actions";
import { PublicFooter, PublicHeader } from "../PublicFrame";
import { PasswordField } from "../PasswordField";

export function signInMetadata(lang: SiteLang): Metadata {
  const t = makeT(lang);
  return { metadataBase: new URL(SITE_URL), title: t("Sign in"), alternates: alternatesFor(twinOf("/signin", lang)) };
}

/** The public frame around the sign-in cards: header, a centred card, footer. */
export function SignInFrame({ lang, path, active, children }: { lang: SiteLang; path: string; active?: "signin"; children: ReactNode }) {
  return (
    <div className="lp" lang={lang} dir={lang === "fa" ? "rtl" : "ltr"}>
      <PublicHeader lang={lang} path={path} active={active} />
      <main className="lp-wrap lp-signin">{children}</main>
      <PublicFooter lang={lang} />
    </div>
  );
}

/**
 * One sign-in page for everyone: email and password. The account decides where it opens (its company,
 * a choice of companies, or the platform); nobody chooses a company first.
 */
export function SignIn({ lang, error }: { lang: SiteLang; error?: string }) {
  const t = makeT(lang);
  const path = twinOf("/signin", lang);
  const message =
    error === "locked"
      ? t("Too many wrong passwords. Try again in 15 minutes.")
      : error === "suspended"
        ? t("This company's account is suspended.")
        : error
          ? t("Invalid email or password.")
          : null;
  return (
    <SignInFrame lang={lang} path={path} active="signin">
      <form action={signIn} className="lp-card">
        <input type="hidden" name="back" value={path} />
        <div>
          <h1 className="lp-card-title">{t("Sign in")}</h1>
          <p className="lp-muted lp-card-sub">{t("One account for your company.")}</p>
        </div>
        {message && <p className="lp-error" role="alert">{message}</p>}
        <div className="lp-field">
          <label htmlFor="email">{t("Email")}</label>
          <input id="email" name="email" type="email" autoComplete="username" dir="ltr" required />
        </div>
        <div className="lp-field">
          <label htmlFor="password">{t("Password")}</label>
          <PasswordField id="password" name="password" autoComplete="current-password" required showLabel={t("Show password")} hideLabel={t("Hide password")} />
        </div>
        <div className="lp-row">
          <label className="lp-check">
            <input type="checkbox" name="keep" />
            {t("Keep me signed in")}
          </label>
          <details className="lp-forgot">
            <summary>{t("Forgot password?")}</summary>
            <p>{t("Ask your company's HR to set a new password for you.")}</p>
          </details>
        </div>
        <button className="lp-btn lp-btn-fill" type="submit">{t("Sign in")}</button>
        <p className="lp-muted lp-card-foot">
          {t("New company?")} <Link href={twinOf("/pricing", lang)}>{t("See pricing")}</Link>
          {" · "}
          {t("Just looking?")} <Link href={`${twinOf("/", lang)}#demo`}>{t("Try the demo")}</Link>
        </p>
      </form>
    </SignInFrame>
  );
}
