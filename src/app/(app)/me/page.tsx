import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

/** My results: the person report of the signed-in user's own staff record. */
export default async function MePage() {
  const user = await requireUser();
  redirect(user.employeeId ? `/reports?view=person&person=${user.employeeId}` : "/home");
}
