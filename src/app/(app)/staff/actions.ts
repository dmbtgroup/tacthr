"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readSheet } from "read-excel-file/node";
import { db } from "@/lib/db";
import { boardDeptIds, isBoard, notInBoard } from "@/lib/board";
import { applyHandover, hasRoles, readHandover, rolesOf } from "@/lib/handover";
import { canManage, requireUser } from "@/lib/auth";
import { parseDate, latinDigits } from "@/lib/dates";
import { msg } from "@/lib/i18n/message";
import { recomputeOpen, syncPeriodFactors, syncSheets } from "@/lib/evaluations";
import { removeAiScores } from "@/lib/ai";
import { FormError, failWith, runForm } from "@/lib/form";

// The Staff tab's three pages: the staff list, the departments and the second and third scorers.
const PEOPLE = "/staff/people";
const DEPARTMENTS = "/staff/departments";
const SCORERS = "/staff/scorers";
const fail = failWith;
const done = (path: string, key: string, vars?: Record<string, string | number>) =>
  redirect(`${path}?notice=${encodeURIComponent(msg(key, vars))}`);

async function manager() {
  return requireUser(canManage);
}

function text(form: FormData, k: string) {
  return String(form.get(k) ?? "").trim();
}

/** Never lets a person end up managing themselves, directly or through others. */
async function createsLoop(orgId: string, employeeId: string, managerId: string | null) {
  let id = managerId;
  for (let i = 0; id && i < 100; i++) {
    if (id === employeeId) return true;
    const m = await db.employee.findFirst({ where: { id, organizationId: orgId }, select: { managerId: true } });
    id = m?.managerId ?? null;
  }
  return false;
}

type Staff = { id: string; departmentId: string | null; scorer2Id: string | null; scorer3Id: string | null };

/** The one scorer everyone in the group shares in that place (the scorer themself aside), if there is one. */
function sharedScorer(group: Staff[], field: "scorer2Id" | "scorer3Id") {
  const v = group.find((e) => e[field])?.[field];
  const rest = group.filter((e) => e.id !== v);
  return v && rest.length && rest.every((e) => e[field] === v) ? v : null;
}

/**
 * A new person's second and third scorers: those set with "Scorer for everyone" for their department, or else
 * for the whole company.
 */
function defaultScorers(staff: Staff[], departmentId: string | null) {
  const dept = departmentId ? staff.filter((e) => e.departmentId === departmentId) : [];
  const pick = (field: "scorer2Id" | "scorer3Id") => (dept.length ? sharedScorer(dept, field) : null) ?? sharedScorer(staff, field);
  return { scorer2Id: pick("scorer2Id"), scorer3Id: pick("scorer3Id") };
}

async function activeStaff(orgId: string): Promise<Staff[]> {
  return db.employee.findMany({
    where: { organizationId: orgId, active: true },
    select: { id: true, departmentId: true, scorer2Id: true, scorer3Id: true },
  });
}

const EDUCATION = ["DIPLOMA", "ASSOCIATE", "BACHELOR", "MASTER", "DOCTORATE"] as const;
type Education = (typeof EDUCATION)[number];

/** Refuses to go over the active staff the company's plan allows. */
async function checkLimit(orgId: string, allowed: number, adding: number) {
  const active = await db.employee.count({ where: { organizationId: orgId, active: true } });
  if (active + adding > allowed) fail("Your plan allows {max} active staff. Contact the system administrator to raise it.", { max: allowed });
}

async function runSaveEmployee(form: FormData) {
  const user = await manager();
  const orgId = user.org.id;
  const id = text(form, "id");
  const firstName = text(form, "firstName");
  const lastName = text(form, "lastName");
  if (!firstName || !lastName) fail("Enter the first and last name.");
  const code = latinDigits(text(form, "code")) || null;
  const email = text(form, "email").toLowerCase();
  const jobTitle = text(form, "jobTitle");
  const departmentId = text(form, "departmentId") || null;
  const startRaw = text(form, "startDate");
  const startDate = parseDate(startRaw);
  if (!code || !email || !jobTitle || !startRaw) fail("Fill in every field marked with a star.");
  // Everyone has a department except the person at the top, who has no supervisor (the CEO).
  if (!departmentId && text(form, "managerId")) fail("Choose the department. Only someone without a supervisor can have none.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("{email} isn't a valid email address.", { email });
  if (!startDate) fail("The start date {date} isn't a valid date.", { date: startRaw });
  const birthRaw = text(form, "birthDate");
  const birthDate = parseDate(birthRaw);
  if (birthRaw && !birthDate) fail("The date of birth {date} isn't a valid date.", { date: birthRaw });
  const nationalId = latinDigits(text(form, "nationalId")) || null;
  const experienceRaw = latinDigits(text(form, "priorExperience"));
  const priorExperience = experienceRaw ? Number(experienceRaw) : null;
  if (priorExperience != null && (!Number.isInteger(priorExperience) || priorExperience < 0))
    fail("Prior experience is a whole number of years, 0 or more.");
  const educationRaw = text(form, "education");
  const education = (EDUCATION as readonly string[]).includes(educationRaw) ? (educationRaw as Education) : null;
  const marriedRaw = text(form, "married");
  const managerId = text(form, "managerId") || null;
  if (departmentId && !(await db.department.findFirst({ where: { id: departmentId, organizationId: orgId } }))) fail("Department not found.");
  if (managerId && !(await db.employee.findFirst({ where: { id: managerId, organizationId: orgId } }))) fail("Supervisor not found.");
  if (id && (await createsLoop(orgId, id, managerId))) fail("A person can't be their own supervisor, directly or through others.");
  // Only the head of the company (e.g. the CEO) and the board of directors are without a supervisor.
  const board = await boardDeptIds(orgId);
  if (!managerId && (id ? !!form.get("active") : true) && !(departmentId && board.includes(departmentId))) {
    const head = await db.employee.findFirst({
      where: { organizationId: orgId, active: true, managerId: null, NOT: id ? { id } : undefined, ...notInBoard(board) },
      select: { firstName: true, lastName: true },
    });
    if (head) fail("Choose the supervisor. Only the head of the company, {name}, and the board of directors have none.", { name: `${head.firstName} ${head.lastName}` });
  }
  // The same new person sent again a moment later (Save pressed twice): already saved.
  const again =
    !id &&
    (await db.employee.findFirst({
      where: { organizationId: orgId, code, firstName, lastName, email, createdAt: { gte: new Date(Date.now() - 5 * 60_000) } },
    }));
  if (again) {
    revalidatePath("/staff", "layout");
    done(PEOPLE, "{name} saved.", { name: `${firstName} ${lastName}` });
  }
  const same = await db.employee.findFirst({ where: { organizationId: orgId, code, NOT: id ? { id } : undefined } });
  if (same) fail("Personnel number {code} is already used by {name}.", { code: code!, name: `${same.firstName} ${same.lastName}` });
  if (nationalId) {
    const twin = await db.employee.findFirst({ where: { organizationId: orgId, nationalId, NOT: id ? { id } : undefined } });
    if (twin) fail("National ID {id} is already used by {name}.", { id: nationalId, name: `${twin.firstName} ${twin.lastName}` });
  }
  const active = id ? !!form.get("active") : true;
  const data = {
    code,
    firstName,
    lastName,
    fatherName: text(form, "fatherName") || null,
    nationalId,
    idCardNo: latinDigits(text(form, "idCardNo")) || null,
    birthDate,
    married: marriedRaw === "yes" ? true : marriedRaw === "no" ? false : null,
    phone: latinDigits(text(form, "phone")) || null,
    email,
    address: text(form, "address") || null,
    jobTitle,
    departmentId,
    managerId,
    startDate,
    fullTime: !!form.get("fullTime"),
    education,
    fieldOfStudy: text(form, "fieldOfStudy") || null,
    priorExperience,
    active,
    // The AI switch is on the form only when the company has an AI.
    ...(form.get("aiField") ? { aiOff: !form.get("aiScored") } : {}),
  };
  if (id) {
    const e = await db.employee.findFirst({ where: { id, organizationId: orgId } });
    if (!e) fail("Person not found.");
    if (active && !e!.active) await checkLimit(orgId, user.org.allowedStaff, 1);
    // Someone leaving hands their roles to others first.
    const handover = !active && e!.active && hasRoles((await rolesOf(orgId, id)).roles) ? await readHandover(orgId, id, form) : null;
    await db.$transaction(async (tx) => {
      if (handover) await applyHandover(tx, orgId, id, handover);
      await tx.employee.update({ where: { id }, data });
      await syncSheets(tx, orgId, [id]);
      // Effectiveness factors can be for some departments or job titles only.
      if (e!.departmentId !== data.departmentId || (e!.jobTitle ?? "") !== (data.jobTitle ?? "")) await recomputeOpen(tx, orgId, [id]);
      await removeAiScores(tx, orgId);
    }, { timeout: 60_000 });
  } else {
    await checkLimit(orgId, user.org.allowedStaff, 1);
    await db.employee.create({ data: { ...data, ...defaultScorers(await activeStaff(orgId), departmentId), organizationId: orgId } });
  }
  revalidatePath("/staff", "layout");
  done(PEOPLE, "{name} saved.", { name: `${firstName} ${lastName}` });
}

const PLACES = [
  { field: "scorer2Id", prefix: "s2" },
  { field: "scorer3Id", prefix: "s3" },
] as const;

async function scorerOf(orgId: string, id: string) {
  const e = await db.employee.findFirst({ where: { id, organizationId: orgId } });
  if (!e) fail("Person not found.");
  return e!;
}

/** Who one person scores as second and third scorer: no one, everyone, chosen departments, or as it is. */
async function runSaveScorer(form: FormData) {
  const user = await manager();
  const orgId = user.org.id;
  const e = await scorerOf(orgId, String(form.get("id") ?? ""));
  const known = new Set((await db.department.findMany({ where: { organizationId: orgId }, select: { id: true } })).map((d) => d.id));
  const plan = PLACES.map(({ field, prefix }) => {
    const mode = String(form.get(`${prefix}mode`) ?? "keep");
    const depts = form.getAll(`${prefix}dept`).map(String).filter((d) => known.has(d));
    if (mode === "depts" && !depts.length) fail("Choose at least one department.");
    return { field, mode, depts };
  });
  await db.$transaction(async (tx) => {
    for (const { field, mode, depts } of plan) {
      if (mode === "none") await tx.employee.updateMany({ where: { organizationId: orgId, [field]: e.id }, data: { [field]: null } });
      if (mode === "all")
        await tx.employee.updateMany({ where: { organizationId: orgId, active: true, NOT: { id: e.id } }, data: { [field]: e.id } });
      if (mode === "depts") {
        await tx.employee.updateMany({
          where: { organizationId: orgId, [field]: e.id, OR: [{ departmentId: null }, { departmentId: { notIn: depts } }] },
          data: { [field]: null },
        });
        await tx.employee.updateMany({
          where: { organizationId: orgId, active: true, departmentId: { in: depts }, NOT: { id: e.id } },
          data: { [field]: e.id },
        });
      }
    }
    await syncSheets(tx, orgId);
  });
  revalidatePath("/staff", "layout");
  done(SCORERS, "{name} saved.", { name: `${e.firstName} ${e.lastName}` });
}

/** Stops one person being anyone's second or third scorer. */
async function runRemoveScorer(form: FormData) {
  const user = await manager();
  const orgId = user.org.id;
  const e = await scorerOf(orgId, String(form.get("id") ?? ""));
  await db.$transaction(async (tx) => {
    for (const { field } of PLACES) await tx.employee.updateMany({ where: { organizationId: orgId, [field]: e.id }, data: { [field]: null } });
    await syncSheets(tx, orgId);
  });
  revalidatePath("/staff", "layout");
  done(SCORERS, "{name} is no longer a second or third scorer.", { name: `${e.firstName} ${e.lastName}` });
}

/**
 * Makes one person the second or third scorer of all active staff or of one department. If some already
 * have another scorer in that place, nothing changes until the replacement is confirmed.
 */
async function runAssignScorer(form: FormData) {
  const user = await manager();
  const orgId = user.org.id;
  const scorerId = text(form, "scorerId");
  const slot = text(form, "slot") === "3" ? 3 : 2;
  const departmentId = text(form, "scope") === "department" ? text(form, "departmentId") : "";
  if (text(form, "scope") === "department" && !departmentId) fail("Choose the department.");
  const scorer = await db.employee.findFirst({ where: { id: scorerId, organizationId: orgId, active: true } });
  if (!scorer) fail("Choose the scorer.");
  if (departmentId && !(await db.department.findFirst({ where: { id: departmentId, organizationId: orgId } }))) fail("Department not found.");
  const field = slot === 2 ? "scorer2Id" : "scorer3Id";
  const where = { organizationId: orgId, active: true, NOT: { id: scorerId }, ...(departmentId ? { departmentId } : {}) };
  const conflicts = await db.employee.count({ where: { ...where, [field]: { not: null }, NOT: [{ id: scorerId }, { [field]: scorerId }] } });
  if (conflicts && !form.get("confirm")) {
    const q = new URLSearchParams({ replace: scorerId, slot: String(slot), ...(departmentId ? { dept: departmentId } : {}) });
    redirect(`${SCORERS}?${q}`);
  }
  const n = await db.$transaction(async (tx) => {
    const r = await tx.employee.updateMany({ where, data: { [field]: scorerId } });
    await syncSheets(tx, orgId);
    return r.count;
  });
  revalidatePath("/staff", "layout");
  done(SCORERS, slot === 2 ? "{name} is now the second scorer of {n} people." : "{name} is now the third scorer of {n} people.", {
    name: `${scorer!.firstName} ${scorer!.lastName}`,
    n,
  });
}

async function runDeleteEmployee(form: FormData) {
  const user = await manager();
  const id = text(form, "id");
  const e = await db.employee.findFirst({
    where: { id, organizationId: user.org.id },
    include: { _count: { select: { evaluations: true, sheets: true } } },
  });
  if (!e) fail("Person not found.");
  // Scored people and scorers stay on record; they're marked as left instead.
  if (e!._count.evaluations || e!._count.sheets)
    fail("{name} has scores on record. Untick Active instead of deleting.", { name: `${e!.firstName} ${e!.lastName}` });
  // Their roles go to others first.
  const handover = hasRoles((await rolesOf(user.org.id, id)).roles) ? await readHandover(user.org.id, id, form) : null;
  await db.$transaction(async (tx) => {
    if (handover) await applyHandover(tx, user.org.id, id, handover);
    await tx.employee.delete({ where: { id } });
  }, { timeout: 60_000 });
  revalidatePath("/staff", "layout");
  done(PEOPLE, "{name} deleted.", { name: `${e!.firstName} ${e!.lastName}` });
}

async function runSaveDepartment(form: FormData) {
  const user = await manager();
  const id = text(form, "id");
  const name = text(form, "name");
  if (!name) fail("Enter the department's name.");
  const same = await db.department.findFirst({ where: { organizationId: user.org.id, name, NOT: id ? { id } : undefined } });
  if (same) fail("There is already a department called {name}.", { name });
  if (id) await db.department.updateMany({ where: { id, organizationId: user.org.id }, data: { name } });
  else await db.department.create({ data: { organizationId: user.org.id, name } });
  revalidatePath("/staff", "layout");
  done(DEPARTMENTS, "Department {name} saved.", { name });
}

async function runDeleteDepartment(form: FormData) {
  const user = await manager();
  const id = text(form, "id");
  const d = await db.department.findFirst({ where: { id, organizationId: user.org.id } });
  if (!d) fail("Department not found.");
  await db.$transaction(async (tx) => {
    await tx.department.delete({ where: { id } });
    // Factors for this department only lose it; with nothing left they're for the whole company.
    for (const f of await tx.indicator.findMany({ where: { organizationId: user.org.id, deptIds: { has: id } } }))
      await tx.indicator.update({ where: { id: f.id }, data: { deptIds: f.deptIds.filter((x) => x !== id) } });
    // Also recomputes the department's people, who now have none.
    await syncPeriodFactors(tx, user.org.id);
  }, { timeout: 60_000 });
  revalidatePath("/staff", "layout");
  done(DEPARTMENTS, "Department {name} deleted.", { name: d!.name });
}

/**
 * Imports staff from an Excel sheet: personnel no., first name, last name, job title, department,
 * supervisor's personnel no., start date, full-time (yes/no), then father's name,
 * national ID, ID card no., date of birth, married (yes/no), phone, email, home address, education level,
 * field of study, prior experience. People are matched by personnel number: existing ones are updated,
 * new ones added; departments are created as needed.
 */
const NO = ["no", "n", "0", "false", "single", "part-time", "non", "célibataire", "temps partiel", "لا", "أعزب", "عزباء", "دوام جزئي"];

/** Education as written in a sheet, in English, French or Arabic. */
function educationOf(v: string): Education | null {
  const s = v.toLowerCase();
  if (!s) return null;
  if (/doct|phd|دكتوراه|دكتوراة/.test(s)) return "DOCTORATE";
  if (/master|maîtrise|maitrise|ماجستير/.test(s)) return "MASTER";
  if (/bachel|licence|baccalauréat universitaire|بكالوريوس|ليسانس/.test(s)) return "BACHELOR";
  if (/associate|bts|dut|دبلوم عال|دبلوم متوسط/.test(s)) return "ASSOCIATE";
  return "DIPLOMA";
}

async function runImportStaff(form: FormData) {
  const user = await manager();
  const orgId = user.org.id;
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) fail("Choose an Excel file.");
  let rows: unknown[][];
  try {
    rows = (await readSheet(Buffer.from(await (file as File).arrayBuffer()))) as unknown[][];
  } catch {
    return fail("The file couldn't be read. Save it as an Excel .xlsx file and try again.");
  }
  const body = rows.slice(1).filter((r) => r.some((c) => c != null && String(c).trim()));
  if (!body.length) fail("The sheet has no rows under its heading.");

  const cell = (r: unknown[], i: number) => (r[i] == null ? "" : latinDigits(String(r[i])).trim());
  const errors: string[] = [];
  const parsed = body.map((r, i) => {
    const raw = r[6];
    const startDate = raw instanceof Date ? new Date(Date.UTC(raw.getFullYear(), raw.getMonth(), raw.getDate())) : parseDate(cell(r, 6));
    if (cell(r, 6) && !startDate) errors.push(msg("Row {row}: the start date {date} isn't valid.", { row: i + 2, date: cell(r, 6) }));
    if (!cell(r, 1) || !cell(r, 2)) errors.push(msg("Row {row}: first and last name are needed.", { row: i + 2 }));
    const ft = cell(r, 7).toLowerCase();
    const date = (i: number) => {
      const v = r[i];
      return v instanceof Date ? new Date(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate())) : parseDate(cell(r, i));
    };
    const birthDate = date(11);
    if (cell(r, 11) && !birthDate) errors.push(msg("Row {row}: the date of birth {date} isn't valid.", { row: i + 2, date: cell(r, 11) }));
    const email = cell(r, 14).toLowerCase();
    if (!cell(r, 0) || !email || !cell(r, 3) || !startDate)
      errors.push(msg("Row {row}: personnel no., job title, start date and email are needed.", { row: i + 2 }));
    else if (!String(r[4] ?? "").trim() && cell(r, 5))
      errors.push(msg("Row {row}: the department is needed for someone with a supervisor.", { row: i + 2 }));
    else if (cell(r, 5) && cell(r, 5) === cell(r, 0))
      errors.push(msg("Row {row}: a person can't be their own supervisor.", { row: i + 2 }));
    const yes = (v: string) => (v ? !NO.includes(v.toLowerCase()) : null);
    const exp = cell(r, 18);
    return {
      fatherName: String(r[8] ?? "").trim() || null,
      nationalId: cell(r, 9) || null,
      idCardNo: cell(r, 10) || null,
      birthDate,
      married: yes(cell(r, 12)),
      phone: cell(r, 13) || null,
      email,
      address: String(r[15] ?? "").trim() || null,
      education: educationOf(cell(r, 16)),
      fieldOfStudy: String(r[17] ?? "").trim() || null,
      priorExperience: exp && Number.isInteger(Number(exp)) ? Number(exp) : null,
      code: cell(r, 0) || null,
      firstName: String(r[1] ?? "").trim(),
      lastName: String(r[2] ?? "").trim(),
      jobTitle: String(r[3] ?? "").trim() || null,
      department: String(r[4] ?? "").trim(),
      managerCode: cell(r, 5) || null,
      startDate,
      fullTime: !NO.includes(ft),
    };
  });
  // A supervisor must be in the sheet or already in the company.
  const sheetCodes = new Set(parsed.map((p) => p.code).filter(Boolean));
  const outside = [...new Set(parsed.map((p) => p.managerCode).filter((c): c is string => !!c && !sheetCodes.has(c)))];
  const found = new Set(
    (await db.employee.findMany({ where: { organizationId: orgId, code: { in: outside } }, select: { code: true } })).map((e) => e.code),
  );
  parsed.forEach((p, i) => {
    if (p.managerCode && !sheetCodes.has(p.managerCode) && !found.has(p.managerCode))
      errors.push(msg("Row {row}: no one has the supervisor's personnel no. {code}.", { row: i + 2, code: p.managerCode }));
  });
  // Only the head of the company is without a supervisor (one in the sheet and the company together),
  // besides the board of directors.
  if (!errors.length) {
    const heads = parsed.flatMap((p, i) => (p.managerCode || isBoard(p.department) ? [] : [i + 2]));
    const others = await db.employee.findMany({
      where: { organizationId: orgId, active: true, managerId: null, code: { notIn: [...sheetCodes] as string[] }, ...notInBoard(await boardDeptIds(orgId)) },
      select: { firstName: true, lastName: true },
    });
    if (heads.length && others.length)
      errors.push(msg("Row {row}: the supervisor's personnel no. is needed. Only the head of the company, {name}, and the board of directors have none.", { row: heads[0], name: `${others[0].firstName} ${others[0].lastName}` }));
    else if (heads.length > 1)
      errors.push(msg("Rows {rows} have no supervisor. Only the head of the company and the board of directors can have none.", { rows: heads.join(", ") }));
  }
  if (errors.length) throw new FormError(errors[0]);

  const known = new Set(
    (await db.employee.findMany({ where: { organizationId: orgId, code: { in: parsed.map((p) => p.code!).filter(Boolean) } }, select: { code: true } })).map(
      (e) => e.code,
    ),
  );
  await checkLimit(orgId, user.org.allowedStaff, parsed.filter((p) => !p.code || !known.has(p.code)).length);

  let added = 0;
  let updated = 0;
  const before = await activeStaff(orgId);
  await db.$transaction(async (tx) => {
    const deptIds = new Map<string, string>();
    for (const p of parsed) {
      if (!p.department || deptIds.has(p.department)) continue;
      const d = await tx.department.upsert({
        where: { organizationId_name: { organizationId: orgId, name: p.department } },
        update: {},
        create: { organizationId: orgId, name: p.department },
      });
      deptIds.set(p.department, d.id);
    }
    const byCode = new Map<string, string>();
    const moved: string[] = [];
    for (const p of parsed) {
      const { department, managerCode, code, ...fields } = p;
      void managerCode;
      const data = { ...fields, departmentId: department ? deptIds.get(department)! : null };
      const existing = p.code ? await tx.employee.findFirst({ where: { organizationId: orgId, code: p.code } }) : null;
      const e = existing
        ? await tx.employee.update({ where: { id: existing.id }, data })
        : await tx.employee.create({ data: { ...data, ...defaultScorers(before, data.departmentId), organizationId: orgId, code } });
      if (existing && (existing.departmentId !== e.departmentId || (existing.jobTitle ?? "") !== (e.jobTitle ?? ""))) moved.push(e.id);
      if (existing) updated++;
      else added++;
      if (p.code) byCode.set(p.code, e.id);
    }
    // Supervisors once everyone exists, so a sheet can list them in any order.
    for (const p of parsed) {
      if (!p.code || !p.managerCode) continue;
      const managerId =
        byCode.get(p.managerCode) ?? (await tx.employee.findFirst({ where: { organizationId: orgId, code: p.managerCode } }))?.id;
      if (managerId && managerId !== byCode.get(p.code)) await tx.employee.update({ where: { id: byCode.get(p.code)! }, data: { managerId } });
    }
    await syncSheets(tx, orgId);
    if (moved.length) await recomputeOpen(tx, orgId, moved);
  }, { timeout: 60_000 });
  revalidatePath("/staff", "layout");
  done(PEOPLE, "Import done: {added} added, {updated} updated.", { added, updated });
}

export async function saveEmployee(form: FormData) {
  return runForm(form, PEOPLE, () => runSaveEmployee(form));
}

export async function assignScorer(form: FormData) {
  return runForm(form, SCORERS, () => runAssignScorer(form));
}

export async function deleteEmployee(form: FormData) {
  return runForm(form, PEOPLE, () => runDeleteEmployee(form));
}

export async function saveDepartment(form: FormData) {
  return runForm(form, DEPARTMENTS, () => runSaveDepartment(form));
}

export async function deleteDepartment(form: FormData) {
  return runForm(form, DEPARTMENTS, () => runDeleteDepartment(form));
}

export async function importStaff(form: FormData) {
  return runForm(form, PEOPLE, () => runImportStaff(form));
}

export async function saveScorer(form: FormData) {
  return runForm(form, SCORERS, () => runSaveScorer(form));
}

export async function removeScorer(form: FormData) {
  return runForm(form, SCORERS, () => runRemoveScorer(form));
}
