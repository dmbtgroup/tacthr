import "server-only";
import type { Frequency, Prisma } from "@prisma/client";
import { db } from "./db";
import { appliesTo, averageScores, eligible, result, sheetComplete, twoLowInARow, type Factor, type Placed } from "./calc";
import { graceDays, periodDeadline, periodRange, today } from "./dates";
import type { OrgUser } from "./auth";
import { notifyTwoLow } from "./notify";

type Tx = Prisma.TransactionClient;

/** Problems that stop a period from opening: a group with no weighted factor. Returns message keys. */
export async function factorProblems(orgId: string) {
  const factors = await db.indicator.findMany({ where: { organizationId: orgId } });
  const problems: { key: string; vars?: Record<string, string | number> }[] = [];
  if (!factors.some((f) => f.kind === "EFFICIENCY" && f.weight > 0)) problems.push({ key: "Give at least one efficiency factor a weight." });
  if (!factors.some((f) => f.kind === "EFFECTIVENESS" && f.weight > 0)) problems.push({ key: "Give at least one effectiveness factor a weight." });
  return problems;
}

type Staff = { id: string; managerId: string | null; scorer2Id: string | null; scorer3Id: string | null };

/** A person's scorers by slot: 1 the supervisor, 2 and 3 the others. Nobody scores themselves or twice. */
export function scorersOf(p: Staff): { slot: number; scorerId: string }[] {
  const out: { slot: number; scorerId: string }[] = [];
  const seen = new Set<string>([p.id]);
  [p.managerId, p.scorer2Id, p.scorer3Id].forEach((id, i) => {
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push({ slot: i + 1, scorerId: id });
    }
  });
  return out;
}

/** Adds an evaluation, with a score sheet for each scorer, for every active, eligible person with a scorer not yet in the period. */
export async function addEligible(tx: Tx, periodId: string) {
  const period = await tx.period.findUniqueOrThrow({ where: { id: periodId }, include: { evaluations: { select: { employeeId: true } } } });
  const have = new Set(period.evaluations.map((e) => e.employeeId));
  const staff = await tx.employee.findMany({ where: { organizationId: period.organizationId, active: true } });
  // Someone with no supervisor or scorer (the CEO, say) has nobody to score them.
  const add = staff.filter((e) => !have.has(e.id) && eligible(e.startDate, e.fullTime, period.end) && scorersOf(e).length > 0);
  for (const e of add) {
    await tx.evaluation.create({ data: { periodId, employeeId: e.id, sheets: { create: scorersOf(e) } } });
  }
  return add.length;
}

/**
 * Brings the open periods' score sheets in line with the staff records after a scorer changes. Sheets
 * already completed stay; an unfinished sheet moves to the new scorer or goes.
 */
export async function syncSheets(tx: Tx, orgId: string, employeeIds?: string[]) {
  const evs = await tx.evaluation.findMany({
    where: { final: false, period: { organizationId: orgId, closed: false }, ...(employeeIds ? { employeeId: { in: employeeIds } } : {}) },
    include: { sheets: true, employee: true },
  });
  for (const ev of evs) {
    const want = scorersOf(ev.employee);
    for (const s of ev.sheets) {
      // Completed sheets stay; so does the AI's, which has no staff scorer.
      if (s.completedAt || !s.scorerId) continue;
      const w = want.find((x) => x.slot === s.slot);
      if (!w) await tx.scoreSheet.delete({ where: { id: s.id } });
      else if (w.scorerId !== s.scorerId) {
        await tx.sheetScore.deleteMany({ where: { sheetId: s.id } });
        await tx.scoreSheet.update({ where: { id: s.id }, data: { scorerId: w.scorerId, notes: null } });
      }
    }
    for (const w of want) {
      if (!ev.sheets.some((s) => s.slot === w.slot)) await tx.scoreSheet.create({ data: { evaluationId: ev.id, ...w } });
    }
  }
}

/** The periods a company can open now: ended, or ending within 20 days (10 for monthly), and not yet opened. */
export function periodChoices(frequency: Frequency, year: number, opened: Set<string>) {
  const per = { YEARLY: 1, HALF: 2, QUARTER: 4, MONTH: 12 }[frequency];
  const now = today();
  const out: { year: number; index: number }[] = [];
  for (const y of [year, year - 1])
    for (let i = per; i >= 1; i--)
      if (opensFrom(periodRange(y, frequency, i).end, frequency) <= now && !opened.has(`${y}-${frequency}-${i}`)) out.push({ year: y, index: i });
  return out;
}

/** The first day a period can be opened: 20 days before its end (10 for monthly). */
export function opensFrom(end: Date, frequency: Frequency) {
  const d = new Date(end);
  d.setUTCDate(d.getUTCDate() - graceDays(frequency));
  return d;
}

/** Opens a period: copies the company's factors (open periods follow later changes) and adds everyone eligible. */
export async function openPeriod(orgId: string, year: number, index: number) {
  const org = await db.organization.findUniqueOrThrow({ where: { id: orgId } });
  const factors = await db.indicator.findMany({ where: { organizationId: orgId }, orderBy: { position: "asc" } });
  const { start, end } = periodRange(year, org.frequency, index);
  return db.$transaction(
    async (tx) => {
      const period = await tx.period.create({
        data: {
          organizationId: orgId,
          year,
          frequency: org.frequency,
          index,
          start,
          end,
          efficiencyShare: org.efficiencyShare,
          deadline: periodDeadline(end, org.frequency),
        },
      });
      await tx.periodIndicator.createMany({
        data: factors.map((f) => ({ periodId: period.id, sourceId: f.id, kind: f.kind, name: f.name, description: f.description, weight: f.weight, position: f.position, deptIds: f.deptIds, jobTitles: f.jobTitles })),
      });
      await addEligible(tx, period.id);
      return period;
    },
    { timeout: 60_000 },
  );
}

/** A closed period can be reopened by the company for one month after closing; later only by the system administrator. */
export function reopenable(p: { closed: boolean; closedAt: Date | null }, user: { viewing: boolean }) {
  if (!p.closed || user.viewing || !p.closedAt) return true;
  const until = new Date(p.closedAt);
  until.setUTCMonth(until.getUTCMonth() + 1);
  return new Date() <= until;
}

/**
 * Brings the open periods' factors in line with the company's after a factor changes: names, weights and
 * order follow, deleted factors go with their scores, and new ones are added. A completed score sheet that
 * now misses a weighted factor goes back to its scorer, and every result is recomputed.
 */
export async function syncPeriodFactors(tx: Tx, orgId: string) {
  const factors = await tx.indicator.findMany({ where: { organizationId: orgId } });
  const periods = await tx.period.findMany({ where: { organizationId: orgId, closed: false }, include: { indicators: true } });
  for (const period of periods) {
    // Factors copied before periods remembered their source: match them by name, then by place in the list.
    const taken = new Set(period.indicators.map((pi) => pi.sourceId).filter((id) => id && factors.some((f) => f.id === id)));
    for (const match of [
      (pi: (typeof period.indicators)[number], f: (typeof factors)[number]) => f.kind === pi.kind && f.name === pi.name,
      (pi: (typeof period.indicators)[number], f: (typeof factors)[number]) => f.kind === pi.kind && f.position === pi.position,
    ])
      for (const pi of period.indicators) {
        if (pi.sourceId) continue;
        const f = factors.find((x) => !taken.has(x.id) && match(pi, x));
        if (f) {
          pi.sourceId = f.id;
          taken.add(f.id);
        }
      }
    const linked = new Set<string>();
    for (const pi of period.indicators) {
      const f = factors.find((x) => x.id === pi.sourceId);
      if (!f) {
        await tx.periodIndicator.delete({ where: { id: pi.id } });
        continue;
      }
      linked.add(f.id);
      await tx.periodIndicator.update({
        where: { id: pi.id },
        data: { sourceId: f.id, name: f.name, description: f.description, weight: f.weight, position: f.position, kind: f.kind, deptIds: f.deptIds, jobTitles: f.jobTitles },
      });
    }
    const added = factors.filter((f) => !linked.has(f.id));
    if (added.length)
      await tx.periodIndicator.createMany({
        data: added.map((f) => ({ periodId: period.id, sourceId: f.id, kind: f.kind, name: f.name, description: f.description, weight: f.weight, position: f.position, deptIds: f.deptIds, jobTitles: f.jobTitles })),
      });
    const current = await tx.periodIndicator.findMany({ where: { periodId: period.id } });
    const evs = await tx.evaluation.findMany({ where: { periodId: period.id }, include: { sheets: { include: { scores: true } }, employee: true } });
    for (const ev of evs) {
      const mine = sheetFactors(current, ev.employee);
      for (const sh of ev.sheets) {
        if (sh.completedAt && !sheetComplete(mine, new Map(sh.scores.map((x) => [x.indicatorId, x.score]))))
          await tx.scoreSheet.update({ where: { id: sh.id }, data: { completedAt: null } });
      }
      await recompute(tx, ev.id);
    }
  }
}

/**
 * Recomputes an evaluation from its completed score sheets (each factor the average of the scorers) and
 * makes it final once the supervisor has completed and the others have too, or the deadline has passed.
 */
export async function recompute(tx: Tx, evaluationId: string) {
  const ev = await tx.evaluation.findUniqueOrThrow({
    where: { id: evaluationId },
    include: { sheets: { include: { scores: true } }, period: { include: { indicators: true } }, employee: true },
  });
  const factors = sheetFactors(ev.period.indicators, ev.employee);
  const done = ev.sheets.filter((s) => s.completedAt);
  const avg = averageScores(
    done.map((s) => new Map(s.scores.map((x) => [x.indicatorId, x.score]))),
    factors.map((f) => f.id),
  );
  const r = done.length ? result(factors, avg, ev.period.efficiencyShare) : null;
  // The AI's sheet (no staff scorer) counts in the average, but nobody waits for it.
  const people = ev.sheets.filter((s) => s.scorerId);
  const supervisor = people.find((s) => s.slot === 1);
  const leadDone = supervisor ? !!supervisor.completedAt : people.some((s) => s.completedAt);
  const allDone = people.length > 0 && people.every((s) => s.completedAt);
  const final = !!r && r.total != null && leadDone && (allDone || ev.period.deadline < today());
  const updated = await tx.evaluation.update({
    where: { id: evaluationId },
    data: {
      efficiencyPoints: r?.efficiency.points ?? null,
      efficiencyMax: r?.efficiency.max ?? null,
      efficiency: r?.efficiency.pct ?? null,
      effectivenessPoints: r?.effectiveness.points ?? null,
      effectivenessMax: r?.effectiveness.max ?? null,
      effectiveness: r?.effectiveness.pct ?? null,
      total: r?.total ?? null,
      final,
      finalizedAt: final ? (ev.finalizedAt ?? new Date()) : null,
    },
  });
  if (final && !ev.final) await checkTwoLow(tx, evaluationId);
  return updated;
}

/** Past the deadline, evaluations whose supervisor has completed become final without the other scorers. */
export async function finalizeDue(orgId: string) {
  const due = await db.evaluation.findMany({
    where: { final: false, period: { organizationId: orgId, deadline: { lt: today() } }, sheets: { some: { completedAt: { not: null } } } },
    select: { id: true },
  });
  for (const e of due) await db.$transaction((tx) => recompute(tx, e.id));
}

type PeriodFactor = { id: string; kind: "EFFICIENCY" | "EFFECTIVENESS"; weight: number; deptIds?: string[]; jobTitles?: string[] };

/** The factors as the calculation needs them; given a person, only those that apply to them. */
export function sheetFactors(indicators: PeriodFactor[], person?: Placed): Factor[] {
  return indicators.filter((f) => !person || appliesTo(f, person)).map((f) => ({ id: f.id, kind: f.kind, weight: f.weight }));
}

/** The period's factors that apply to a person, in the order given. */
export function factorsFor<T extends PeriodFactor>(indicators: T[], person: Placed): T[] {
  return indicators.filter((f) => appliesTo(f, person));
}

/** Recomputes people's open evaluations after their department or job title changes. */
export async function recomputeOpen(tx: Tx, orgId: string, employeeIds: string[]) {
  const evs = await tx.evaluation.findMany({
    where: { employeeId: { in: employeeIds }, period: { organizationId: orgId, closed: false } },
    include: { sheets: { include: { scores: true } }, period: { include: { indicators: true } }, employee: true },
  });
  for (const ev of evs) {
    const mine = sheetFactors(ev.period.indicators, ev.employee);
    for (const sh of ev.sheets) {
      if (sh.completedAt && !sheetComplete(mine, new Map(sh.scores.map((x) => [x.indicatorId, x.score]))))
        await tx.scoreSheet.update({ where: { id: sh.id }, data: { completedAt: null } });
    }
    await recompute(tx, ev.id);
  }
}

/** Everyone below a person in the supervisor chain. */
export async function teamOf(orgId: string, employeeId: string | null): Promise<Set<string>> {
  const team = new Set<string>();
  if (!employeeId) return team;
  const all = await db.employee.findMany({ where: { organizationId: orgId }, select: { id: true, managerId: true } });
  let frontier = [employeeId];
  while (frontier.length) {
    const next = all.filter((e) => e.managerId && frontier.includes(e.managerId) && !team.has(e.id)).map((e) => e.id);
    next.forEach((id) => team.add(id));
    frontier = next;
  }
  return team;
}

/** The people a user is a scorer for (any slot). */
export async function scoredBy(orgId: string, employeeId: string | null): Promise<Set<string>> {
  if (!employeeId) return new Set();
  const list = await db.employee.findMany({
    where: { organizationId: orgId, OR: [{ managerId: employeeId }, { scorer2Id: employeeId }, { scorer3Id: employeeId }] },
    select: { id: true },
  });
  return new Set(list.map((e) => e.id));
}

/** Who may see a person's results: HR, the CEO, anyone above them, their scorers, and the person. */
export async function maySee(user: OrgUser, employeeId: string) {
  if (user.role === "HR" || user.role === "CEO") return true;
  if (employeeId === user.employeeId) return true;
  if ((await teamOf(user.org.id, user.employeeId)).has(employeeId)) return true;
  return (await scoredBy(user.org.id, user.employeeId)).has(employeeId);
}

/** Two periods in a row under 50 % raise an alert for HR: the previous final result before this period. */
export async function checkTwoLow(tx: Tx, evaluationId: string) {
  const ev = await tx.evaluation.findUniqueOrThrow({ where: { id: evaluationId }, include: { period: true } });
  const before = await tx.evaluation.findFirst({
    where: { employeeId: ev.employeeId, final: true, period: { organizationId: ev.period.organizationId, end: { lt: ev.period.start } } },
    orderBy: { period: { end: "desc" } },
  });
  if (!twoLowInARow(before?.total, ev.total)) return;
  const key = `${ev.periodId}:${ev.employeeId}`;
  // One alert per person: a newer pair replaces the open one.
  await tx.alert.updateMany({
    where: { organizationId: ev.period.organizationId, kind: "TWO_LOW_PERIODS", employeeId: ev.employeeId, resolved: false, NOT: { key } },
    data: { resolved: true },
  });
  await tx.alert.upsert({
    where: { organizationId_kind_key: { organizationId: ev.period.organizationId, kind: "TWO_LOW_PERIODS", key } },
    update: {},
    create: { organizationId: ev.period.organizationId, kind: "TWO_LOW_PERIODS", employeeId: ev.employeeId, key },
  });
  await notifyTwoLow(tx, ev.period.organizationId, ev.employeeId, key);
}
