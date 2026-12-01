import { NextResponse, type NextRequest } from "next/server";
import { startSession } from "@/lib/auth";
import { demoUser, type DemoRole } from "@/lib/demo";
import { isLang, LANG_COOKIE } from "@/lib/i18n";

const ROLES: DemoRole[] = ["HR", "CEO", "MANAGER", "EMPLOYEE"];

/**
 * The home page's demo card: /demo/start?role=MANAGER&lang=fa signs the visitor in to the demo company as
 * that person (the demo only, no password) and opens it in the page's language.
 */
export async function GET(req: NextRequest) {
  const role = req.nextUrl.searchParams.get("role") as DemoRole;
  const lang = req.nextUrl.searchParams.get("lang");
  const user = ROLES.includes(role) ? await demoUser(role) : null;
  if (!user) return NextResponse.redirect(new URL("/try", req.url));
  await startSession({ userId: user.id, accounts: [user.id], keep: false });
  const res = NextResponse.redirect(new URL("/home", req.url));
  if (isLang(lang)) res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}
