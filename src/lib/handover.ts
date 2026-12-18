import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { isBoard } from "./board";
import { failWith } from "./form";
import { syncSheets } from "./evaluations";

/**
 * What a person is responsible for, which someone else takes over before they leave or are deleted:
 * being the head of the company, supervising people, and being their second or third scorer.
 */
export type Roles = { head: boolean; reports: number; scorer2: number; scorer3: number };

type Row = { id: string; active: boolean; managerId: string | null; scorer2Id: string | null; scorer3Id: string | null; departmentId: string | null };

/** The roles, from the company's staff (all of them, left included) and its departments. */
export function rolesFrom(id: string, staff: Row[], departments: { id: string; name: string }[]): Roles {
  const me = staff.find((e) => e.id === id);
  const board = new Set(departments.filter((d) => isBoard(d.name)).map((d) => d.id));
  const active = staff.filter((e) => e.active && e.id !== id);
  return {
    head: !!me && me.active && !me.managerId && !(me.departmentId && board.has(me.departmentId)) && active.length > 0,
    reports: active.filter((e) => e.managerId === id).length,
    scorer2: active.filter((e) => e.scorer2Id === id).length,
    scorer3: active.filter((e) => e.scorer3Id === id).length,
  };
}

export async function rolesOf(orgId: string, id: string) {
  const [staff, departments] = await Promise.all([
    db.employee.findMany({ where: { organizationId: orgId }, select: { id: true, active: true, managerId: true, scorer2Id: true, scorer3Id: true, departmentId: true } }),
    db.department.findMany({ where: { organizationId: orgId }, select: { id: true, name: true } }),
  ]);
  return { roles: rolesFrom(id, staff, departments), staff };
}

export const hasRoles = (r: Roles) => r.head || r.reports > 0 || r.scorer2 > 0 || r.scorer3 > 0;

export type Handover = { manager: string | null; scorer2: string | null | undefined; scorer3: string | null | undefined };

/** Reads and checks who takes over each role (fields newManager, newScorer2, newScorer3; "none" for no one). */
export async function readHandover(orgId: string, id: string, form: FormData): Promise<Handover> {
  const { roles: r, staff } = await rolesOf(orgId, id);
  const pick = (k: string) => String(form.get(k) ?? "");
  const byId = new Map(staff.map((e) => [e.id, e]));
  const someone = (pid: string) => {
    const p = byId.get(pid);
    if (!p || !p.active || pid === id) failWith("Person not found.");
    return pid;
  };
  let manager: string | null = null;
  if (r.head || r.reports) {
    const m = pick("newManager");
    if (!m) r.head ? failWith("Choose the new head of the company.") : failWith("Choose the new supervisor of {n} people.", { n: r.reports });
    manager = someone(m);
    // Someone further below would end up supervising their own supervisor (the head's successor moves to the top).
    if (!r.head) {
      let up = byId.get(manager)?.managerId ?? null;
      for (let i = 0; up && i < 100; i++) {
        if (up === id && byId.get(manager)?.managerId !== id) failWith("The new supervisor is below this person through others. Choose someone else.");
        up = byId.get(up)?.managerId ?? null;
      }
    }
  }
  const scorer = (k: string, n: number) => {
    if (!n) return undefined;
    const v = pick(k);
    if (!v) failWith(k === "newScorer2" ? "Choose the new second scorer of {n} people." : "Choose the new third scorer of {n} people.", { n });
    return v === "none" ? null : someone(v);
  };
  return { manager, scorer2: scorer("newScorer2", r.scorer2), scorer3: scorer("newScorer3", r.scorer3) };
}

/** Hands the roles over, then moves the unfinished score sheets in open periods to the new holders. */
export async function applyHandover(tx: Prisma.TransactionClient, orgId: string, id: string, h: Handover) {
  const me = await tx.employee.findUniqueOrThrow({ where: { id }, select: { managerId: true } });
  const affected = (
    await tx.employee.findMany({
      where: { organizationId: orgId, OR: [{ managerId: id }, { scorer2Id: id }, { scorer3Id: id }] },
      select: { id: true },
    })
  ).map((e) => e.id);
  if (h.manager) {
    const m = h.manager;
    const mine = await tx.employee.findUniqueOrThrow({ where: { id: m }, select: { managerId: true } });
    // The successor of the head of the company takes the top; someone directly below moves up a level.
    if (!me.managerId) await tx.employee.update({ where: { id: m }, data: { managerId: null } });
    else if (mine.managerId === id) await tx.employee.update({ where: { id: m }, data: { managerId: me.managerId } });
    await tx.employee.updateMany({ where: { organizationId: orgId, managerId: id, NOT: { id: m } }, data: { managerId: m } });
    affected.push(m);
  }
  for (const [field, to] of [["scorer2Id", h.scorer2], ["scorer3Id", h.scorer3]] as const) {
    if (to === undefined) continue;
    await tx.employee.updateMany({ where: { organizationId: orgId, [field]: id, ...(to ? { NOT: { id: to } } : {}) }, data: { [field]: to } });
    // No one scores themselves.
    if (to) await tx.employee.updateMany({ where: { organizationId: orgId, [field]: id, id: to }, data: { [field]: null } });
  }
  await syncSheets(tx, orgId, [...new Set(affected)]);
}
