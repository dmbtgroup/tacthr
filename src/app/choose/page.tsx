import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, myAccounts } from "@/lib/auth";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { roleName } from "@/lib/roles";
import { chooseAccount, logout } from "../login/actions";
import { SignInFrame } from "@/components/landing/SignIn";

export const metadata: Metadata = { title: "RASAD" };

/** After sign-in, for someone with an account in several companies: which one to open. */
export default async function ChoosePage() {
  const t = await getT();
  const session = await getSession();
  const accounts = await myAccounts();
  if (!session || !accounts.length) redirect("/signin");
  const me = await db.user.findUnique({ where: { id: accounts[0].id }, select: { name: true, email: true } });
  return (
    <SignInFrame lang={t.lang} path="/choose">
      <div className="lp-card">
        <div className="lp-who">
          <span aria-hidden>{me?.name.trim().charAt(0)}</span>
          <div>
            <b>{me?.name}</b>
            <small dir="ltr">{me?.email}</small>
          </div>
        </div>
        <h1 className="lp-card-title">{t("Choose your company")}</h1>
        <div className="lp-choices">
          {accounts.map((a) => (
            <form key={a.id} action={chooseAccount}>
              <input type="hidden" name="id" value={a.id} />
              <button type="submit" className="lp-choice">
                <b>{a.platform ? t("Platform") : a.company}</b>
                <small>{a.platform ? t("Platform admin") : roleName(t, a.role)}</small>
              </button>
            </form>
          ))}
        </div>
        <form action={logout} className="lp-card-foot">
          <button type="submit" className="lp-link">{t("Sign out")}</button>
        </form>
      </div>
    </SignInFrame>
  );
}
