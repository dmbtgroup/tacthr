import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { DEMO_SLUG, demoCompany, reloadDemoData } from "@/lib/demo";
import { runRules } from "@/lib/notify";
import { sendBackups } from "@/lib/backup";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Called every night by Vercel Cron: fresh made-up data in the demo company, then every company's notices. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Unauthorized", { status: 401 });
  const org = (await db.organization.findUnique({ where: { slug: DEMO_SLUG } })) ?? (await demoCompany());
  const error = await reloadDemoData(org.id);
  // Every company's reminders and notices for the day.
  const failed: string[] = [];
  for (const o of await db.organization.findMany({ where: { active: true }, select: { id: true, slug: true } }))
    await runRules(o.id).catch(() => failed.push(o.slug));
  // Backups by email, when the schedule says one is due.
  const backup = await sendBackups().catch((e) => ({ sent: 0, error: e instanceof Error ? e.message : String(e) }));
  return NextResponse.json({ ok: !error && !failed.length, error, failed, backup });
}
