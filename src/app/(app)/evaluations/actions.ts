"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, canScore, requireUser } from "@/lib/auth";
import { MAX_SCORE, MIN_SCORE, sheetComplete } from "@/lib/calc";
import { graceDays, periodRange, today } from "@/lib/dates";
import { parseNum } from "@/lib/format";
import { msg } from "@/lib/i18n/message";
import { notifyCompleted } from "@/lib/notify";
import { addEligible, factorProblems, openPeriod, periodChoices, recompute, reopenable, sheetFactors } from "@/lib/evaluations";
import { failWith, runForm } from "@/lib/form";

type Vars = Record<string, string | number>;
const go = (path: string, kind: "error" | "notice", key: string, vars?: Vars): never =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg(key, vars))}`);

async function runOpenPeriodAction(form: FormData) {
  const user = await requireUser(canManage);
  const [y, i] = String(form.get("period") ?? "").split("-").map(Number);
  const freq = user.org.frequency;
  const opened = new Set(
    (await db.period.findMany({ where: { organizationId: user.org.id }, select: { year: true, frequency: true, index: true } })).map(
      (p) => `${p.year}-${p.frequency}-${p.index}`,
    ),
  );
  const ok = periodChoices(freq, today().getUTCFullYear(), opened).some((c) => c.year === y && c.index === i);
  if (!ok) failWith("Choose a period.");
  const { end } = periodRange(y, freq, i);
  const opens = new Date(end);
  opens.setUTCDate(opens.getUTCDate() - graceDays(freq));
  if (opens > today()) failWith("A period can be opened from {days} days before it ends.", { days: graceDays(freq) });
  const open = await db.period.findFirst({ where: { organizationId: user.org.id, closed: false } });
  if (open) failWith("You already have an open evaluation. Close it before opening a new one.");
  const problems = await factorProblems(user.org.id);
  if (problems.length) failWith(problems[0].key, problems[0].vars);
  const p = await openPeriod(user.org.id, y, i);
  revalidatePath("/evaluations");
  redirect(`/evaluations/${p.id}`);
}

export async function addNewPeople(form: FormData) {
  const user = await requireUser(canManage);
  const id = String(form.get("periodId"));
  const p = await db.period.findFirst({ where: { id, organizationId: user.org.id } });
  if (!p) go("/evaluations", "error", "Period not found.");
  const n = await db.$transaction((tx) => addEligible(tx, id), { timeout: 60_000 });
  revalidatePath(`/evaluations/${id}`);
  go(`/evaluations/${id}`, "notice", n === 1 ? "{n} person added." : "{n} people added.", { n });
}

export async function setClosed(form: FormData) {
  const user = await requireUser(canManage);
  const id = String(form.get("periodId"));
  const closed = form.get("closed") === "1";
  const p = await db.period.findFirst({ where: { id, organizationId: user.org.id } });
  if (!p) go("/evaluations", "error", "Period not found.");
  if (!closed && (await db.period.findFirst({ where: { organizationId: user.org.id, closed: false, NOT: { id } } })))
    go(`/evaluations/${id}`, "error", "Another evaluation is open. Close it before reopening this one.");
  if (!closed && !reopenable(p!, user)) go(`/evaluations/${id}`, "error", "A month has passed since this period was closed. Only the system administrator can reopen it.");
  await db.period.update({ where: { id }, data: { closed, closedAt: closed ? new Date() : null } });
  revalidatePath(`/evaluations/${id}`);
  go(`/evaluations/${id}`, "notice", closed ? "Period closed." : "Period reopened.");
}

/** Saves a scorer's own scores; Complete also needs every score and sends them in. */
export async function saveSheet(form: FormData) {
  const user = await requireUser(canScore);
  const sheet = await db.scoreSheet.findFirst({
    where: { id: String(form.get("sheetId")), evaluation: { period: { organizationId: user.org.id } } },
    include: { evaluation: { include: { period: { include: { indicators: true } }, employee: true } } },
  });
  if (!sheet) redirect("/evaluations");
  const ev = sheet.evaluation;
  const page = `/evaluations/${ev.periodId}/${ev.employeeId}`;
  if (!user.employeeId || sheet.scorerId !== user.employeeId) go(page, "error", "You can't score this person.");
  if (ev.period.closed) go(page, "error", "This period is closed.");
  if (sheet.completedAt || ev.final) go(page, "error", "Your scoring is already complete.");

  const factors = sheetFactors(ev.period.indicators, ev.employee);
  const scores = new Map<string, number>();
  for (const f of factors) {
    if (f.weight <= 0) continue;
    const v = parseNum(form.get(`score_${f.id}`));
    if (v == null) continue;
    if (!Number.isInteger(v) || v < MIN_SCORE || v > MAX_SCORE) go(page, "error", "Scores are whole numbers from 1 to 5.");
    scores.set(f.id, v);
  }
  const wantsComplete = form.get("intent") === "complete";
  const complete = wantsComplete && sheetComplete(factors, scores);
  const notes = String(form.get("notes") ?? "").trim() || null;

  await db.$transaction(async (tx) => {
    await tx.sheetScore.deleteMany({ where: { sheetId: sheet.id } });
    if (scores.size) await tx.sheetScore.createMany({ data: [...scores].map(([indicatorId, score]) => ({ sheetId: sheet.id, indicatorId, score })) });
    await tx.scoreSheet.update({ where: { id: sheet.id }, data: { notes, completedAt: complete ? new Date() : null } });
    if (complete) {
      await recompute(tx, ev.id);
      await notifyCompleted(tx, sheet.id);
    }
  });
  revalidatePath(`/evaluations/${ev.periodId}`);
  if (wantsComplete && !complete) go(page, "error", "Saved. Score every factor before completing.");
  go(page, "notice", complete ? "Your scoring is complete." : "Scores saved.");
}

/** Deletes a period opened by mistake, with all its score sheets and results. Closed periods stay. */
async function runDeletePeriod(form: FormData) {
  const user = await requireUser(canManage);
  const id = String(form.get("periodId"));
  const p = await db.period.findFirst({ where: { id, organizationId: user.org.id } });
  if (!p) failWith("Period not found.");
  if (p!.closed) failWith("A closed period can't be deleted.");
  await db.period.delete({ where: { id } });
  revalidatePath("/evaluations");
  revalidatePath("/reports");
  go("/evaluations", "notice", "The period was deleted.");
}

export async function openPeriodAction(form: FormData) {
  return runForm(form, "/evaluations", () => runOpenPeriodAction(form));
}

export async function deletePeriod(form: FormData) {
  return runForm(form, "/evaluations", () => runDeletePeriod(form));
}
