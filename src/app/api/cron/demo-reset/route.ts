import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { DEMO_SLUG, demoCompany, reloadDemoData } from "@/lib/demo";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Called every night by Vercel Cron: puts fresh made-up data in the demo company. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Unauthorized", { status: 401 });
  const org = (await db.organization.findUnique({ where: { slug: DEMO_SLUG } })) ?? (await demoCompany());
  const error = await reloadDemoData(org.id);
  return NextResponse.json({ ok: !error, error });
}
