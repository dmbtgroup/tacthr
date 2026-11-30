import { SignIn, signInMetadata } from "@/components/landing/SignIn";

export const metadata = signInMetadata("en");

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ notfound?: string }> }) {
  return <SignIn lang="en" notfound={!!(await searchParams).notfound} />;
}
