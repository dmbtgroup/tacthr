import { revalidatePath } from "next/cache";
import { requirePlatformAdmin } from "@/lib/auth";
import { failWith, FormError } from "@/lib/form";
import { msg } from "@/lib/i18n/message";
import { readBackup, restoreCompany } from "@/lib/backup";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Puts one company back from a backup file (a company's own, or the whole platform's). The company is
 * replaced by the backup's copy; the short name typed must be the company's, to confirm.
 */
async function restore(form: FormData) {
  await requirePlatformAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) failWith("Choose the backup file.");
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  if (!slug) failWith("Type the company's short name to confirm.");
  const backup = await readBackup(new Uint8Array(await file.arrayBuffer()), String(form.get("password") ?? ""));
  const company = backup.companies.find((c) => c.organization.slug === slug);
  if (!company) failWith("The backup has no company with the short name {slug}.", { slug });
  await restoreCompany(company);
  revalidatePath("/platform");
  return msg("{name} is restored from the backup.", { name: company.organization.name });
}

export async function POST(req: Request) {
  try {
    return Response.json({ notice: await restore(await req.formData()) });
  } catch (e) {
    if (e instanceof FormError) return Response.json({ error: e.text });
    throw e;
  }
}
