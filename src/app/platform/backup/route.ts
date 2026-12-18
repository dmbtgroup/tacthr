import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePlatformAdmin } from "@/lib/auth";
import { msg } from "@/lib/i18n/message";
import { backupName, backupSettings, buildBackup, unseal, zipBackup } from "@/lib/backup";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Downloads a backup locked with the backup password: the whole platform, or one company with ?org=. */
export async function GET(req: Request) {
  await requirePlatformAdmin();
  const password = unseal((await backupSettings()).password);
  if (!password) redirect(`/platform?error=${encodeURIComponent(msg("Choose the backup password first."))}`);
  const orgId = new URL(req.url).searchParams.get("org");
  const org = orgId ? await db.organization.findUnique({ where: { id: orgId }, select: { id: true, slug: true } }) : null;
  if (orgId && !org) redirect(`/platform?error=${encodeURIComponent(msg("Company not found."))}`);
  const name = backupName(org?.slug ?? null);
  const zip = await zipBackup(await buildBackup(org?.id), name, password!);
  return new Response(new Uint8Array(zip), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${name}.zip"`,
      "cache-control": "no-store",
    },
  });
}
