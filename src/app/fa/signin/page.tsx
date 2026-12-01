import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SignIn, signInMetadata } from "@/components/landing/SignIn";

export const metadata = signInMetadata("fa");

export default async function SignInPageFa({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(user.org ? "/home" : "/platform");
  return <SignIn lang="fa" error={(await searchParams).error} />;
}
