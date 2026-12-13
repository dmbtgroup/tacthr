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
import { failWith, runForm } from "@/lib/form";

const fail = failWith;
const done = (key: string, vars?: Record<string, string | number>) => redirect(`/factors?notice=${encodeURIComponent(msg(key, vars))}`);

/** Standard factors keep their own caps; every other factor is weighted 0–10. */
function maxWeight(f: { locked: boolean; kind: "EFFICIENCY" | "EFFECTIVENESS" }) {
  if (!f.locked) return MAX_WEIGHT_OWN;
  return f.kind === "EFFICIENCY" ? MAX_WEIGHT_STANDARD_EFFICIENCY : MAX_WEIGHT_STANDARD_EFFECTIVENESS;
}

function readWeight(v: FormDataEntryValue | null, max: number) {
  const w = parseNum(v);
  if (w == null || !Number.isInteger(w) || w < 0 || w > max) fail("Weights are whole numbers from 0 to {max}.", { max });
  return w!;
}

/**
 * Who an effectiveness factor is for: the whole company (both lists empty), some departments or some job
 * titles. Standard and efficiency factors are always for everyone.
 */
async function readScope(form: FormData, orgId: string) {
  const scope = form.get("scope");
  if (scope === "dept") {
    const picked = form.getAll("dept").map(String);
    const deptIds = (await db.department.findMany({ where: { organizationId: orgId, id: { in: picked } }, select: { id: true } })).map((d) => d.id);
    if (!deptIds.length) fail("Pick at least one department.");
    return { deptIds, jobTitles: [] as string[] };
  }
  if (scope === "title") {
    const jobTitles = [...new Set(form.getAll("title").map((v) => String(v).trim()).filter(Boolean))];
    if (!jobTitles.length) fail("Pick at least one job title.");
    return { deptIds: [] as string[], jobTitles };
  }
  return { deptIds: [] as string[], jobTitles: [] as string[] };
}

/** Mode A: adds or changes one of the organization's own factors; AI mode: changes one the AI suggested. */
async function runSaveFactor(form: FormData) {
  const user = await requireUser(canManage);
  const orgId = user.org.id;
  const id = String(form.get("id") ?? "");
  if (user.org.mode === "STANDARD" || (user.org.mode === "AI" && !id)) fail("The standard factors' titles can't be changed.");
  const name = String(form.get("name") ?? "").trim();
  const description = String(form.get("description") ?? "").trim() || null;
  const kind = form.get("kind") === "EFFECTIVENESS" ? "EFFECTIVENESS" : "EFFICIENCY";
  if (!name) fail("Enter the factor's name.");
  const weight = readWeight(form.get("weight"), MAX_WEIGHT_OWN);
  const old = id ? await db.indicator.findFirst({ where: { id, organizationId: orgId } }) : null;
  if (id && !old) fail("Factor not found.");
  const scoped = (old?.kind ?? kind) === "EFFECTIVENESS" && !old?.locked;
  const scope = scoped ? await readScope(form, orgId) : { deptIds: [], jobTitles: [] };
  await db.$transaction(
    async (tx) => {
      if (id) await tx.indicator.update({ where: { id }, data: { name, description, weight, ...scope } });
      else {
        const last = await tx.indicator.findFirst({ where: { organizationId: orgId, kind }, orderBy: { position: "desc" } });
        await tx.indicator.create({ data: { organizationId: orgId, kind, name, description, weight, ...scope, position: (last?.position ?? -1) + 1 } });
      }
      await syncPeriodFactors(tx, orgId);
    },
    { timeout: 60_000 },
  );
  revalidatePath("/", "layout");
  done("Factor {name} saved.", { name });
}

/** Changes who an effectiveness factor the AI added is for, in the standard mode. */
async function runSaveScope(form: FormData) {
  const user = await requireUser(canManage);
  const orgId = user.org.id;
  const f = await db.indicator.findFirst({ where: { id: String(form.get("id") ?? ""), organizationId: orgId } });
  if (!f) fail("Factor not found.");
  if (f!.locked || f!.kind !== "EFFECTIVENESS") fail("The standard factors' titles can't be changed.");
  const scope = await readScope(form, orgId);
  await db.$transaction(
    async (tx) => {
      await tx.indicator.update({ where: { id: f!.id }, data: scope });
      await syncPeriodFactors(tx, orgId);
    },
    { timeout: 60_000 },
  );
  revalidatePath("/", "layout");
  done("Factor {name} saved.", { name: f!.name });
}

/** Saves every factor's weight at once (the weight boxes of mode B). */
async function runSaveWeights(form: FormData) {
  const user = await requireUser(canManage);
  const factors = await db.indicator.findMany({ where: { organizationId: user.org.id } });
  const updates = factors.map((f) => ({ id: f.id, weight: readWeight(form.get(`w_${f.id}`), maxWeight(f)) }));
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

async function runDeleteFactor(form: FormData) {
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

async function pendingSuggestion(orgId: string, form: FormData) {
  const s = await db.aiSuggestion.findFirst({ where: { id: String(form.get("id") ?? ""), organizationId: orgId, status: "PENDING" } });
  if (!s) fail("Suggestion not found.");
  return s!;
}

/** Adds a factor the company's AI suggested, with the weight HR gave it; open periods take it too. */
async function runAcceptSuggestion(form: FormData) {
  const user = await requireUser(canManage);
  const orgId = user.org.id;
  const s = await pendingSuggestion(orgId, form);
  const weight = readWeight(form.get("weight"), MAX_WEIGHT_OWN);
  const same = await db.indicator.findFirst({ where: { organizationId: orgId, kind: s.kind, name: { equals: s.name, mode: "insensitive" } } });
  if (same) fail("{name} is already a factor.", { name: s.name });
  await db.$transaction(
    async (tx) => {
      const last = await tx.indicator.findFirst({ where: { organizationId: orgId, kind: s.kind }, orderBy: { position: "desc" } });
      await tx.indicator.create({
        data: { organizationId: orgId, kind: s.kind, name: s.name, description: s.description, weight, fromAi: true, position: (last?.position ?? -1) + 1 },
      });
      await tx.aiSuggestion.update({ where: { id: s.id }, data: { status: "ACCEPTED", decidedAt: new Date() } });
      await syncPeriodFactors(tx, orgId);
    },
    { timeout: 60_000 },
  );
  revalidatePath("/", "layout");
  done("Factor {name} added.", { name: s.name });
}

async function runRejectSuggestion(form: FormData) {
  const user = await requireUser(canManage);
  const s = await pendingSuggestion(user.org.id, form);
  await db.aiSuggestion.update({ where: { id: s.id }, data: { status: "REJECTED", decidedAt: new Date() } });
  revalidatePath("/factors");
  done("Suggestion {name} rejected.", { name: s.name });
}

export async function saveFactor(form: FormData) {
  return runForm(form, "/factors", () => runSaveFactor(form));
}

export async function saveWeights(form: FormData) {
  return runForm(form, "/factors", () => runSaveWeights(form));
}

export async function deleteFactor(form: FormData) {
  return runForm(form, "/factors", () => runDeleteFactor(form));
}

export async function acceptSuggestion(form: FormData) {
  return runForm(form, "/factors", () => runAcceptSuggestion(form));
}

export async function rejectSuggestion(form: FormData) {
  return runForm(form, "/factors", () => runRejectSuggestion(form));
}

export async function saveScope(form: FormData) {
  return runForm(form, "/factors", () => runSaveScope(form));
}
