import { PricingPage, pricingMetadata } from "@/components/landing/PricingPage";

export const metadata = pricingMetadata("en");

export default function Page() {
  return <PricingPage lang="en" />;
}
