import { Landing, landingMetadata } from "@/components/landing/Landing";

export const metadata = landingMetadata("ar");

/** The home page in Arabic; the English one is /. */
export default function HomeFa() {
  return <Landing lang="ar" />;
}
