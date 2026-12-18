import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { configure, TextReader, TextWriter, Uint8ArrayReader, Uint8ArrayWriter, ZipReader, ZipWriter } from "@zip.js/zip.js";
import nodemailer from "nodemailer";
import type { BackupFrequency, Prisma } from "@prisma/client";
import { db } from "./db";
import { failWith, FormError } from "./form";
import { makeT } from "./i18n";
import { appName } from "./brand";

/** The language of the backup emails. */
const MAIL_LANG = "en";
/** Marks a file as this app's backup. */
const FORMAT = "tacthr-backup";
const VERSION = 1;

// Node has no Web Workers: zip and unzip in the request itself.
configure({ useWebWorkers: false });

// ---- Secrets kept in the database (the zip password, the mail password) ----

function sealKey() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET must be set");
  return createHash("sha256").update(`${s}:backup`).digest();
}

/** Encrypts a secret before it is stored (AES-256-GCM). */
export function seal(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", sealKey(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return `v1:${Buffer.concat([iv, c.getAuthTag(), body]).toString("base64")}`;
}

/** A stored secret, readable again; null when it can't be read (e.g. SESSION_SECRET changed). */
export function unseal(stored: string | null | undefined): string | null {
  if (!stored?.startsWith("v1:")) return null;
  try {
    const raw = Buffer.from(stored.slice(3), "base64");
    const d = createDecipheriv("aes-256-gcm", sealKey(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export async function backupSettings() {
  return (await db.backupSettings.findUnique({ where: { id: 1 } })) ?? (await db.backupSettings.create({ data: { id: 1 } }));
}

// ---- What a backup holds ----

/** Every row of one company. Sign-ins keep their hashed passwords (never readable ones) so a restore works. */
export async function companyData(organizationId: string) {
  const inCompany = { organizationId };
  const inPeriods = { period: inCompany };
  const [organization, users, departments, employees, indicators, periods, periodIndicators, evaluations, scoreSheets, sheetScores, alerts, notifications, aiSuggestions, aiScorer, aiLogs] =
    await Promise.all([
      db.organization.findUniqueOrThrow({ where: { id: organizationId } }),
      db.user.findMany({ where: inCompany }),
      db.department.findMany({ where: inCompany }),
      db.employee.findMany({ where: inCompany }),
      db.indicator.findMany({ where: inCompany }),
      db.period.findMany({ where: inCompany }),
      db.periodIndicator.findMany({ where: inPeriods }),
      db.evaluation.findMany({ where: inPeriods }),
      db.scoreSheet.findMany({ where: { evaluation: inPeriods } }),
      db.sheetScore.findMany({ where: { sheet: { evaluation: inPeriods } } }),
      db.alert.findMany({ where: inCompany }),
      db.notification.findMany({ where: inCompany }),
      db.aiSuggestion.findMany({ where: inCompany }),
      db.aiScorer.findUnique({ where: inCompany }),
      db.aiLog.findMany({ where: { aiScorer: inCompany } }),
    ]);
  return { organization, users, departments, employees, indicators, periods, periodIndicators, evaluations, scoreSheets, sheetScores, alerts, notifications, aiSuggestions, aiScorer, aiLogs };
}

export type CompanyData = Awaited<ReturnType<typeof companyData>>;

type Backup = {
  format: typeof FORMAT;
  version: number;
  createdAt: string;
  companies: CompanyData[];
  /** Only in a whole-platform backup. */
  platform?: Awaited<ReturnType<typeof platformData>>;
};

async function platformData() {
  const [admins, priceBands, priceSettings, aiClients] = await Promise.all([
    db.user.findMany({ where: { organizationId: null } }),
    db.priceBand.findMany(),
    db.priceSettings.findMany(),
    db.aiClient.findMany(),
  ]);
  return { admins, priceBands, priceSettings, aiClients };
}

/** The whole platform, or one company. */
export async function buildBackup(organizationId?: string): Promise<Backup> {
  const ids = organizationId ? [organizationId] : (await db.organization.findMany({ select: { id: true }, orderBy: { name: "asc" } })).map((o) => o.id);
  const companies: CompanyData[] = [];
  for (const id of ids) companies.push(await companyData(id));
  return {
    format: FORMAT,
    version: VERSION,
    createdAt: new Date().toISOString(),
    companies,
    ...(organizationId ? {} : { platform: await platformData() }),
  };
}

/** The file name, e.g. tacthr-backup-homeco-2026-12-18.zip. */
export function backupName(slug: string | null) {
  return `${FORMAT}-${slug ?? "platform"}-${new Date().toISOString().slice(0, 10)}`;
}

/** The backup as a zip locked with the password (AES-256). */
export async function zipBackup(backup: Backup, name: string, password: string) {
  const zip = new ZipWriter(new Uint8ArrayWriter(), { password, encryptionStrength: 3 });
  await zip.add(`${name}.json`, new TextReader(JSON.stringify(backup)));
  return zip.close();
}

/** The backup inside a zip; a wrong password or another kind of file is refused. */
export async function readBackup(bytes: Uint8Array, password: string): Promise<Backup> {
  let text: string;
  try {
    const zip = new ZipReader(new Uint8ArrayReader(bytes));
    const entry = (await zip.getEntries()).find((e) => !e.directory && e.filename.endsWith(".json"));
    if (!entry || entry.directory) failWith("This isn't a backup file.");
    text = await entry.getData(new TextWriter(), { password });
    await zip.close();
  } catch (e) {
    if (e instanceof FormError) throw e;
    if (e instanceof Error && /password/i.test(e.message)) failWith("The password is wrong.");
    failWith("This isn't a backup file.");
  }
  let data: Backup;
  try {
    data = JSON.parse(text!);
  } catch {
    failWith("This isn't a backup file.");
  }
  if (data!.format !== FORMAT || !Array.isArray(data!.companies)) failWith("This isn't a backup file.");
  if (data!.version > VERSION) failWith("This backup was made by a newer version of the app.");
  return data!;
}

// ---- Restore ----

type Tx = Prisma.TransactionClient;

/**
 * Puts one company back as it was in the backup: the company with the same id is replaced (all its rows
 * deleted first), or created again if it is gone. Everything happens at once or not at all.
 */
export async function restoreCompany(c: CompanyData) {
  const o = c.organization;
  const clash = await db.organization.findFirst({ where: { slug: o.slug, NOT: { id: o.id } }, select: { name: true } });
  if (clash) failWith("Another company, {name}, uses the short name {slug}. Change its short name first.", { name: clash.name, slug: o.slug });
  await db.$transaction(
    async (tx: Tx) => {
      await tx.organization.deleteMany({ where: { id: o.id } });
      await tx.organization.create({ data: o });
      const many = async <T>(rows: T[], create: (data: T[]) => Promise<unknown>) => {
        for (let i = 0; i < rows.length; i += 1000) await create(rows.slice(i, i + 1000));
      };
      await many(c.departments, (data) => tx.department.createMany({ data }));
      // Staff first without their supervisors and scorers, who are staff too; then the links.
      await many(c.employees, (data) => tx.employee.createMany({ data: data.map((e) => ({ ...e, managerId: null, scorer2Id: null, scorer3Id: null })) }));
      for (const e of c.employees)
        if (e.managerId || e.scorer2Id || e.scorer3Id)
          await tx.employee.update({ where: { id: e.id }, data: { managerId: e.managerId, scorer2Id: e.scorer2Id, scorer3Id: e.scorer3Id } });
      await many(c.users, (data) => tx.user.createMany({ data }));
      await many(c.indicators, (data) => tx.indicator.createMany({ data }));
      await many(c.periods, (data) => tx.period.createMany({ data }));
      await many(c.periodIndicators, (data) => tx.periodIndicator.createMany({ data }));
      await many(c.evaluations, (data) => tx.evaluation.createMany({ data }));
      await many(c.scoreSheets, (data) => tx.scoreSheet.createMany({ data }));
      await many(c.sheetScores, (data) => tx.sheetScore.createMany({ data }));
      await many(c.alerts, (data) => tx.alert.createMany({ data }));
      await many(c.notifications, (data) => tx.notification.createMany({ data }));
      await many(c.aiSuggestions, (data) => tx.aiSuggestion.createMany({ data }));
      // The AI scorer comes back unless its code now belongs to another company.
      if (c.aiScorer && !(await tx.aiScorer.findUnique({ where: { codeHash: c.aiScorer.codeHash }, select: { id: true } }))) {
        await tx.aiScorer.create({ data: c.aiScorer });
        await many(c.aiLogs, (data) => tx.aiLog.createMany({ data }));
      }
    },
    { timeout: 300_000, maxWait: 20_000 },
  );
}

// ---- Sending by email ----

const DUE_HOURS: Record<BackupFrequency, number> = { DAILY: 20, WEEKLY: 6 * 24 + 20, MONTHLY: 27 * 24 };

/** Whether the mail details are complete enough to send. */
export function canSend(s: Awaited<ReturnType<typeof backupSettings>>) {
  return !!(s.smtpHost && s.smtpFrom && unseal(s.password));
}

/**
 * Emails the backups: the whole platform to the platform's email, and each company with its own backup
 * email its own data. Without `force`, only when the schedule says one is due.
 */
export async function sendBackups(force = false): Promise<{ sent: number; error?: string }> {
  const s = await backupSettings();
  const password = unseal(s.password);
  if (!s.smtpHost || !s.smtpFrom || !password) return { sent: 0, error: "mail not set up" };
  if (!force && s.lastSentAt && Date.now() - s.lastSentAt.getTime() < DUE_HOURS[s.frequency] * 3600_000) return { sent: 0 };
  const companies = await db.organization.findMany({ where: { backupEmail: { not: null } }, select: { id: true, slug: true, backupEmail: true } });
  if (!s.email && !companies.length) return { sent: 0, error: "no email to send to" };

  const t = makeT(MAIL_LANG);
  const mail = nodemailer.createTransport({
    host: s.smtpHost,
    port: s.smtpPort ?? 587,
    secure: (s.smtpPort ?? 587) === 465,
    auth: s.smtpUser ? { user: s.smtpUser, pass: unseal(s.smtpPassword) ?? "" } : undefined,
  });
  const send = async (to: string, slug: string | null, organizationId?: string) => {
    const name = backupName(slug);
    const zip = await zipBackup(await buildBackup(organizationId), name, password);
    await mail.sendMail({
      from: s.smtpFrom!,
      to,
      subject: t("{app} backup: {what}", { app: appName(MAIL_LANG), what: slug ?? t("whole platform") }),
      text: t("The backup is attached. Open it with the backup password set in Platform admin."),
      attachments: [{ filename: `${name}.zip`, content: Buffer.from(zip) }],
    });
  };
  let sent = 0;
  const failed: string[] = [];
  if (s.email) await send(s.email, null).then(() => sent++, (e) => failed.push(`${s.email}: ${e instanceof Error ? e.message : e}`));
  for (const c of companies) await send(c.backupEmail!, c.slug, c.id).then(() => sent++, (e) => failed.push(`${c.backupEmail}: ${e instanceof Error ? e.message : e}`));
  const error = failed.length ? failed.join("\n").slice(0, 1000) : undefined;
  await db.backupSettings.update({ where: { id: 1 }, data: { lastSentAt: sent ? new Date() : s.lastSentAt, lastError: error ?? null } });
  return { sent, error };
}
