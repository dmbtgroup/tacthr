import { Landing, landingMetadata } from "@/components/landing/Landing";

export const metadata = landingMetadata("en");

/** The home page in English; the Persian one is /fa. */
export default function Home() {
  return <Landing lang="en" />;
}
