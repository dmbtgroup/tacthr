import { SignIn, signInMetadata } from "@/components/landing/SignIn";

export const metadata = signInMetadata("fa");

export default async function SignInPageFa({ searchParams }: { searchParams: Promise<{ notfound?: string }> }) {
  return <SignIn lang="fa" notfound={!!(await searchParams).notfound} />;
}
