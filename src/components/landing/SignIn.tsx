import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { makeT } from "@/lib/i18n";
import { SLUG_PATTERN } from "@/lib/session";
import { alternatesFor, SITE_URL, twinOf, type SiteLang } from "@/lib/site";
import { PublicFooter, PublicHeader } from "../PublicFrame";

/** Finds a company by its address or name and opens its sign-in page. */
async function findCompany(form: FormData) {
  "use server";
  const q = String(form.get("q") ?? "").trim().toLowerCase();
  const back = String(form.get("back") ?? "/signin");
  if (SLUG_PATTERN.test(q)) {
    const org = await db.organization.findUnique({ where: { slug: q }, select: { slug: true } });
    if (org) redirect(`/${org.slug}`);
  }
  const byName = q
    ? await db.organization.findMany({ where: { name: { contains: q, mode: "insensitive" }, active: true }, select: { slug: true }, take: 2 })
    : [];
  if (byName.length === 1) redirect(`/${byName[0].slug}`);
  redirect(`${back === "/fa/signin" ? "/fa/signin" : "/signin"}?notfound=1`);
}

export function signInMetadata(lang: SiteLang): Metadata {
  const t = makeT(lang);
  return { metadataBase: new URL(SITE_URL), title: t("Sign in"), alternates: alternatesFor(twinOf("/signin", lang)) };
}

/** Sign in: each company has its own sign-in address; this finds it. */
export function SignIn({ lang, notfound }: { lang: SiteLang; notfound?: boolean }) {
  const t = makeT(lang);
  const path = twinOf("/signin", lang);
  return (
    <div className="lp" lang={lang} dir={lang === "fa" ? "rtl" : "ltr"}>
      <PublicHeader lang={lang} path={path} active="signin" />
      <main className="lp-wrap" style={{ padding: "64px 16px", minHeight: "60vh" }}>
        <form action={findCompany} className="lp-card" style={{ maxWidth: 440, margin: "0 auto" }}>
          <input type="hidden" name="back" value={path} />
          <h1 style={{ fontSize: "1.6rem", margin: 0 }}>{t("Sign in")}</h1>
          <p className="lp-muted" style={{ margin: 0 }}>{t("Each company signs in at its own address. Find yours by name or address.")}</p>
          <div className="lp-field">
            <label htmlFor="q">{t("Find your company")}</label>
            <input id="q" name="q" placeholder={t("Company name or address")} required />
          </div>
          {notfound && <p style={{ color: "#b91c1c", margin: 0 }}>{t("No company found. Check the name or address.")}</p>}
          <button className="lp-btn lp-btn-fill" type="submit">{t("Go")}</button>
          <p className="lp-muted" style={{ margin: 0, fontSize: ".9rem" }}>
            <Link href="/login">{t("Platform login")}</Link>
          </p>
        </form>
      </main>
      <PublicFooter lang={lang} />
    </div>
  );
}
