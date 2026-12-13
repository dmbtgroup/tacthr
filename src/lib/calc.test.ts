import { test } from "node:test";
import assert from "node:assert/strict";
import { appliesTo, averageScores, eligible, groupResult, points, result, sheetComplete, totalPct, twoLowInARow, type Factor } from "./calc";

// The specification's worked example (section 4.3): the 12 standard factors with their default weights.
const W = [3, 3, 7, 5, 8, 5, 3, 9, 7, 1, 3, 6];
const S = [4, 4, 4, 3, 4, 4, 3, 4, 3, 4, 4, 4];
const EW = [12, 10, 10, 8];
const ES = [4, 5, 3, 4];

test("a factor earns weight × score ÷ 5", () => {
  assert.equal(points(8, 4), 6.4);
  assert.equal(points(10, 5), 10);
});

test("efficiency: 45 of 60 (75 %)", () => {
  const r = groupResult(W.map((w, i) => ({ weight: w, score: S[i] })));
  assert.deepEqual(r, { points: 45, max: 60, pct: 75 });
});

test("effectiveness: 32 of 40 (80 %)", () => {
  const r = groupResult(EW.map((w, i) => ({ weight: w, score: ES[i] })));
  assert.deepEqual(r, { points: 32, max: 40, pct: 80 });
});

test("total with 50 / 50 is 77.5 %, with 75 / 25 76.25 %", () => {
  assert.equal(totalPct(75, 80, 50), 77.5);
  assert.equal(totalPct(75, 80, 75), 76.25);
  assert.equal(totalPct(null, 80, 50), null);
});

test("a factor weighted 0 is left out", () => {
  const r = groupResult([{ weight: 8, score: 4 }, { weight: 0, score: null }]);
  assert.deepEqual(r, { points: 6.4, max: 8, pct: 80 });
});

test("no percentage until every weighted factor is scored", () => {
  const r = groupResult([{ weight: 8, score: 4 }, { weight: 2, score: null }]);
  assert.equal(r.pct, null);
});

test("several scorers: each factor is the average of the scores given", () => {
  const avg = averageScores([new Map([["a", 4], ["b", 5]]), new Map([["a", 3]])], ["a", "b", "c"]);
  assert.equal(avg.get("a"), 3.5);
  assert.equal(avg.get("b"), 5);
  assert.equal(avg.get("c"), null);
  assert.equal(points(10, avg.get("a")!), 7);
});

test("the whole example: efficiency and effectiveness averaged over two scorers", () => {
  const factors: Factor[] = [
    ...W.map((w, i) => ({ id: `e${i}`, kind: "EFFICIENCY" as const, weight: w })),
    ...EW.map((w, i) => ({ id: `f${i}`, kind: "EFFECTIVENESS" as const, weight: w })),
  ];
  const one = new Map<string, number>([...S.map((s, i) => [`e${i}`, s] as [string, number]), ...ES.map((s, i) => [`f${i}`, s] as [string, number])]);
  const avg = averageScores([one, one], factors.map((f) => f.id));
  const r = result(factors, avg, 50);
  assert.equal(r.efficiency.pct, 75);
  assert.equal(r.effectiveness.pct, 80);
  assert.equal(r.total, 77.5);
});

test("a scorer has completed once every weighted factor has a score from 1 to 5", () => {
  const f: Factor[] = [{ id: "a", kind: "EFFICIENCY", weight: 3 }, { id: "b", kind: "EFFICIENCY", weight: 0 }];
  assert.equal(sheetComplete(f, new Map([["a", 4]])), true);
  assert.equal(sheetComplete(f, new Map()), false);
  assert.equal(sheetComplete(f, new Map([["a", 6]])), false);
});

test("two periods in a row under 50 %", () => {
  assert.equal(twoLowInARow(49, 40), true);
  assert.equal(twoLowInARow(50, 40), false);
  assert.equal(twoLowInARow(null, 40), false);
});

test("eligible: full-time with three months' service by the period's end", () => {
  const end = new Date(Date.UTC(2025, 8, 22));
  assert.equal(eligible(new Date(Date.UTC(2025, 5, 22)), true, end), true);
  assert.equal(eligible(new Date(Date.UTC(2025, 5, 23)), true, end), false);
  assert.equal(eligible(null, true, end), true);
  assert.equal(eligible(null, false, end), false);
});

test("effectiveness factors for some departments or job titles count only for those people", () => {
  const sales = { departmentId: "d1", jobTitle: "Sales Rep" };
  const other = { departmentId: "d2", jobTitle: "Driver" };
  assert.equal(appliesTo({ kind: "EFFICIENCY", deptIds: ["d1"] }, other), true);
  assert.equal(appliesTo({ kind: "EFFECTIVENESS" }, other), true);
  assert.equal(appliesTo({ kind: "EFFECTIVENESS", deptIds: ["d1", "d3"] }, sales), true);
  assert.equal(appliesTo({ kind: "EFFECTIVENESS", deptIds: ["d1"] }, other), false);
  assert.equal(appliesTo({ kind: "EFFECTIVENESS", jobTitles: [" sales rep"] }, sales), true);
  assert.equal(appliesTo({ kind: "EFFECTIVENESS", jobTitles: ["Sales Rep"] }, { departmentId: null, jobTitle: null }), false);
});

test("with no effectiveness factor for the person, the total is the efficiency", () => {
  const factors: Factor[] = [{ id: "a", kind: "EFFICIENCY", weight: 10 }];
  const r = result(factors, new Map([["a", 4]]), 60);
  assert.equal(r.efficiency.pct, 80);
  assert.equal(r.total, 80);
});
