import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { msg } from "./i18n/message";
import { dateToJalali, periodDeadline, periodRange, today } from "./dates";
import { finalizeDue, periodChoices } from "./evaluations";

type Client = Prisma.TransactionClient | typeof db;

/**
 * In-app notifications (process 4 and 5). Each has a key, so the same notice reaches a user once however
 * often the rules run. Messages are English keys with values, translated where they are shown.
 */
export async function notify(
  c: Client,
  organizationId: string,
  userIds: (string | null | undefined)[],
  key: string,
  /** msg("…", values): an English key with its values. */
  message: string,
  link?: string,
) {
  const ids = [...new Set(userIds.filter((x): x is string => !!x))];
  if (!ids.length) return;
  await c.notification.createMany({
    data: ids.map((userId) => ({ organizationId, userId, key, message, link })),
    skipDuplicates: true,
  });
}

/** The active HR users of a company. */
export async function hrUsers(c: Client, organizationId: string) {
  return (await c.user.findMany({ where: { organizationId, role: "HR", active: true }, select: { id: true } })).map((u) => u.id);
}

/** The sign-in of a staff member, if they have one. */
export async function userOf(c: Client, employeeId: string | null | undefined) {
  if (!employeeId) return null;
  return (await c.user.findFirst({ where: { employeeId, active: true }, select: { id: true } }))?.id ?? null;
}

const name = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;

/** A scorer completed a person's scoring: HR is told. */
export async function notifyCompleted(c: Client, sheetId: string) {
  const s = await c.scoreSheet.findUniqueOrThrow({
    where: { id: sheetId },
    include: { scorer: true, evaluation: { include: { employee: true, period: true } } },
  });
  const ev = s.evaluation;
  if (!s.scorer) return;
  await notify(
    c,
    ev.period.organizationId,
    await hrUsers(c, ev.period.organizationId),
    `done:${s.id}`,
    msg("{person}'s scoring has been completed by {scorer}.", { person: name(ev.employee), scorer: name(s.scorer!) }),
    `/evaluations/${ev.periodId}/${ev.employeeId}`,
  );
}

/** Two periods in a row under 50 %: HR, the supervisor, the unit manager and the CEO are alerted. */
export async function notifyTwoLow(c: Client, organizationId: string, employeeId: string, alertKey: string) {
  const e = await c.employee.findUniqueOrThrow({ where: { id: employeeId }, include: { manager: true } });
  const ceos = (await c.user.findMany({ where: { organizationId, role: "CEO", active: true }, select: { id: true } })).map((u) => u.id);
  await notify(
    c,
    organizationId,
    [...(await hrUsers(c, organizationId)), ...ceos, await userOf(c, e.managerId), await userOf(c, e.manager?.managerId)],
    `low:${alertKey}`,
    msg("{person} has been under 50 % two periods in a row. HR will hold a meeting on continuing the employment.", { person: name(e) }),
    `/people/${e.id}`,
  );
}

/** Days before the deadline when scorers who haven't completed are reminded. */
const REMIND_DAYS = 5;

/**
 * The time-based notices of one company: a period to open, scorers still to complete (when the period
 * opens and again close to the deadline), and, past the deadline, a missing supervisor's score.
 */
export async function runRules(organizationId: string) {
  const org = await db.organization.findUnique({ where: { id: organizationId } });
  if (!org?.active) return;
  await finalizeDue(organizationId);
  const now = today();
  const hr = await hrUsers(db, organizationId);

  // 1. 20 days before a period ends (10 for monthly), HR is told to open it.
  const opened = await db.period.findMany({ where: { organizationId }, select: { year: true, frequency: true, index: true } });
  const toOpen = periodChoices(org.frequency, dateToJalali(now).jy, new Set(opened.map((p) => `${p.year}-${p.frequency}-${p.index}`))).filter(
    (c) => periodDeadline(periodRange(c.year, org.frequency, c.index).end, org.frequency) >= now,
  );
  for (const c of toOpen)
    await notify(db, organizationId, hr, `open:${c.year}-${org.frequency}-${c.index}`, msg("It's time to open the evaluation period {period}.", {
      period: `@period:${c.year}:${org.frequency}:${c.index}`,
    }), "/evaluations");

  // 2. Scorers who haven't completed: when the period is open, and again in the last days before the deadline.
  const periods = await db.period.findMany({
    where: { organizationId, closed: false },
    include: {
      evaluations: {
        where: { final: false },
        include: { employee: true, sheets: { include: { scorer: { include: { user: true } } } } },
      },
    },
  });
  for (const p of periods) {
    const label = `@period:${p.year}:${p.frequency}:${p.index}`;
    const daysLeft = Math.round((p.deadline.getTime() - now.getTime()) / 86_400_000);
    if (daysLeft >= 0) {
      const late = daysLeft <= REMIND_DAYS;
      let missing = 0;
      for (const ev of p.evaluations)
        for (const s of ev.sheets) {
          // Nobody waits for the AI (no staff scorer).
          if (s.completedAt || !s.scorer) continue;
          missing++;
          const user = s.scorer.user?.active ? s.scorer.user.id : null;
          await notify(
            db,
            organizationId,
            [user],
            `${late ? "due" : "todo"}:${s.id}`,
            late
              ? msg("Please complete your scoring of {person} by {date}.", { person: name(ev.employee), date: `@date:${p.deadline.toISOString().slice(0, 10)}` })
              : msg("Please score {person} for {period}.", { person: name(ev.employee), period: label }),
            `/evaluations/${p.id}/${ev.employeeId}`,
          );
        }
      if (late && missing)
        await notify(db, organizationId, hr, `due:${p.id}`, msg("{n} scorings of {period} are still missing; the deadline is {date}.", {
          n: missing,
          period: label,
          date: `@date:${p.deadline.toISOString().slice(0, 10)}`,
        }), `/evaluations/${p.id}?status=scoring`);
    } else {
      // 3. Past the deadline without the supervisor's score: no result. The supervisor and HR are told.
      for (const ev of p.evaluations) {
        const sup = ev.sheets.find((s) => s.slot === 1);
        if (!sup || sup.completedAt) continue;
        await notify(
          db,
          organizationId,
          [...hr, sup.scorer?.user?.active ? sup.scorer.user.id : null],
          `missing:${ev.id}`,
          msg("{person} has no result for {period}: the supervisor's score is missing.", { person: name(ev.employee), period: label }),
          `/evaluations/${p.id}/${ev.employeeId}`,
        );
      }
    }
  }
}

/** Runs the rules at most every few minutes per company and server, so pages stay quick. */
const lastRun = new Map<string, number>();
export async function runRulesSometimes(organizationId: string) {
  const now = Date.now();
  if ((lastRun.get(organizationId) ?? 0) > now - 5 * 60_000) return;
  lastRun.set(organizationId, now);
  try {
    await runRules(organizationId);
  } catch (e) {
    lastRun.delete(organizationId);
    console.error("notification rules", e);
  }
}
