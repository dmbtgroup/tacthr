import "server-only";
import bcrypt from "bcryptjs";
import { db } from "./db";
import type { Frequency } from "@prisma/client";
import { PER_YEAR, periodRange, today, utcDate } from "./dates";
import { openPeriod, recompute } from "./evaluations";
import { seedFactors } from "./orgs";
import { DEMO_FACTORS, DEMO_SUGGESTIONS } from "./defaults";

/**
 * Fills a company with made-up staff and seven periods of evaluations, for demonstrations: invented names,
 * emails on the reserved .example domain, scores drawn from a fixed seed so every load looks the same.
 */
export const DEMO_PASSWORD = "Demo12345";

const FIRST = [
  "Adam", "Sofia", "Karim", "Léa", "Omar", "Nadia", "Lucas", "Yasmin", "Samir", "Chloé",
  "Daniel", "Amira", "Hugo", "Lina", "Youssef", "Emma", "Rami", "Clara", "Malik", "Inès",
  "Nathan", "Salma", "Elias", "Maya", "Bilal", "Julia", "Tarek", "Zoé", "Hamza", "Laura",
  "Rayan", "Alice", "Nabil", "Sarah", "Louis", "Hana", "Jonas", "Rania", "Victor", "Dina",
];
/** The first names without accents, for the email addresses. */
const EN_FIRST = FIRST.map((n) => n.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
const LAST = [
  "Morel", "Haddad", "Lambert", "Saleh", "Garnier", "Nassar", "Fontaine", "Khoury", "Renard", "Mansour",
  "Perrin", "Aziz", "Blanchard", "Farah", "Rousseau", "Hamdi", "Lemaire", "Tahan", "Marchand", "Daher",
  "Bertin", "Rahal", "Chevalier", "Jaber", "Leclerc", "Sabbagh", "Gauthier", "Najjar", "Lefort", "Kassem",
  "Moreau", "Hakim", "Dumont", "Barakat", "Faure", "Halabi", "Girard", "Shami", "Roche", "Zein",
];

/** Departments with their manager's title, staff titles and how well the unit does on the whole. */
const UNITS: { name: string; manager: string; titles: string[]; offset: number }[] = [
  {
    name: "Production",
    manager: "Production supervisor",
    titles: ["Production operator", "Production operator", "Production operator", "Technician", "Production operator", "Quality inspector", "Production operator", "Technician", "Quality inspector"],
    offset: -0.1,
  },
  { name: "Engineering", manager: "Engineering manager", titles: ["Engineer", "Design engineer", "Technician", "Engineer", "Design engineer", "Technician"], offset: 0.25 },
  { name: "Finance and administration", manager: "Administration supervisor", titles: ["Accountant", "Office clerk", "Storekeeper", "Accountant", "Buyer", "Office clerk"], offset: -0.25 },
  { name: "Sales", manager: "Sales manager", titles: ["Sales representative", "Sales representative", "Marketing specialist", "Sales representative", "Sales representative", "Marketing specialist"], offset: 0.35 },
  { name: "After-sales service", manager: "Service supervisor", titles: ["Service technician", "Service technician", "Call centre agent", "Service technician", "Call centre agent", "Service technician"], offset: 0 },
];

const FIELDS = ["Industrial engineering", "Accounting", "Business administration", "Mechanical engineering", "Electrical engineering", "Psychology", "Computer science"];
const EDUCATION = ["DIPLOMA", "ASSOCIATE", "BACHELOR", "BACHELOR", "MASTER"] as const;

/** Six completed periods and the one running now. */
const PERIODS = 7;

/** The last `n` periods that have started (the last one is running now), oldest first. */
function recentPeriods(frequency: Frequency, n: number) {
  const now = today();
  const y = now.getUTCFullYear();
  const all: { year: number; index: number; start: Date; end: Date }[] = [];
  for (let yy = y - 7; yy <= y; yy++)
    for (let i = 1; i <= PER_YEAR[frequency]; i++) all.push({ year: yy, index: i, ...periodRange(yy, frequency, i) });
  // The demo always has a period being scored: the one running now is opened early if need be.
  return all.filter((p) => p.start <= now).slice(-n);
}

/** A repeatable pseudo-random number in [0, 1) from a few integers. */
function noise(...k: number[]) {
  let h = 2166136261;
  for (const x of k) h = Math.imul(h ^ (x + 0x9e3779b9), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** How a made-up person scores over the periods: a level, a drift per period, and a few set stories. */
type Profile = { base: number; trend: number };
function profile(i: number, offset: number): Profile {
  if (i === 7 || i === 23) return { base: 1.7, trend: 0.02 }; // always weak: two periods under 50 raise the HR alert
  if (i === 15) return { base: 3.9, trend: -0.4 }; // slides under 50 in the last two periods
  if (i === 13) return { base: 2.6, trend: 0.3 }; // the one who keeps improving
  if (i === 30) return { base: 4.7, trend: 0 }; // steady top performer
  return { base: 2.9 + noise(i, 1) * 1.5 + offset, trend: (noise(i, 2) - 0.5) * 0.2 };
}

/** Deletes the company's staff, departments, users linked to staff, periods and alerts, then reloads the demo. */
export async function reloadDemoData(organizationId: string) {
  const org = await db.organization.findUnique({ where: { id: organizationId } });
  if (!org) return "Company not found.";
  if (!org.isDemo) return "Only demo companies take demo data.";
  await db.$transaction(
    async (tx) => {
      await tx.notification.deleteMany({ where: { organizationId } });
      await tx.aiSuggestion.deleteMany({ where: { organizationId } });
      await tx.alert.deleteMany({ where: { organizationId } });
      await tx.period.deleteMany({ where: { organizationId } });
      await tx.user.deleteMany({ where: { organizationId, employeeId: { not: null } } });
      await tx.employee.updateMany({ where: { organizationId }, data: { managerId: null, scorer2Id: null, scorer3Id: null } });
      await tx.employee.deleteMany({ where: { organizationId } });
      await tx.department.deleteMany({ where: { organizationId } });
      await seedFactors(tx, organizationId, org.mode);
    },
    { timeout: 60_000 },
  );
  return loadDemoData(organizationId);
}

export async function loadDemoData(organizationId: string): Promise<string | null> {
  const org = await db.organization.findUnique({ where: { id: organizationId } });
  if (!org) return "Company not found.";
  if (!org.isDemo) return "Only demo companies take demo data.";
  if (await db.employee.count({ where: { organizationId } })) return "Demo data only goes into a company without staff.";
  if (!(await db.indicator.count({ where: { organizationId } }))) await db.$transaction((tx) => seedFactors(tx, organizationId, org.mode));
  // The public demo shows made-up factors of its own (mode A), never the standard ones.
  if (org.slug === DEMO_SLUG)
    await db.$transaction(async (tx) => {
      await tx.organization.update({ where: { id: organizationId }, data: { mode: "OWN", name: "Sample Company", languages: ["en", "fr", "ar"] } });
      await tx.indicator.deleteMany({ where: { organizationId } });
      await tx.indicator.createMany({ data: DEMO_FACTORS.map((f, i) => ({ organizationId, ...f, position: i })) });
      await tx.aiSuggestion.deleteMany({ where: { organizationId } });
      await tx.aiSuggestion.createMany({ data: DEMO_SUGGESTIONS.map((s) => ({ organizationId, ...s })) });
    });
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const host = `${org.slug}.example`;
  const periods = recentPeriods(org.frequency, PERIODS);
  const first = periods[0];
  /** People and their stories, by the order they were created. */
  const people: { id: string; i: number; p: Profile; leaves: boolean }[] = [];

  await db.$transaction(
    async (tx) => {
      const units = await Promise.all(
        UNITS.map(async (u) => {
          const d = await tx.department.create({ data: { organizationId, name: u.name } });
          return { id: d.id, manager: u.manager, titles: u.titles, offset: u.offset };
        }),
      );

      let n = 0;
      const email = (i: number) => `${EN_FIRST[i % EN_FIRST.length]}${i >= EN_FIRST.length ? Math.floor(i / EN_FIRST.length) + 1 : ""}@${host}`;
      const person = async (jobTitle: string, departmentId: string | null, managerId: string | null, start: Date, offset: number, opts?: { partTime?: boolean }) => {
        const i = n++;
        const e = await tx.employee.create({
          data: {
            organizationId,
            code: String(1001 + i),
            firstName: FIRST[i % FIRST.length],
            lastName: LAST[(i * 13 + 5) % LAST.length],
            email: email(i),
            phone: `555-01${String(i % 100).padStart(2, "0")}`,
            married: noise(i, 40) < 0.6,
            jobTitle,
            departmentId,
            managerId,
            startDate: start,
            fullTime: !opts?.partTime,
            education: EDUCATION[Math.floor(noise(i, 41) * EDUCATION.length)],
            fieldOfStudy: FIELDS[Math.floor(noise(i, 42) * FIELDS.length)],
            priorExperience: Math.floor(noise(i, 43) * 9),
          },
        });
        people.push({ id: e.id, i, p: profile(i, offset), leaves: i === 17 });
        return e;
      };
      const login = (employeeId: string, i: number, role: "HR" | "CEO" | "MANAGER" | "EMPLOYEE", name: string) =>
        tx.user.create({ data: { organizationId, name, email: email(i), passwordHash, role, employeeId } });
      // Most people were there before the first period; a few joined later.
      const longAgo = (i: number) => utcDate(first.year - 1 - Math.floor(noise(i, 3) * 8), ((i * 5) % 12) + 1, ((i * 11) % 28) + 1);
      const joinedDuring = (k: number) => {
        const s = new Date(periods[Math.min(k, periods.length - 1)].start);
        s.setUTCDate(s.getUTCDate() - 20);
        return s;
      };

      const ceo = await person("Chief executive", null, null, longAgo(0), 0.4);
      await login(ceo.id, 0, "CEO", `${ceo.firstName} ${ceo.lastName}`);
      const hr = await person("HR supervisor", units[2].id, ceo.id, longAgo(1), 0.2);
      await login(hr.id, 1, "HR", `${hr.firstName} ${hr.lastName}`);

      const managers: string[] = [];
      for (const [u, unit] of units.entries()) {
        const mgr = await person(unit.manager, unit.id, ceo.id, longAgo(n), unit.offset + 0.2);
        managers.push(mgr.id);
        await login(mgr.id, n - 1, "MANAGER", `${mgr.firstName} ${mgr.lastName}`);
        for (const [k, title] of unit.titles.entries()) {
          const i = n;
          // Joiners part-way; one newcomer too recent to be evaluated yet.
          const start =
            u === 0 && k === unit.titles.length - 1
              ? (() => {
                  const d = today();
                  d.setUTCDate(d.getUTCDate() - 35);
                  return d;
                })()
              : i % 9 === 3
                ? joinedDuring(2)
                : i % 11 === 5
                  ? joinedDuring(4)
                  : longAgo(i);
          const e = await person(title, unit.id, mgr.id, start, unit.offset, { partTime: u === 2 && k === 4 });
          if (k === 0) await login(e.id, n - 1, "EMPLOYEE", `${e.firstName} ${e.lastName}`);
        }
      }
      // Second scorers by department, and HR as the third scorer in sales (set with "Scorer for everyone").
      const set = (dept: number, data: { scorer2Id?: string; scorer3Id?: string }, except: string) =>
        tx.employee.updateMany({ where: { organizationId, departmentId: units[dept].id, NOT: { id: except } }, data });
      await set(0, { scorer2Id: managers[1] }, managers[1]);
      await set(3, { scorer2Id: managers[4] }, managers[4]);
      await set(4, { scorer2Id: managers[3] }, managers[3]);
      await set(3, { scorer3Id: hr.id }, hr.id);
    },
    { timeout: 60_000 },
  );

  await demoEvaluations(organizationId, periods, people);
  // Replaying the past periods raised an alert per period; keep only the notices of the open alerts.
  const old = await db.alert.findMany({ where: { organizationId, resolved: true }, select: { key: true } });
  await db.notification.deleteMany({ where: { organizationId, key: { in: old.map((a) => `low:${a.key}`) } } });
  return null;
}

/**
 * Seven periods of scores: the earlier ones final and closed, the latest part-way while it is still
 * being scored (some scorers not started, some with a draft, some completed).
 */
async function demoEvaluations(
  organizationId: string,
  periods: { year: number; index: number; end: Date }[],
  people: { id: string; i: number; p: Profile; leaves: boolean }[],
) {
  const byId = new Map(people.map((x) => [x.id, x]));
  for (const [pi, h] of periods.entries()) {
    // One person leaves after the third period; their history stays.
    if (pi === 3) {
      const leaver = people.find((x) => x.leaves);
      if (leaver) await db.employee.update({ where: { id: leaver.id }, data: { active: false } });
    }
    const period = await openPeriod(organizationId, h.year, h.index);
    const full = await db.period.findUniqueOrThrow({
      where: { id: period.id },
      include: { indicators: true, evaluations: { include: { sheets: true } } },
    });
    // The latest period is still being scored only while its deadline hasn't passed.
    const last = pi === periods.length - 1 && full.deadline >= today();
    const factors = full.indicators.filter((f) => f.weight > 0);
    const done = new Date(h.end);
    done.setUTCDate(done.getUTCDate() + 5);
    const scores: { sheetId: string; indicatorId: string; score: number }[] = [];
    const completed: string[] = [];
    for (const ev of full.evaluations) {
      const who = byId.get(ev.employeeId);
      const i = who?.i ?? 0;
      const pr = who?.p ?? { base: 3.2, trend: 0 };
      const ability = Math.max(1, Math.min(4.9, pr.base + pr.trend * pi + (noise(i, pi, 7) - 0.5) * 0.5));
      const weakStory = i === 7 || i === 23 || i === 15;
      for (const sh of ev.sheets) {
        // Now: some scorers haven't started, some have a draft; earlier, a third scorer sometimes missed the deadline.
        const stage = last && !weakStory ? Math.floor(noise(i, sh.slot, 11) * 4) : !last && sh.slot === 3 && noise(i, pi, 12) < 0.2 ? 0 : 3;
        if (stage === 0) continue;
        const list = stage === 1 ? factors.slice(0, Math.ceil(factors.length / 2)) : factors;
        const bias = (noise(i, sh.slot, 13) - 0.5) * 0.6;
        for (const [j, f] of list.entries())
          scores.push({ sheetId: sh.id, indicatorId: f.id, score: Math.max(1, Math.min(5, Math.round(ability + bias + (noise(i, pi, j, sh.slot) - 0.5) * 1.4))) });
        if (stage >= 2) completed.push(sh.id);
      }
    }
    await db.sheetScore.createMany({ data: scores });
    await db.scoreSheet.updateMany({ where: { id: { in: completed } }, data: { completedAt: last ? new Date() : done } });
    await db.$transaction(
      async (tx) => {
        for (const ev of full.evaluations) await recompute(tx, ev.id);
        if (pi < periods.length - 1) await tx.period.update({ where: { id: period.id }, data: { closed: true, closedAt: period.deadline } });
      },
      { timeout: 120_000 },
    );
  }
}

/** The demo company that visitors try from the start page (tacthr.dmbtgroup.com/try). */
export const DEMO_SLUG = "demo";

/** The demo company, created and filled with made-up data the first time it is needed. */
export async function demoCompany() {
  let org = await db.organization.findUnique({ where: { slug: DEMO_SLUG } });
  if (!org)
    org = await db.$transaction(async (tx) => {
      const o = await tx.organization.create({ data: { slug: DEMO_SLUG, name: "Sample Company", mode: "OWN", frequency: "HALF", isDemo: true, languages: ["en", "fr", "ar"] } });
      await seedFactors(tx, o.id, "OWN");
      return o;
    });
  if (!(await db.employee.count({ where: { organizationId: org.id } }))) await loadDemoData(org.id);
  return org;
}

export type DemoRole = "HR" | "CEO" | "MANAGER" | "EMPLOYEE";

/** A demo user for each role: the first active one, in the order the demo created them. */
export async function demoUser(role: DemoRole) {
  const org = await demoCompany();
  if (!org.active) return null;
  return db.user.findFirst({
    where: { organizationId: org.id, role, active: true },
    include: { employee: { select: { code: true } } },
    orderBy: { employee: { code: "asc" } },
  });
}
