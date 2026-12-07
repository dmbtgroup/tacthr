import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { SignInFrame } from "@/components/landing/SignIn";
import { connectAi, validRequest, type AuthRequest } from "./actions";

export const metadata: Metadata = { title: "RASAD", robots: { index: false } };

/** Where an AI connector sends the company to connect it: they enter the code the system administrator gave them. */
export default async function AuthorizePage({ searchParams }: { searchParams: Promise<Partial<AuthRequest> & { error?: string }> }) {
  const t = await getT();
  const sp = await searchParams;
  const ok = await validRequest(sp);
  const keep = ["client_id", "redirect_uri", "state", "code_challenge", "code_challenge_method", "response_type"] as const;
  return (
    <SignInFrame lang={t.lang} path="/oauth/authorize">
      {ok ? (
        <form action={connectAi} className="lp-card">
          {keep.map((k) => <input key={k} type="hidden" name={k} value={sp[k] ?? ""} />)}
          <div>
            <h1 className="lp-card-title">{t("Connect an AI to RASAD")}</h1>
            <p className="lp-muted lp-card-sub">{t("Enter the code your RASAD administrator gave you.")}</p>
          </div>
          {sp.error && <p className="lp-error" role="alert">{t("This code isn't right.")}</p>}
          <div className="lp-field">
            <label htmlFor="code">{t("Code")}</label>
            <input id="code" name="code" autoComplete="off" dir="ltr" required />
          </div>
          <button className="lp-btn lp-btn-fill" type="submit">{t("Connect")}</button>
        </form>
      ) : (
        <div className="lp-card">
          <h1 className="lp-card-title">{t("Connect an AI to RASAD")}</h1>
          <p className="lp-error" role="alert">{t("This link isn't valid. Start the connection again from your AI.")}</p>
        </div>
      )}
    </SignInFrame>
  );
}
