import "server-only";
import bcrypt from "bcryptjs";
import type { EvalMode, Frequency, Prisma } from "@prisma/client";
import { db } from "./db";
import { CURRENT_FACTORS, STANDARD_EFFECTIVENESS } from "./defaults";
import { syncPeriodFactors } from "./evaluations";

type Tx = Prisma.TransactionClient;

/**
 * Gives a company the default factors: the 12 efficiency and 4 effectiveness factors, locked in mode B
 * (standard) and editable in mode A (own). In AI mode there are none until HR accepts the AI's
 * suggestions. Open periods take them too.
 */
export async function seedFactors(tx: Tx, organizationId: string, mode: EvalMode) {
  await tx.indicator.deleteMany({ where: { organizationId } });
  const locked = mode === "STANDARD";
  if (mode !== "AI")
    await tx.indicator.createMany({
      data: [
        ...CURRENT_FACTORS.map((f, i) => ({ organizationId, kind: "EFFICIENCY" as const, ...f, locked, position: i })),
        ...STANDARD_EFFECTIVENESS.map((f, i) => ({ organizationId, kind: "EFFECTIVENESS" as const, ...f, locked, position: i })),
      ],
    });
  await syncPeriodFactors(tx, organizationId);
}

export async function createCompany(input: {
  name: string;
  slug: string;
  mode: EvalMode;
  frequency: Frequency;
  allowedStaff: number;
  languages: string[];
  isDemo: boolean;
  admin: { name: string; email: string; password: string };
}) {
  const passwordHash = await bcrypt.hash(input.admin.password, 10);
  return db.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: {
        name: input.name,
        slug: input.slug,
        mode: input.mode,
        frequency: input.frequency,
        allowedStaff: input.allowedStaff,
        languages: input.languages,
        isDemo: input.isDemo,
      },
    });
    await seedFactors(tx, org.id, input.mode);
    await tx.user.create({
      data: { organizationId: org.id, name: input.admin.name, email: input.admin.email, passwordHash, mustChangePassword: true, role: "HR" },
    });
    return org;
  });
}
