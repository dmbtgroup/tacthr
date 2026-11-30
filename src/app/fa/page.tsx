import { Landing, landingMetadata } from "@/components/landing/Landing";

export const metadata = landingMetadata("fa");

/** The home page in Persian; the English one is /. */
export default function HomeFa() {
  return <Landing lang="fa" />;
}
