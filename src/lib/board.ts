import { db } from "./db";

/**
 * The board of directors' department, found by its name: its members, like the head of the company,
 * may have no supervisor.
 */
const BOARD = ["هیئت مدیره", "هیات مدیره", "board of directors", "conseil d'administration", "مجلس الإدارة", "مجلس الادارة"].map(norm);

function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/[\s\u200c\-_'’]/g, "");
}

export function isBoard(name: string | null | undefined) {
  if (!name) return false;
  const n = norm(name);
  return n === "board" || BOARD.some((b) => n.includes(b));
}

/** The ids of the company's board departments. */
export async function boardDeptIds(organizationId: string) {
  const depts = await db.department.findMany({ where: { organizationId }, select: { id: true, name: true } });
  return depts.filter((d) => isBoard(d.name)).map((d) => d.id);
}

/** Staff outside the board (people with no department included). */
export function notInBoard(ids: string[]) {
  return { OR: [{ departmentId: null }, { departmentId: { notIn: ids } }] };
}
