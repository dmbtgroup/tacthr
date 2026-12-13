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

/** Every closed period with final results, oldest first. Open periods don't show in reports. */
export async function loadResults(organizationId: string): Promise<ReportPeriod[]> {
  const periods = await db.period.findMany({
    where: { organizationId, closed: true },
    orderBy: { end: "asc" },
    include: {
      indicators: { where: { weight: { gt: 0 } }, orderBy: { position: "asc" } },
      evaluations: {
        where: { final: true, total: { not: null } },
        include: { employee: true, sheets: { where: { completedAt: { not: null } }, include: { scores: true } } },
      },
    },
  });
  return periods
    .filter((p) => p.evaluations.length)
    .map((p) => ({
      id: p.id,
      year: p.year,
      frequency: p.frequency,
      index: p.index,
      end: p.end,
      closed: p.closed,
      factors: p.indicators.map((f) => ({ key: factorKey(f), kind: f.kind, name: f.name, description: f.description })),
      rows: p.evaluations.map((e) => {
        const avg = averageScores(
          e.sheets.map((s) => new Map(s.scores.map((x) => [x.indicatorId, x.score]))),
          p.indicators.map((f) => f.id),
        );
        const shares = new Map<string, number>();
        for (const f of p.indicators) {
          const a = appliesTo(f, e.employee) ? avg.get(f.id) : null;
          if (a != null) shares.set(factorKey(f), round2(a * 20));
        }
        return {
          employeeId: e.employeeId,
          name: `${e.employee.firstName} ${e.employee.lastName}`,
          jobTitle: e.employee.jobTitle,
          departmentId: e.employee.departmentId,
          total: e.total!,
          efficiency: e.efficiency,
          effectiveness: e.effectiveness,
          efficiencyPoints: e.efficiencyPoints,
          efficiencyMax: e.efficiencyMax,
          effectivenessPoints: e.effectivenessPoints,
          effectivenessMax: e.effectivenessMax,
          shares,
        };
      }),
    }));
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
