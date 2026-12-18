"use server";

import { LANGS } from "@/lib/i18n";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EvalMode, Frequency } from "@prisma/client";
import { db } from "@/lib/db";
import { getSession, requirePlatformAdmin, startSession } from "@/lib/auth";
import { createCompany, seedFactors } from "@/lib/orgs";
import { loadDemoData, reloadDemoData } from "@/lib/demo";
import { msg } from "@/lib/i18n/message";
import { readMode } from "@/lib/format";
import { SLUG_PATTERN } from "@/lib/session";
import { latinDigits } from "@/lib/dates";
import { aiLog, newSecret, sha256 } from "@/lib/ai";
import { failWith, runForm } from "@/lib/form";
import { backupSettings, seal, sendBackups } from "@/lib/backup";
import type { BackupFrequency } from "@prisma/client";

/** App pages, which no company address may take. */
const RESERVED = new Set(["login", "try", "pricing", "fr", "ar", "signin", "lang", "robots", "sitemap", "platform", "home", "staff", "users", "settings", "factors", "evaluations", "reports", "people", "me", "alerts", "notifications", "account", "api"]);

const fail = failWith;
const done = (key: string, vars?: Record<string, string | number>) => redirect(`/platform?notice=${encodeURIComponent(msg(key, vars))}`);

function readCompany(form: FormData) {
  const name = String(form.get("name") ?? "").trim();
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const mode: EvalMode = readMode(form.get("mode"));
  const f = String(form.get("frequency"));
  const frequency: Frequency = f === "YEARLY" || f === "QUARTER" || f === "MONTH" ? f : "HALF";
  const allowedStaff = Number(latinDigits(String(form.get("allowedStaff") ?? "")));
  const languages = LANGS.filter((l) => form.get(`lang_${l}`));
  const kind = String(form.get("kind") ?? "");
  return { name, slug, mode, frequency, allowedStaff, languages: languages.length ? languages : ["en"], kind, isDemo: kind === "demo" };
}

/** An optional email address; a badly written one stops the form. */
function readEmail(v: FormDataEntryValue | null) {
  const email = String(v ?? "").trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("The email {email} isn't valid.", { email });
  return email || null;
}

async function runAddCompany(form: FormData) {
  await requirePlatformAdmin();
  const c = readCompany(form);
  const admin = {
    name: String(form.get("adminName") ?? "").trim(),
    email: String(form.get("adminEmail") ?? "").trim().toLowerCase(),
    password: String(form.get("adminPassword") ?? ""),
  };
  if (!c.name) fail("Enter the company's name.");
  if (c.kind !== "demo" && c.kind !== "customer") fail("Choose whether it is a customer or a demo company.");
  if (!Number.isInteger(c.allowedStaff) || c.allowedStaff < 1) fail("Allowed active staff is a whole number, 1 or more.");
  if (!SLUG_PATTERN.test(c.slug) || RESERVED.has(c.slug))
    fail("The address may use small letters, digits and dashes only.");
  if (await db.organization.findUnique({ where: { slug: c.slug } })) fail("The address {slug} is taken.", { slug: c.slug });
  if (!admin.name || !admin.email) fail("Enter the first user's name and email.");
  if (admin.password.length < 8) fail("Passwords need at least 8 characters.");
  const { kind: _kind, ...company } = c;
  await createCompany({ ...company, admin });
  revalidatePath("/platform");
  done("Company {name} created.", { name: c.name });
}

async function runEditCompany(form: FormData) {
  await requirePlatformAdmin();
  const id = String(form.get("id"));
  const c = readCompany(form);
  const org = await db.organization.findUnique({ where: { id } });
  if (!org) fail("Company not found.");
  if (!c.name) fail("Enter the company's name.");
  if (!Number.isInteger(c.allowedStaff) || c.allowedStaff < 1) fail("Allowed active staff is a whole number, 1 or more.");
  if (!SLUG_PATTERN.test(c.slug)) fail("The address may use small letters, digits and dashes only.");
  const taken = await db.organization.findFirst({ where: { slug: c.slug, NOT: { id } } });
  if (taken) fail("The address {slug} is taken.", { slug: c.slug });
  if (c.kind !== "demo" && c.kind !== "customer") fail("Choose whether it is a customer or a demo company.");
  const backupEmail = readEmail(form.get("backupEmail"));
  const { kind: _kind, ...company } = c;
  await db.$transaction(async (tx) => {
    await tx.organization.update({
      where: { id },
      data: { ...company, backupEmail, active: !!form.get("active") },
    });
    // A new mode brings its own default factors, in open periods too.
    if (org!.mode !== c.mode) await seedFactors(tx, id, c.mode);
  }, { timeout: 60_000 });
  revalidatePath("/platform");
  done("Company {name} saved.", { name: c.name });
}

async function runDeleteCompany(form: FormData) {
  await requirePlatformAdmin();
  const id = String(form.get("id"));
  const org = await db.organization.findUnique({ where: { id } });
  if (!org) fail("Company not found.");
  if (String(form.get("confirm") ?? "").trim() !== org!.name) fail("Type the company's name to delete it.");
  await db.organization.delete({ where: { id } });
  revalidatePath("/platform");
  done("Company {name} deleted.", { name: org!.name });
}

async function runDemoData(form: FormData) {
  await requirePlatformAdmin();
  const id = String(form.get("id"));
  if (!(await db.organization.findFirst({ where: { id, isDemo: true } }))) fail("Only demo companies take demo data.");
  const result = await loadDemoData(id);
  if (result) fail(result);
  revalidatePath("/platform");
  done("Demo data loaded.");
}

/** Replaces a company's staff, departments, staff logins and scores with fresh demo data. */
async function runReloadDemo(form: FormData) {
  await requirePlatformAdmin();
  const id = String(form.get("id"));
  const org = await db.organization.findUnique({ where: { id } });
  if (!org) fail("Company not found.");
  if (!org!.isDemo) fail("Only demo companies take demo data.");
  if (String(form.get("confirm") ?? "").trim() !== org!.name) fail("Type the company's name to reload its demo data.");
  const result = await reloadDemoData(id);
  if (result) fail(result);
  revalidatePath("/platform");
  done("Demo data loaded.");
}

/** Opens a company from the platform: the admin works inside it with HR's rights until going back. */
async function runOpenCompany(form: FormData) {
  await requirePlatformAdmin();
  const session = await getSession();
  const org = await db.organization.findUnique({ where: { id: String(form.get("id")) }, select: { id: true } });
  if (!org || !session) fail("Company not found.");
  await startSession({ ...session!, viewOrg: org!.id });
  redirect("/home");
}

/** Back from a company to the platform. */
export async function leaveCompany() {
  const session = await getSession();
  if (session) await startSession({ ...session, viewOrg: null });
  redirect("/platform");
}

async function runAddAdmin(form: FormData) {
  await requirePlatformAdmin();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!name || !email) fail("Enter the name and email.");
  if (password.length < 8) fail("Passwords need at least 8 characters.");
  if (await db.user.findFirst({ where: { email, isPlatformAdmin: true } })) fail("{email} is already a platform admin.", { email });
  await db.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 10), mustChangePassword: true, isPlatformAdmin: true, role: "HR" } });
  revalidatePath("/platform");
  done("Platform admin {name} added.", { name });
}

/** A company's HR user, from the company form: name, sign-in email, and a new password if one is typed. */
async function runSaveCompanyManager(form: FormData) {
  await requirePlatformAdmin();
  const id = String(form.get("id"));
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await db.user.findFirst({ where: { id, role: "HR", organizationId: { not: null } } });
  if (!user) fail("User not found.");
  if (!name || !email) fail("Enter the name and email.");
  if (password && password.length < 8) fail("Passwords need at least 8 characters.");
  const taken = await db.user.findFirst({ where: { organizationId: user!.organizationId, email, NOT: { id } } });
  if (taken) fail("{email} is already used in this company.", { email });
  await db.user.update({
    where: { id },
    data: { name, email, ...(password ? { passwordHash: await bcrypt.hash(password, 10), mustChangePassword: true } : {}) },
  });
  revalidatePath("/platform");
  done(password ? "{name} saved, with the new password." : "{name} saved.", { name });
}

async function runRemoveAdmin(form: FormData) {
  const me = await requirePlatformAdmin();
  const id = String(form.get("id"));
  if (id === me.id) fail("You can't remove yourself.");
  await db.user.delete({ where: { id } });
  revalidatePath("/platform");
  done("Platform admin removed.");
}

/** The public pages that show prices. */
function refreshPrices() {
  for (const p of ["/platform", "/", "/fa", "/pricing", "/fa/pricing"]) revalidatePath(p);
}

/** A whole number from a box that may hold Arabic digits or thousands separators; null when empty or not a number. */
function wholeNumber(v: FormDataEntryValue | null) {
  const s = latinDigits(String(v ?? "")).replace(/[,٬\s]/g, "");
  return /^\d+$/.test(s) ? Number(s) : null;
}

const PRICE_FIELDS = ["usdYearly", "usdHalf", "usdQuarter", "usdMonth"] as const;

/** Adds or changes a staff range of the public prices. */
async function runSavePriceBand(form: FormData) {
  await requirePlatformAdmin();
  const id = String(form.get("id") ?? "");
  const minStaff = wholeNumber(form.get("minStaff"));
  const maxRaw = String(form.get("maxStaff") ?? "").trim();
  const maxStaff = maxRaw ? wholeNumber(maxRaw) : null;
  if (minStaff == null || minStaff < 1) fail("Staff from is a whole number, 1 or more.");
  if (maxRaw && (maxStaff == null || maxStaff < minStaff!)) fail("Staff to is a whole number, not below staff from; leave it empty for “or more”.");
  const prices = {} as Record<(typeof PRICE_FIELDS)[number], number>;
  for (const f of PRICE_FIELDS) {
    const v = wholeNumber(form.get(f));
    if (v == null || v < 1) fail("Every price is a whole number above 0.");
    prices[f] = v!;
  }
  const others = await db.priceBand.findMany({ where: id ? { NOT: { id } } : {} });
  const top = maxStaff ?? Infinity;
  const clash = others.find((b) => minStaff! <= (b.maxStaff ?? Infinity) && b.minStaff <= top);
  if (clash)
    fail("This range overlaps the range {range}.", { range: clash.maxStaff == null ? `${clash.minStaff}+` : `${clash.minStaff}–${clash.maxStaff}` });
  const data = { minStaff: minStaff!, maxStaff, ...prices };
  if (id) await db.priceBand.update({ where: { id }, data });
  else await db.priceBand.create({ data });
  refreshPrices();
  done("Prices saved.");
}

async function runDeletePriceBand(form: FormData) {
  await requirePlatformAdmin();
  await db.priceBand.deleteMany({ where: { id: String(form.get("id")) } });
  refreshPrices();
  done("Range deleted.");
}

/** The first-year discount shown with the prices; 0 shows none. */
async function runSavePriceDiscount(form: FormData) {
  await requirePlatformAdmin();
  const discount = wholeNumber(form.get("discount"));
  if (discount == null || discount > 100) fail("The discount is a whole number from 0 to 100.");
  await db.priceSettings.upsert({ where: { id: 1 }, create: { id: 1, discount: discount! }, update: { discount: discount! } });
  refreshPrices();
  done("Prices saved.");
}

export type AiCodeState = { code?: string; error?: string } | null;

/** Adds the company's AI scorer, or gives it a new code: the old code and every connector signed in with it stop working. */
export async function issueAiCode(_prev: AiCodeState, form: FormData): Promise<AiCodeState> {
  await requirePlatformAdmin();
  const orgId = String(form.get("orgId") ?? "");
  const name = String(form.get("name") ?? "").trim();
  if (!(await db.organization.findUnique({ where: { id: orgId } }))) return { error: msg("Company not found.") };
  const code = newSecret();
  const existing = await db.aiScorer.findUnique({ where: { organizationId: orgId } });
  if (existing) {
    await db.$transaction([
      db.aiToken.deleteMany({ where: { aiScorerId: existing.id } }),
      db.aiAuthCode.deleteMany({ where: { aiScorerId: existing.id } }),
      db.aiScorer.update({ where: { id: existing.id }, data: { codeHash: sha256(code), ...(name ? { name } : {}) } }),
    ]);
    await aiLog(existing.id, "new_code");
  } else {
    const ai = await db.aiScorer.create({ data: { organizationId: orgId, name: name || "AI", codeHash: sha256(code) } });
    await aiLog(ai.id, "added");
  }
  revalidatePath("/platform");
  return { code };
}

/** Disconnects the company's AI: its code and connectors stop working. Scores it already gave stay. */
export async function disconnectAi(form: FormData) {
  await requirePlatformAdmin();
  const orgId = String(form.get("orgId") ?? "");
  await db.aiScorer.deleteMany({ where: { organizationId: orgId } });
  revalidatePath("/platform");
  done("The AI is disconnected.");
}

export async function addCompany(form: FormData) {
  return runForm(form, "/platform", () => runAddCompany(form));
}

export async function editCompany(form: FormData) {
  return runForm(form, "/platform", () => runEditCompany(form));
}

export async function deleteCompany(form: FormData) {
  return runForm(form, "/platform", () => runDeleteCompany(form));
}

export async function demoData(form: FormData) {
  return runForm(form, "/platform", () => runDemoData(form));
}

export async function reloadDemo(form: FormData) {
  return runForm(form, "/platform", () => runReloadDemo(form));
}

export async function openCompany(form: FormData) {
  return runForm(form, "/platform", () => runOpenCompany(form));
}

export async function addAdmin(form: FormData) {
  return runForm(form, "/platform", () => runAddAdmin(form));
}

export async function saveCompanyManager(form: FormData) {
  return runForm(form, "/platform", () => runSaveCompanyManager(form));
}

export async function removeAdmin(form: FormData) {
  return runForm(form, "/platform", () => runRemoveAdmin(form));
}

export async function savePriceBand(form: FormData) {
  return runForm(form, "/platform", () => runSavePriceBand(form));
}

export async function deletePriceBand(form: FormData) {
  return runForm(form, "/platform", () => runDeletePriceBand(form));
}

export async function savePriceDiscount(form: FormData) {
  return runForm(form, "/platform", () => runSavePriceDiscount(form));
}

async function runSaveBackups(form: FormData) {
  await requirePlatformAdmin();
  const s = await backupSettings();
  const f = String(form.get("frequency"));
  const frequency: BackupFrequency = f === "DAILY" || f === "MONTHLY" ? f : "WEEKLY";
  const password = String(form.get("password") ?? "");
  if (password && password.length < 8) fail("Passwords need at least 8 characters.");
  if (!password && !s.password) fail("Choose the backup password.");
  const port = String(form.get("smtpPort") ?? "").trim();
  const smtpPort = port ? Number(latinDigits(port)) : null;
  if (smtpPort != null && (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535)) fail("The mail server's port is a number from 1 to 65535.");
  const smtpPassword = String(form.get("smtpPassword") ?? "");
  await db.backupSettings.update({
    where: { id: 1 },
    data: {
      email: readEmail(form.get("email")),
      frequency,
      ...(password ? { password: seal(password) } : {}),
      smtpHost: String(form.get("smtpHost") ?? "").trim() || null,
      smtpPort,
      smtpUser: String(form.get("smtpUser") ?? "").trim() || null,
      ...(smtpPassword ? { smtpPassword: seal(smtpPassword) } : {}),
      smtpFrom: readEmail(form.get("smtpFrom")),
    },
  });
  revalidatePath("/platform");
  done("The backup settings are saved.");
}

async function runSendBackups() {
  await requirePlatformAdmin();
  const s = await backupSettings();
  if (!s.smtpHost || !s.smtpFrom) fail("Fill in the mail server and the sender's email first.");
  if (!s.email && !(await db.organization.count({ where: { backupEmail: { not: null } } }))) fail("Enter an email to send the backup to.");
  const r = await sendBackups(true);
  revalidatePath("/platform");
  if (!r.sent) fail("The backup could not be sent: {error}", { error: r.error ?? "" });
  done(r.error ? "Backups sent: {n}. Some could not be sent; see the backup settings." : "Backups sent: {n}.", { n: r.sent });
}

export async function saveBackups(form: FormData) {
  return runForm(form, "/platform", () => runSaveBackups(form));
}

export async function sendBackupsNow(form: FormData) {
  return runForm(form, "/platform", () => runSendBackups());
}
