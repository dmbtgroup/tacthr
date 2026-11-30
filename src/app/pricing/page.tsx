import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { Pricing } from "@/components/Pricing";
import { PublicFooter, PublicHeader } from "@/components/PublicFrame";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Pricing") };
}

/** The pricing page: yearly prices by company size and how often staff are evaluated. */
export default function PricingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader active="pricing" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <Pricing />
      </main>
      <PublicFooter />
    </div>
  );
}
