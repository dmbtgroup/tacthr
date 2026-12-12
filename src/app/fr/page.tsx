import { Landing, landingMetadata } from "@/components/landing/Landing";

export const metadata = landingMetadata("fr");

/** The home page in French; the English one is /. */
export default function HomeFa() {
  return <Landing lang="fr" />;
}
