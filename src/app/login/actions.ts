"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { endSession, getSession, startSession } from "@/lib/auth";
import { msg } from "@/lib/i18n/message";

/** Wrong passwords in a row before the account waits, and how long it waits. */
const MAX_TRIES = 5;
const LOCK_MINUTES = 15;
/** A password a person chooses themselves. */
const MIN_PASSWORD = 10;

/** Where an account opens: the platform, a new password to choose, or its company. */
function landing(u: { isPlatformAdmin: boolean; organizationId: string | null; mustChangePassword: boolean }) {
  if (u.mustChangePassword) return "/password";
  return u.isPlatformAdmin && !u.organizationId ? "/platform" : "/home";
}

/**
 * One sign-in page for everyone. The email and password find the person's accounts: one company opens
 * straight away, several ask which one, and the platform admin goes to the platform.
 */
export async function signIn(form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const keep = form.get("keep") === "on";
  const back = String(form.get("back") ?? "") === "/fa/signin" ? "/fa/signin" : "/signin";
  const retry = (error: string) => redirect(`${back}?error=${error}`);

  const users = email
    ? await db.user.findMany({
        where: { email, active: true },
        include: { organization: { select: { active: true } } },
      })
    : [];
  const now = new Date();
  if (users.some((u) => u.lockedUntil && u.lockedUntil > now)) retry("locked");

  const matched = [];
  for (const u of users) if (await bcrypt.compare(password, u.passwordHash)) matched.push(u);
  if (!matched.length) {
    // Every account with this email counts the wrong password; the fifth makes them wait.
    if (users.length) {
      const tries = Math.max(...users.map((u) => u.failedLogins)) + 1;
      await db.user.updateMany({
        where: { email },
        data: tries >= MAX_TRIES ? { failedLogins: 0, lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60_000) } : { failedLogins: tries },
      });
      if (tries >= MAX_TRIES) retry("locked");
    }
    retry("1");
  }
  await db.user.updateMany({ where: { email }, data: { failedLogins: 0, lockedUntil: null } });

  const open = matched.filter((u) => !u.organization || u.organization.active);
  if (!open.length) retry("suspended");
  const accounts = open.map((u) => u.id);
  if (open.length === 1) {
    await startSession({ userId: open[0].id, accounts, keep });
    redirect(landing(open[0]));
  }
  await startSession({ userId: null, accounts, keep });
  redirect("/choose");
}

/** Opens one of the companies this sign-in found: from "Choose your company" or the switch menu. */
export async function chooseAccount(form: FormData) {
  const session = await getSession();
  const id = String(form.get("id") ?? "");
  if (!session || !session.accounts.includes(id)) redirect("/signin");
  const u = await db.user.findFirst({
    where: { id, active: true },
    select: { id: true, isPlatformAdmin: true, organizationId: true, mustChangePassword: true, organization: { select: { active: true } } },
  });
  if (!u || (u.organization && !u.organization.active)) redirect("/choose");
  await startSession({ ...session, userId: u!.id });
  redirect(landing(u!));
}

/** The first sign-in with a password set by HR or the platform: the person chooses their own. */
export async function setOwnPassword(form: FormData) {
  const session = await getSession();
  if (!session?.userId) redirect("/signin");
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  const back = (error: string) => redirect(`/password?error=${encodeURIComponent(error)}`);
  const u = await db.user.findUnique({ where: { id: session!.userId! } });
  if (!u || !u.active) redirect("/signin");
  if (!(await bcrypt.compare(current, u!.passwordHash))) back(msg("Your current password isn't right."));
  if (next.length < MIN_PASSWORD) back(msg("Passwords need at least 10 characters."));
  if (next !== confirm) back(msg("The two new passwords are different."));
  if (next === current) back(msg("Choose a password different from the one you were given."));
  await db.user.update({ where: { id: u!.id }, data: { passwordHash: await bcrypt.hash(next, 10), mustChangePassword: false } });
  redirect(landing({ ...u!, mustChangePassword: false }));
}

export async function logout() {
  await endSession();
  redirect("/");
}
