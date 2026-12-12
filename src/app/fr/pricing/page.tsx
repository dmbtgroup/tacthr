import { PricingPage, pricingMetadata } from "@/components/landing/PricingPage";

export const metadata = pricingMetadata("fr");

export default function Page() {
  return <PricingPage lang="fr" />;
}
