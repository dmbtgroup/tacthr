/**
 * The performance calculations of specification v1.1 (section 4.3) and the HR instruction's rules. Pure
 * functions only: pages and actions call these, and calc.test.ts checks them against the specification's
 * own worked example.
 */

/** Scores run from 1 (not achieved) to 5 (excellent); a score earns score ÷ 5 of the factor's weight. */
export const MIN_SCORE = 1;
export const MAX_SCORE = 5;

/** Weights: mode A 1–10, mode B efficiency 1–9; 0 leaves a factor out. */
export const MAX_WEIGHT_OWN = 10;
export const MAX_WEIGHT_STANDARD_EFFICIENCY = 9;
export const MAX_WEIGHT_STANDARD_EFFECTIVENESS = 10;

export type Scored = { weight: number; score: number | null | undefined };

/** Points a factor earns: weight × score ÷ 5, e.g. weight 8 scored 4 (good) earns 6.4 of 8. */
export function points(weight: number, score: number) {
  return (weight * score) / MAX_SCORE;
}

export type GroupResult = {
  /** Points earned, out of `max` (the total of the weights). */
  points: number;
  max: number;
  /** points ÷ max, 0–100; null while a weighted factor has no score. */
  pct: number | null;
};

/**
 * Efficiency or effectiveness: the points on the group's factors added up, out of the total of their
 * weights. Factors weighted 0 are left out of both.
 */
export function groupResult(items: Scored[]): GroupResult {
  const counted = items.filter((i) => i.weight > 0);
  const max = counted.reduce((s, i) => s + i.weight, 0);
  const done = counted.length > 0 && counted.every((i) => i.score != null);
  const earned = counted.reduce((s, i) => s + (i.score == null ? 0 : points(i.weight, i.score)), 0);
  return { points: round2(earned), max, pct: done && max > 0 ? round2((earned / max) * 100) : null };
}

/** The total score: efficiency % × efficiency share + effectiveness % × the rest, 0–100. */
export function totalPct(efficiency: number | null, effectiveness: number | null, efficiencyShare: number) {
  if (efficiency == null || effectiveness == null) return null;
  return round2((efficiency * efficiencyShare + effectiveness * (100 - efficiencyShare)) / 100);
}

/**
 * Each factor's score across the scorers who completed: the average of their scores (4 and 3 give 3.5).
 * `sheets` are the completed scorers' scores by factor id.
 */
export function averageScores(sheets: Map<string, number>[], factorIds: string[]): Map<string, number | null> {
  const out = new Map<string, number | null>();
  for (const id of factorIds) {
    const given = sheets.map((s) => s.get(id)).filter((v): v is number => v != null);
    out.set(id, given.length ? round2(given.reduce((a, b) => a + b, 0) / given.length) : null);
  }
  return out;
}

export type Factor = { id: string; kind: "EFFICIENCY" | "EFFECTIVENESS"; weight: number };

export type Result = {
  efficiency: GroupResult;
  effectiveness: GroupResult;
  total: number | null;
};

/**
 * A person's result from the averaged scores. Someone no weighted effectiveness factor applies to is
 * judged on efficiency alone.
 */
export function result(factors: Factor[], scores: Map<string, number | null>, efficiencyShare: number): Result {
  const group = (kind: Factor["kind"]) =>
    groupResult(factors.filter((f) => f.kind === kind).map((f) => ({ weight: f.weight, score: scores.get(f.id) ?? null })));
  const efficiency = group("EFFICIENCY");
  const effectiveness = group("EFFECTIVENESS");
  const share = effectiveness.max === 0 ? 100 : efficiencyShare;
  return { efficiency, effectiveness, total: totalPct(efficiency.pct, effectiveness.max === 0 ? 0 : effectiveness.pct, share) };
}

export type Scoped = { kind: Factor["kind"]; deptIds?: string[]; jobTitles?: string[] };
export type Placed = { departmentId: string | null; jobTitle: string | null };

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Whether a factor counts for a person. Efficiency factors and effectiveness factors for the whole company
 * count for everyone; the others only for the departments or job titles they're for.
 */
export function appliesTo(f: Scoped, p: Placed) {
  const depts = f.deptIds ?? [];
  const titles = f.jobTitles ?? [];
  if (f.kind !== "EFFECTIVENESS" || (!depts.length && !titles.length)) return true;
  if (p.departmentId && depts.includes(p.departmentId)) return true;
  const title = p.jobTitle;
  return !!title && titles.some((t) => sameTitle(t, title));
}

/** Whether a scorer has scored every factor that counts. */
export function sheetComplete(factors: Factor[], scores: Map<string, number>) {
  return factors.filter((f) => f.weight > 0).every((f) => {
    const s = scores.get(f.id);
    return s != null && s >= MIN_SCORE && s <= MAX_SCORE;
  });
}

/** Under 50 % is poor performance; two such periods in a row call a meeting on continuing employment. */
export const POOR_BELOW = 50;
/** 75 and over shows green. */
export const GOOD_FROM = 75;

export function isPoor(percent: number | null | undefined) {
  return percent != null && percent < POOR_BELOW;
}

export function twoLowInARow(previous: number | null | undefined, current: number | null | undefined) {
  return isPoor(previous) && isPoor(current);
}

/** The efficiency / effectiveness split must make 100 between them. */
export function validShare(efficiencyShare: number) {
  return Number.isInteger(efficiencyShare) && efficiencyShare >= 0 && efficiencyShare <= 100;
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

/** Full-time staff with at least 3 months' service by the end of the period are evaluated (HR-WI-01 4-1). */
export function eligible(startDate: Date | null | undefined, fullTime: boolean, periodEnd: Date) {
  if (!fullTime) return false;
  if (!startDate) return true;
  const three = new Date(startDate);
  three.setUTCMonth(three.getUTCMonth() + 3);
  return three.getTime() <= periodEnd.getTime();
}
