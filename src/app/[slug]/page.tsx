import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SLUG_PATTERN } from "@/lib/session";
import { DEMO_SLUG } from "@/lib/demo";

/** A company's old sign-in address (e.g. /homeco): links already shared open the one sign-in page. */
export default async function CompanyAddress({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.toLowerCase();
  if (!SLUG_PATTERN.test(slug)) notFound();
  if (!(await db.organization.findUnique({ where: { slug }, select: { id: true } }))) notFound();
  // The demo company's old address opens the demo.
  redirect(slug === DEMO_SLUG ? "/try" : "/signin");
}
