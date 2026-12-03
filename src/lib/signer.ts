import { db } from "./db";

/** The company's HR users, first first: the ones who may sign reports. */
export function hrUsers(organizationId: string) {
  return db.user.findMany({
    where: { organizationId, role: "HR", active: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
}

/** Who signs the company's reports: the chosen HR user while still HR and active, else the first HR user. */
export async function reportSigner(organizationId: string, chosenId: string | null) {
  const hr = await hrUsers(organizationId);
  return hr.find((u) => u.id === chosenId) ?? hr[0] ?? null;
}
