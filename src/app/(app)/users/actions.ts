"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { msg } from "@/lib/i18n/message";
import { failWith, runForm } from "@/lib/form";
import { syncSheets } from "@/lib/evaluations";

const fail = failWith;
const done = (key: string, vars?: Record<string, string | number>) => redirect(`/users?notice=${encodeURIComponent(msg(key, vars))}`);

const ROLES: Role[] = ["HR", "CEO", "MANAGER", "EMPLOYEE"];

async function runSaveUser(form: FormData) {
  const me = await requireUser(canManage);
  const orgId = me.org.id;
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const role = String(form.get("role")) as Role;
  const employeeId = String(form.get("employeeId") ?? "") || null;
  if (!name || !email) fail("Enter the name and email.");
  if (!ROLES.includes(role)) fail("Choose a role.");
  if (!id && password.length < 8) fail("Passwords need at least 8 characters.");
  if (id && password && password.length < 8) fail("Passwords need at least 8 characters.");
  const same = await db.user.findFirst({ where: { organizationId: orgId, email, NOT: id ? { id } : undefined } });
  if (same) fail("{email} already has an account here.", { email });
  if (employeeId) {
    const e = await db.employee.findFirst({ where: { id: employeeId, organizationId: orgId }, include: { user: true } });
    if (!e) fail("Person not found.");
    if (e!.user && e!.user.id !== id) fail("{name} already has an account.", { name: `${e!.firstName} ${e!.lastName}` });
  }
  if ((role === "MANAGER" || role === "EMPLOYEE") && !employeeId) fail("Link managers and employees to their staff record.");

  const data = { name, email, role, employeeId };
  if (id) {
    const u = await db.user.findFirst({ where: { id, organizationId: orgId } });
    if (!u) fail("User not found.");
    const active = !!form.get("active");
    if (id === me.id && (!active || !(role === "HR" || role === "CEO"))) fail("You can't remove your own access.");
    await db.user.update({
      where: { id },
      data: {
        ...data,
        active,
        // A password set for someone else is temporary: they choose their own at the next sign-in.
        ...(password ? { passwordHash: await bcrypt.hash(password, 10), mustChangePassword: id !== me.id } : {}),
      },
    });
  } else {
    await db.user.create({ data: { ...data, organizationId: orgId, passwordHash: await bcrypt.hash(password, 10), mustChangePassword: true } });
  }
  revalidatePath("/users");
  done("{name} saved.", { name });
}

async function runDeleteUser(form: FormData) {
  const me = await requireUser(canManage);
  const id = String(form.get("id"));
  if (id === me.id) fail("You can't delete your own account.");
  const u = await db.user.findFirst({ where: { id, organizationId: me.org.id } });
  if (!u) fail("User not found.");
  await db.user.delete({ where: { id } });
  revalidatePath("/users");
  done("{name} deleted.", { name: u!.name });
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
  const me = await requireUser(canManage);
  const orgId = me.org.id;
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
  revalidatePath("/users");
  revalidatePath("/staff");
  done("{name} saved.", { name: `${e.firstName} ${e.lastName}` });
}

/** Stops one person being anyone's second or third scorer. */
async function runRemoveScorer(form: FormData) {
  const me = await requireUser(canManage);
  const orgId = me.org.id;
  const e = await scorerOf(orgId, String(form.get("id") ?? ""));
  await db.$transaction(async (tx) => {
    for (const { field } of PLACES) await tx.employee.updateMany({ where: { organizationId: orgId, [field]: e.id }, data: { [field]: null } });
    await syncSheets(tx, orgId);
  });
  revalidatePath("/users");
  revalidatePath("/staff");
  done("{name} is no longer a second or third scorer.", { name: `${e.firstName} ${e.lastName}` });
}

export async function saveUser(form: FormData) {
  return runForm(form, "/users", () => runSaveUser(form));
}

export async function deleteUser(form: FormData) {
  return runForm(form, "/users", () => runDeleteUser(form));
}

export async function saveScorer(form: FormData) {
  return runForm(form, "/users", () => runSaveScorer(form));
}

export async function removeScorer(form: FormData) {
  return runForm(form, "/users", () => runRemoveScorer(form));
}
