import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { EvalMode, Frequency, Role } from "@prisma/client";
import { db } from "./db";
import { BASE_PATH } from "./paths";
import { KEEP_TTL_SECONDS, readSession, SESSION_COOKIE, signSession, type SessionData } from "./session";

export type OrgInfo = {
  id: string;
  slug: string;
  name: string;
  mode: EvalMode;
  frequency: Frequency;
  allowedStaff: number;
  efficiencyShare: number;
  languages: string[];
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  isPlatformAdmin: boolean;
  role: Role;
  /** The user's own staff record, if linked. */
  employeeId: string | null;
  org: OrgInfo | null;
  /** A platform admin inside a company opened from the platform (with HR's rights there). */
  viewing: boolean;
};

export type OrgUser = SessionUser & { org: OrgInfo };

const ORG_FIELDS = { id: true, slug: true, name: true, mode: true, frequency: true, allowedStaff: true, efficiencyShare: true, languages: true, active: true } as const;

/** The session cookie's contents, or null when signed out. */
export const getSession = cache(async (): Promise<SessionData | null> => readSession((await cookies()).get(SESSION_COOKIE)?.value));

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getSession();
  const userId = session?.userId;
  if (!userId) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      organization: { select: ORG_FIELDS },
    },
  });
  if (!user || !user.active || user.mustChangePassword) return null;
  if (user.organization && !user.organization.active) return null;
  // A platform admin can open any company from the platform; there they have HR's rights.
  const viewed =
    user.isPlatformAdmin && !user.organizationId && session?.viewOrg
      ? await db.organization.findUnique({ where: { id: session.viewOrg }, select: ORG_FIELDS })
      : null;
  const o = viewed ?? user.organization;
  return {
    viewing: !!viewed,
    id: user.id,
    name: user.name,
    email: user.email,
    isPlatformAdmin: user.isPlatformAdmin,
    role: viewed ? "HR" : user.role,
    employeeId: viewed ? null : user.employeeId,
    org: o
      ? {
          id: o.id,
          slug: o.slug,
          name: o.name,
          mode: o.mode,
          frequency: o.frequency,
          allowedStaff: o.allowedStaff,
          efficiencyShare: o.efficiencyShare,
          languages: o.languages,
        }
      : null,
  };
});

/** HR and the CEO manage the company: staff, users, periods, factors, settings. */
export function canManage(u: SessionUser) {
  return u.role === "HR" || u.role === "CEO";
}

/** Anyone linked to a staff record can be a scorer; managers, HR and the CEO also follow their people. */
export function canScore(u: SessionUser) {
  return u.role !== "EMPLOYEE" || !!u.employeeId;
}

/** Requires a signed-in member of a company; `allowed` gates the page or action. */
export async function requireUser(allowed?: (user: OrgUser) => boolean): Promise<OrgUser> {
  const user = await getCurrentUser();
  if (!user) await toSignIn();
  if (!user!.org) redirect("/platform");
  const orgUser = user as OrgUser;
  if (allowed && !allowed(orgUser)) redirect("/home");
  return orgUser;
}

export async function requirePlatformAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) await toSignIn();
  if (!user!.isPlatformAdmin) redirect("/home");
  return user!;
}

/**
 * With no usable account: a new password still to choose, a company still to choose, or the sign-in page.
 */
async function toSignIn(): Promise<never> {
  const session = await getSession();
  if (session?.userId) {
    const u = await db.user.findUnique({ where: { id: session.userId }, select: { mustChangePassword: true, active: true } });
    if (u?.active && u.mustChangePassword) redirect("/password");
  }
  if (session && !session.userId && session.accounts.length > 1) redirect("/choose");
  redirect("/signin");
}

export async function startSession(data: SessionData) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession(data), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: BASE_PATH || "/",
    // Without "Keep me signed in" the cookie ends with the browser.
    ...(data.keep ? { maxAge: KEEP_TTL_SECONDS } : {}),
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete({ name: SESSION_COOKIE, path: BASE_PATH || "/" });
}

/** The companies this sign-in opened, for "Choose your company" and the switch menu. */
export async function myAccounts() {
  const session = await getSession();
  if (!session?.accounts.length) return [];
  const users = await db.user.findMany({
    where: { id: { in: session.accounts }, active: true, OR: [{ organization: { active: true } }, { isPlatformAdmin: true }] },
    select: { id: true, role: true, isPlatformAdmin: true, organization: { select: { name: true } } },
  });
  return users
    .map((u) => ({ id: u.id, role: u.role, platform: u.isPlatformAdmin && !u.organization, company: u.organization?.name ?? null }))
    .sort((a, b) => (a.company ?? "").localeCompare(b.company ?? ""));
}
