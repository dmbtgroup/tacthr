import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { companyLangs, type Lang } from "./i18n";
import { MAX_SCORE, MIN_SCORE } from "./calc";
import { factorsFor, recompute } from "./evaluations";
import { msg } from "./i18n/message";

const LANG_NAMES_EN: Record<Lang, string> = { en: "English", fr: "French", ar: "Arabic" };

type Tx = Prisma.TransactionClient;

/** The AI's score sheet sits after the supervisor and the two other scorers. */
export const AI_SLOT = 4;

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** A new secret: the company's code ("rasad_…") or a connector's token. */
export function newSecret(prefix = "rasad_") {
  return prefix + randomBytes(24).toString("base64url");
}

export type AiAccess = { aiId: string; orgId: string; name: string };

/** The company's AI behind a code (used as a key) or a connector's token; null when neither is valid. */
export async function aiFromBearer(secret: string | null | undefined): Promise<AiAccess | null> {
  if (!secret) return null;
  const hash = sha256(secret);
  const ai =
    (await db.aiScorer.findUnique({ where: { codeHash: hash } })) ??
    (await db.aiToken.findUnique({ where: { tokenHash: hash }, include: { aiScorer: true } }))?.aiScorer;
  if (!ai) return null;
  const org = await db.organization.findUnique({ where: { id: ai.organizationId }, select: { active: true } });
  if (!org?.active) return null;
  await db.aiScorer.update({ where: { id: ai.id }, data: { lastUsedAt: new Date() } });
  return { aiId: ai.id, orgId: ai.organizationId, name: ai.name };
}

export async function aiLog(aiId: string, action: string, detail?: string) {
  await db.aiLog.create({ data: { aiScorerId: aiId, action, detail: detail?.slice(0, 2000) } });
}

/** Whether HR lets the AI score this person: on for the company, the department and the person. */
const aiScoredWhere = { aiOff: false, OR: [{ departmentId: null }, { department: { aiOff: false } }] } satisfies Prisma.EmployeeWhereInput;

/** The personnel ID the AI knows a person by: the personnel number, or RASAD's own ID when there is none. */
const personnelId = (e: { id: string; code: string | null }) => e.code || e.id;

export class AiError extends Error {}

async function openPeriod(orgId: string, periodId: string) {
  const p = await db.period.findFirst({ where: { id: periodId, organizationId: orgId, closed: false } });
  if (!p) throw new AiError("No open period with this period_id.");
  return p;
}

/** The company's open periods. */
export async function aiPeriods(a: AiAccess) {
  const periods = await db.period.findMany({ where: { organizationId: a.orgId, closed: false }, orderBy: { start: "asc" } });
  return periods.map((p) => ({
    period_id: p.id,
    year: p.year,
    frequency: p.frequency,
    index: p.index,
    start: p.start.toISOString().slice(0, 10),
    end: p.end.toISOString().slice(0, 10),
    deadline: p.deadline.toISOString().slice(0, 10),
  }));
}

/** The people of a period the AI scores: name, personnel ID and the factors that apply to them. */
export async function aiPeople(a: AiAccess, periodId: string) {
  await openPeriod(a.orgId, periodId);
  const org = await db.organization.findUnique({ where: { id: a.orgId }, select: { aiScoring: true } });
  if (!org?.aiScoring) return [];
  const evs = await db.evaluation.findMany({
    where: { periodId, employee: aiScoredWhere },
    select: {
      employee: { select: { id: true, code: true, firstName: true, lastName: true, departmentId: true, jobTitle: true } },
      sheets: { where: { slot: AI_SLOT }, select: { completedAt: true } },
    },
    orderBy: [{ employee: { lastName: "asc" } }, { employee: { firstName: "asc" } }],
  });
  const factors = await db.periodIndicator.findMany({ where: { periodId, weight: { gt: 0 } }, orderBy: [{ kind: "asc" }, { position: "asc" }] });
  return evs.map((e) => ({
    personnel_id: personnelId(e.employee),
    name: `${e.employee.firstName} ${e.employee.lastName}`,
    scored: !!e.sheets[0]?.completedAt,
    factor_ids: factorsFor(factors, e.employee).map((f) => f.id),
  }));
}

/** The factors of a period that count (weight above 0); some effectiveness factors are only for some people. */
export async function aiFactors(a: AiAccess, periodId: string) {
  await openPeriod(a.orgId, periodId);
  const fs = await db.periodIndicator.findMany({ where: { periodId, weight: { gt: 0 } }, orderBy: [{ kind: "asc" }, { position: "asc" }] });
  return fs.map((f) => ({
    factor_id: f.id,
    group: f.kind === "EFFICIENCY" ? "efficiency" : "effectiveness",
    name: f.name,
    description: f.description,
    weight: f.weight,
    for_everyone: !f.deptIds.length && !f.jobTitles.length,
  }));
}

export type AiScoreInput = { factor_id: string; score: number; reason: string };

/** Saves the AI's scores for one person: every factor that counts for them, 1–5, each with a reason. Sending again replaces them. */
export async function aiSubmit(a: AiAccess, periodId: string, pid: string, scores: AiScoreInput[]) {
  await openPeriod(a.orgId, periodId);
  const org = await db.organization.findUnique({ where: { id: a.orgId }, select: { aiScoring: true } });
  const ev = await db.evaluation.findFirst({
    where: { periodId, employee: { organizationId: a.orgId, OR: [{ code: pid }, { id: pid }] } },
    include: { employee: { include: { department: true } } },
  });
  if (!ev) throw new AiError("Nobody with this personnel_id in the period.");
  if (!org?.aiScoring || ev.employee.aiOff || ev.employee.department?.aiOff) throw new AiError("This person is not scored by the AI.");
  const factors = factorsFor(await db.periodIndicator.findMany({ where: { periodId, weight: { gt: 0 } } }), ev.employee);
  if (!Array.isArray(scores)) throw new AiError("scores must be a list.");
  const given = new Map<string, AiScoreInput>();
  for (const s of scores) {
    if (!factors.some((f) => f.id === s?.factor_id)) throw new AiError(`Unknown factor_id for this person: ${s?.factor_id}`);
    if (!Number.isInteger(s.score) || s.score < MIN_SCORE || s.score > MAX_SCORE) throw new AiError(`Scores are whole numbers from ${MIN_SCORE} to ${MAX_SCORE}.`);
    if (typeof s.reason !== "string" || !s.reason.trim()) throw new AiError("Every score needs a reason.");
    given.set(s.factor_id, s);
  }
  const missing = factors.filter((f) => !given.has(f.id));
  if (missing.length) throw new AiError(`Score every factor; missing: ${missing.map((f) => f.id).join(", ")}`);
  await db.$transaction(
    async (tx) => {
      const sheet =
        (await tx.scoreSheet.findUnique({ where: { evaluationId_slot: { evaluationId: ev.id, slot: AI_SLOT } } })) ??
        (await tx.scoreSheet.create({ data: { evaluationId: ev.id, slot: AI_SLOT } }));
      await tx.sheetScore.deleteMany({ where: { sheetId: sheet.id } });
      await tx.sheetScore.createMany({
        data: [...given.values()].map((s) => ({ sheetId: sheet.id, indicatorId: s.factor_id, score: s.score, reason: s.reason.trim().slice(0, 1000) })),
      });
      await tx.scoreSheet.update({ where: { id: sheet.id }, data: { completedAt: new Date() } });
      await recompute(tx, ev.id);
    },
    { timeout: 30_000 },
  );
  await aiLog(a.aiId, "submit_scores", `${periodId} ${pid}`);
  return { saved: true, personnel_id: pid, factors: given.size };
}

/**
 * Removes the AI's scores in open periods from people HR no longer lets it score, and recomputes their
 * results. With no list, everyone the switches now leave out.
 */
export async function removeAiScores(tx: Tx, orgId: string) {
  const org = await tx.organization.findUniqueOrThrow({ where: { id: orgId }, select: { aiScoring: true } });
  const sheets = await tx.scoreSheet.findMany({
    where: {
      slot: AI_SLOT,
      evaluation: {
        period: { organizationId: orgId, closed: false },
        ...(org.aiScoring ? { employee: { NOT: aiScoredWhere } } : {}),
      },
    },
    select: { id: true, evaluationId: true },
  });
  if (!sheets.length) return;
  await tx.scoreSheet.deleteMany({ where: { id: { in: sheets.map((s) => s.id) } } });
  for (const id of new Set(sheets.map((s) => s.evaluationId))) await recompute(tx, id);
}

const group = (k: "EFFICIENCY" | "EFFECTIVENESS") => (k === "EFFICIENCY" ? "efficiency" : "effectiveness");

/** Most suggestions waiting for HR at once. */
export const MAX_PENDING_SUGGESTIONS = 40;
export const MAX_SUGGESTED_WEIGHT = 10;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The language the AI writes its reasons, titles and descriptions in: the company's first one. */
export async function aiLanguage(a: AiAccess) {
  const org = await db.organization.findUniqueOrThrow({ where: { id: a.orgId }, select: { languages: true } });
  return LANG_NAMES_EN[companyLangs(org.languages)[0]];
}

/** The company's evaluation mode, its factors, and the AI's suggestions waiting for HR or turned down. */
export async function aiCompanyFactors(a: AiAccess) {
  const org = await db.organization.findUniqueOrThrow({ where: { id: a.orgId }, select: { mode: true } });
  const [factors, suggestions] = await Promise.all([
    db.indicator.findMany({ where: { organizationId: a.orgId }, orderBy: [{ kind: "asc" }, { position: "asc" }] }),
    db.aiSuggestion.findMany({ where: { organizationId: a.orgId, status: { in: ["PENDING", "REJECTED"] } }, orderBy: { createdAt: "asc" } }),
  ]);
  const s = (st: string) =>
    suggestions.filter((x) => x.status === st).map((x) => ({ group: group(x.kind), name: x.name, description: x.description, weight: x.weight }));
  return {
    mode: org.mode === "AI" ? "ai" : org.mode === "OWN" ? "custom" : "standard",
    factors: factors.map((f) => ({ group: group(f.kind), name: f.name, description: f.description, weight: f.weight, standard: f.locked, from_ai: f.fromAi, for_everyone: !f.deptIds.length && !f.jobTitles.length })),
    waiting_for_hr: s("PENDING"),
    turned_down: s("REJECTED"),
  };
}

export type AiSuggestionInput = { group: string; name: string; description?: string; weight: number; reason: string };

/** Factors the AI suggests to the company; each waits for HR to accept or reject it. */
export async function aiSuggest(a: AiAccess, list: AiSuggestionInput[]) {
  if (!Array.isArray(list) || !list.length) throw new AiError("factors must be a non-empty list.");
  const [factors, existing] = await Promise.all([
    db.indicator.findMany({ where: { organizationId: a.orgId }, select: { kind: true, name: true } }),
    db.aiSuggestion.findMany({ where: { organizationId: a.orgId, status: { in: ["PENDING", "REJECTED"] } }, select: { kind: true, name: true, status: true } }),
  ]);
  const pending = existing.filter((x) => x.status === "PENDING").length;
  if (pending + list.length > MAX_PENDING_SUGGESTIONS)
    throw new AiError(`At most ${MAX_PENDING_SUGGESTIONS} suggestions can wait for HR; ${pending} are waiting.`);
  const rows: { kind: "EFFICIENCY" | "EFFECTIVENESS"; name: string; description: string | null; weight: number; reason: string }[] = [];
  for (const x of list) {
    const kind = x?.group === "efficiency" ? "EFFICIENCY" : x?.group === "effectiveness" ? "EFFECTIVENESS" : null;
    if (!kind) throw new AiError('group is "efficiency" or "effectiveness".');
    const name = typeof x.name === "string" ? x.name.trim() : "";
    if (!name || name.length > 120) throw new AiError("Every factor needs a name of up to 120 characters.");
    if (!Number.isInteger(x.weight) || x.weight < 1 || x.weight > MAX_SUGGESTED_WEIGHT) throw new AiError(`Weights are whole numbers from 1 to ${MAX_SUGGESTED_WEIGHT}.`);
    if (typeof x.reason !== "string" || !x.reason.trim()) throw new AiError("Every suggestion needs a reason.");
    const clash = [...factors, ...existing, ...rows].find((f) => f.kind === kind && sameName(f.name, name));
    if (clash) {
      const why = "status" in clash ? (clash.status === "PENDING" ? "is already waiting for HR" : "was turned down by HR") : "is already a factor";
      throw new AiError(`"${name}" ${why}.`);
    }
    const description = typeof x.description === "string" && x.description.trim() ? x.description.trim().slice(0, 500) : null;
    rows.push({ kind, name, description, weight: x.weight, reason: x.reason.trim().slice(0, 1000) });
  }
  const first = await db.$transaction(async (tx) => {
    let id = "";
    for (const r of rows) {
      const s = await tx.aiSuggestion.create({ data: { organizationId: a.orgId, ...r } });
      id ||= s.id;
    }
    const managers = await tx.user.findMany({ where: { organizationId: a.orgId, role: { in: ["HR", "CEO"] }, active: true }, select: { id: true } });
    await tx.notification.createMany({
      data: managers.map((u) => ({
        organizationId: a.orgId,
        userId: u.id,
        key: `ai-suggest:${id}`,
        message: msg("The AI suggested {count} new factors.", { count: rows.length }),
        link: "/factors",
      })),
      skipDuplicates: true,
    });
    return id;
  });
  await aiLog(a.aiId, "suggest_factors", `${rows.length} ${first}`);
  return { sent: rows.length, waiting_for_hr: pending + rows.length };
}
