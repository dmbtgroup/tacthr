"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { MAX_WEIGHT_OWN, MAX_WEIGHT_STANDARD_EFFECTIVENESS, MAX_WEIGHT_STANDARD_EFFICIENCY } from "@/lib/calc";
import { parseNum } from "@/lib/format";
import { seedFactors } from "@/lib/orgs";
import { syncPeriodFactors } from "@/lib/evaluations";
import { msg } from "@/lib/i18n/message";

const fail = (key: string, vars?: Record<string, string | number>) => redirect(`/factors?error=${encodeURIComponent(msg(key, vars))}`);
const done = (key: string, vars?: Record<string, string | number>) => redirect(`/factors?notice=${encodeURIComponent(msg(key, vars))}`);

function maxWeight(mode: "OWN" | "STANDARD", kind: "EFFICIENCY" | "EFFECTIVENESS") {
  if (mode === "OWN") return MAX_WEIGHT_OWN;
  return kind === "EFFICIENCY" ? MAX_WEIGHT_STANDARD_EFFICIENCY : MAX_WEIGHT_STANDARD_EFFECTIVENESS;
}

function readWeight(v: FormDataEntryValue | null, max: number) {
  const w = parseNum(v);
  if (w == null || !Number.isInteger(w) || w < 0 || w > max) fail("Weights are whole numbers from 0 to {max}.", { max });
  return w!;
}

/** Mode A: adds or changes one of the organization's own factors. */
export async function saveFactor(form: FormData) {
  const user = await requireUser(canManage);
  const orgId = user.org.id;
  if (user.org.mode !== "OWN") fail("The standard factors' titles can't be changed.");
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const description = String(form.get("description") ?? "").trim() || null;
  const kind = form.get("kind") === "EFFECTIVENESS" ? "EFFECTIVENESS" : "EFFICIENCY";
  if (!name) fail("Enter the factor's name.");
  const weight = readWeight(form.get("weight"), MAX_WEIGHT_OWN);
  if (id && !(await db.indicator.findFirst({ where: { id, organizationId: orgId } }))) fail("Factor not found.");
  await db.$transaction(
    async (tx) => {
      if (id) await tx.indicator.update({ where: { id }, data: { name, description, weight } });
      else {
        const last = await tx.indicator.findFirst({ where: { organizationId: orgId, kind }, orderBy: { position: "desc" } });
        await tx.indicator.create({ data: { organizationId: orgId, kind, name, description, weight, position: (last?.position ?? -1) + 1 } });
      }
      await syncPeriodFactors(tx, orgId);
    },
    { timeout: 60_000 },
  );
  revalidatePath("/", "layout");
  done("Factor {name} saved.", { name });
}

/** Saves every factor's weight at once (the weight boxes of mode B). */
export async function saveWeights(form: FormData) {
  const user = await requireUser(canManage);
  const factors = await db.indicator.findMany({ where: { organizationId: user.org.id } });
  const updates = factors.map((f) => ({ id: f.id, weight: readWeight(form.get(`w_${f.id}`), maxWeight(user.org.mode, f.kind)) }));
  await db.$transaction(
    async (tx) => {
      for (const u of updates) await tx.indicator.update({ where: { id: u.id }, data: { weight: u.weight } });
      await syncPeriodFactors(tx, user.org.id);
    },
    { timeout: 60_000 },
  );
  revalidatePath("/", "layout");
  done("Weights saved.");
}

export async function deleteFactor(form: FormData) {
  const user = await requireUser(canManage);
  const id = String(form.get("id"));
  const f = await db.indicator.findFirst({ where: { id, organizationId: user.org.id } });
  if (!f) fail("Factor not found.");
  if (f!.locked) fail("The standard factors' titles can't be changed.");
  await db.$transaction(
    async (tx) => {
      await tx.indicator.delete({ where: { id } });
      await syncPeriodFactors(tx, user.org.id);
    },
    { timeout: 60_000 },
  );
  revalidatePath("/", "layout");
  done("Factor {name} deleted.", { name: f!.name });
}

/** Puts back the default factors and weights. */
export async function resetFactors() {
  const user = await requireUser(canManage);
  await db.$transaction((tx) => seedFactors(tx, user.org.id, user.org.mode), { timeout: 60_000 });
  revalidatePath("/", "layout");
  done("The default factors are back.");
}
