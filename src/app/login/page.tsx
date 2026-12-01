import { redirect } from "next/navigation";

/** The old platform sign-in address: everyone signs in on the one sign-in page now. */
export default function LoginPage() {
  redirect("/signin");
}
