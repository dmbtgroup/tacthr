import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { parseMsg } from "@/lib/i18n/message";
import { logout, setOwnPassword } from "../login/actions";
import { SignInFrame } from "@/components/landing/SignIn";

export const metadata: Metadata = { title: "RASAD" };

/** The first sign-in with a password set by HR or the platform: the person chooses their own. */
export default async function PasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const session = await getSession();
  const u = session?.userId ? await db.user.findUnique({ where: { id: session.userId }, select: { mustChangePassword: true, active: true } }) : null;
  if (!u?.active) redirect("/signin");
  if (!u.mustChangePassword) redirect("/home");
  const error = (await searchParams).error;
  const e = error ? parseMsg(error) : null;
  return (
    <SignInFrame lang={t.lang} path="/password">
      <form action={setOwnPassword} className="lp-card">
        <div>
          <h1 className="lp-card-title">{t("Choose a new password")}</h1>
          <p className="lp-muted lp-card-sub">{t("Your password was given to you. Choose your own to continue.")}</p>
        </div>
        {e && <p className="lp-error" role="alert">{t(e.key, e.vars)}</p>}
        <div className="lp-field">
          <label htmlFor="current">{t("Current password")}</label>
          <input id="current" name="current" type="password" autoComplete="current-password" dir="ltr" required />
        </div>
        <div className="lp-field">
          <label htmlFor="next">{t("New password (10 characters or more)")}</label>
          <input id="next" name="next" type="password" minLength={10} autoComplete="new-password" dir="ltr" required />
        </div>
        <div className="lp-field">
          <label htmlFor="confirm">{t("Confirm new password")}</label>
          <input id="confirm" name="confirm" type="password" minLength={10} autoComplete="new-password" dir="ltr" required />
        </div>
        <button className="lp-btn lp-btn-fill" type="submit">{t("Save")}</button>
      </form>
      <form action={logout} className="lp-card-foot">
        <button type="submit" className="lp-link">{t("Sign out")}</button>
      </form>
    </SignInFrame>
  );
}
