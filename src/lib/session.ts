import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "thr_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12;
/** "Keep me signed in": 30 days on that browser. */
export const KEEP_TTL_SECONDS = 60 * 60 * 24 * 30;
/** Set by the middleware on the public pages (/, /fa, /pricing…): the language of that address. */
export const PAGE_LANG_HEADER = "x-page-lang";

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set (at least 16 characters)");
  return new TextEncoder().encode(s);
}

export type SessionData = {
  /** The account in use; empty while a person with several companies hasn't chosen one yet. */
  userId: string | null;
  /** Every account this sign-in opened (the same email and password in several companies). */
  accounts: string[];
  /** "Keep me signed in": the session lasts 30 days instead of ending with the browser. */
  keep: boolean;
  /** The company a platform admin has opened from the platform, if any. */
  viewOrg?: string | null;
};

export async function signSession(data: SessionData): Promise<string> {
  const jwt = new SignJWT({ acc: data.accounts, keep: data.keep, ...(data.viewOrg ? { view: data.viewOrg } : {}) }).setProtectedHeader({ alg: "HS256" });
  if (data.userId) jwt.setSubject(data.userId);
  return jwt
    .setIssuedAt()
    .setExpirationTime(`${data.keep ? KEEP_TTL_SECONDS : SESSION_TTL_SECONDS}s`)
    .sign(secret());
}

/** Reads a valid session token, or null. */
export async function readSession(token: string | undefined): Promise<SessionData | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const sub = payload.sub ?? null;
    const acc = Array.isArray(payload.acc) ? payload.acc.filter((x): x is string => typeof x === "string") : [];
    return { userId: sub, accounts: acc.length ? acc : sub ? [sub] : [], keep: payload.keep === true, viewOrg: typeof payload.view === "string" ? payload.view : null };
  } catch {
    return null;
  }
}

/** Returns the user id stored in a valid session token, or null. */
export async function verifySession(token: string | undefined): Promise<string | null> {
  return (await readSession(token))?.userId ?? null;
}
