import "server-only";
import { db } from "./db";
import { appliesTo, averageScores, round2 } from "./calc";

/** One person's final result in one period, with each factor's share of its weight (0–100). */
export type ResultRow = {
  employeeId: string;
  name: string;
  jobTitle: string | null;
  departmentId: string | null;
  total: number;
  efficiency: number | null;
  effectiveness: number | null;
  efficiencyPoints: number | null;
  efficiencyMax: number | null;
  effectivenessPoints: number | null;
  effectivenessMax: number | null;
  /** By factor key ("EFFICIENCY|name"): the average score as a share of the weight. */
  shares: Map<string, number>;
};

export type ReportPeriod = {
  id: string;
  year: number;
  frequency: "YEARLY" | "HALF" | "QUARTER" | "MONTH";
  index: number;
  end: Date;
  /** Closed by HR: every result is in. */
  closed: boolean;
  factors: { key: string; kind: "EFFICIENCY" | "EFFECTIVENESS"; name: string; description: string | null }[];
  rows: ResultRow[];
};

export const factorKey = (f: { kind: string; name: string }) => `${f.kind}|${f.name}`;

type CachedRow = {
  employeeId: string;
  total: number;
  efficiency: number | null;
  effectiveness: number | null;
  efficiencyPoints: number | null;
  efficiencyMax: number | null;
  effectivenessPoints: number | null;
  effectivenessMax: number | null;
  /** By factor id: the average score of the completed sheets. */
  avg: Map<string, number | null>;
};

/**
 * A closed period's results hardly ever change, so they are kept here between requests and read again
 * only when the period is reopened or closed again, or one of its results changes.
 */
const closedCache = new Map<string, { stamp: string; rows: CachedRow[] }>();

/** Every closed period with final results, oldest first. Open periods don't show in reports. */
export async function loadResults(organizationId: string): Promise<ReportPeriod[]> {
  const [periods, staff] = await Promise.all([
    db.period.findMany({
      where: { organizationId, closed: true },
      orderBy: { end: "asc" },
      include: { indicators: { where: { weight: { gt: 0 } }, orderBy: { position: "asc" } } },
    }),
    db.employee.findMany({ where: { organizationId }, select: { id: true, firstName: true, lastName: true, jobTitle: true, departmentId: true } }),
  ]);
  const final = { final: true, total: { not: null } } as const;
  const stamps = periods.length
    ? await db.evaluation.groupBy({
        by: ["periodId"],
        where: { periodId: { in: periods.map((p) => p.id) }, ...final },
        _count: { _all: true },
        _max: { updatedAt: true },
      })
    : [];
  const stampOf = new Map(
    stamps.map((x) => [x.periodId, `${x._count._all}|${x._max.updatedAt?.getTime()}`]),
  );
  const stamp = (p: (typeof periods)[number]) => `${p.closedAt?.getTime()}|${stampOf.get(p.id) ?? "0"}`;

  const stale = periods.filter((p) => closedCache.get(p.id)?.stamp !== stamp(p));
  if (stale.length) {
    const evs = await db.evaluation.findMany({
      where: { periodId: { in: stale.map((p) => p.id) }, ...final },
      select: {
        periodId: true,
        employeeId: true,
        total: true,
        efficiency: true,
        effectiveness: true,
        efficiencyPoints: true,
        efficiencyMax: true,
        effectivenessPoints: true,
        effectivenessMax: true,
        sheets: { where: { completedAt: { not: null } }, select: { scores: { select: { indicatorId: true, score: true } } } },
      },
    });
    for (const p of stale) {
      const ids = p.indicators.map((f) => f.id);
      const rows = evs
        .filter((e) => e.periodId === p.id)
        .map(({ sheets, total, ...e }) => ({
          employeeId: e.employeeId,
          total: total!,
          efficiency: e.efficiency,
          effectiveness: e.effectiveness,
          efficiencyPoints: e.efficiencyPoints,
          efficiencyMax: e.efficiencyMax,
          effectivenessPoints: e.effectivenessPoints,
          effectivenessMax: e.effectivenessMax,
          avg: averageScores(sheets.map((s) => new Map(s.scores.map((x) => [x.indicatorId, x.score]))), ids),
        }));
      closedCache.delete(p.id);
      closedCache.set(p.id, { stamp: stamp(p), rows });
    }
    // Keep the memory bounded: the oldest entries go first.
    while (closedCache.size > 1000) closedCache.delete(closedCache.keys().next().value!);
  }

  const people = new Map(staff.map((e) => [e.id, e]));
  return periods
    .map((p) => ({
      id: p.id,
      year: p.year,
      frequency: p.frequency,
      index: p.index,
      end: p.end,
      closed: p.closed,
      factors: p.indicators.map((f) => ({ key: factorKey(f), kind: f.kind, name: f.name, description: f.description })),
      rows: closedCache.get(p.id)!.rows.flatMap(({ avg, ...r }) => {
        const e = people.get(r.employeeId);
        if (!e) return [];
        const shares = new Map<string, number>();
        for (const f of p.indicators) {
          const a = appliesTo(f, e) ? avg.get(f.id) : null;
          if (a != null) shares.set(factorKey(f), round2(a * 20));
        }
        return [{ ...r, name: `${e.firstName} ${e.lastName}`, jobTitle: e.jobTitle, departmentId: e.departmentId, shares }];
      }),
    }))
    .filter((p) => p.rows.length);
}

export const mean = (l: (number | null | undefined)[]) => {
  const v = l.filter((x): x is number => x != null);
  return v.length ? round2(v.reduce((a, b) => a + b, 0) / v.length) : null;
};

/** 1-based rank by total; equal totals share a rank. */
export function rankOf(rows: { employeeId: string; total: number }[], employeeId: string) {
  const me = rows.find((r) => r.employeeId === employeeId);
  if (!me) return null;
  return rows.filter((r) => r.total > me.total).length + 1;
}

/** The score bands of "People by total score". */
export const BANDS = [
  [0, 50],
  [50, 60],
  [60, 70],
  [70, 80],
  [80, 90],
  [90, 100.01],
] as const;
