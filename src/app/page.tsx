import { Landing, landingMetadata } from "@/components/landing/Landing";

export const metadata = landingMetadata("en");

/** The home page in English; the French and Arabic ones are /fr and /ar. */
export default function Home() {
  return <Landing lang="en" />;
}
