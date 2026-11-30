import type { Metadata } from "next";
import { makeT } from "@/lib/i18n";
import { alternatesFor, SITE_URL, twinOf, type SiteLang } from "@/lib/site";
import { Pricing } from "../Pricing";
import { PublicFooter, PublicHeader } from "../PublicFrame";

export function pricingMetadata(lang: SiteLang): Metadata {
  const t = makeT(lang);
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: lang === "fa" ? "قیمت نرم‌افزار ارزیابی عملکرد کارکنان | tactHR" : "Pricing: staff performance evaluation software | tactHR" },
    description: t("Every feature in every plan. The price depends only on how many staff you evaluate, and how often."),
    alternates: alternatesFor(twinOf("/pricing", lang)),
  };
}

/** The pricing page: yearly prices by company size and how often staff are evaluated. */
export function PricingPage({ lang }: { lang: SiteLang }) {
  return (
    <div className="lp" lang={lang} dir={lang === "fa" ? "rtl" : "ltr"}>
      <PublicHeader lang={lang} path={twinOf("/pricing", lang)} active="pricing" />
      <main className="lp-wrap" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <Pricing />
      </main>
      <PublicFooter lang={lang} />
    </div>
  );
}
