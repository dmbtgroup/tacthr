import { NextResponse, type NextRequest } from "next/server";
import { isLang, LANG_COOKIE } from "@/lib/i18n";
import { twinOf } from "@/lib/site";

/** The public pages' EN | FR | ع switch: remembers the choice and opens the same page in that language. */
export function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to");
  const from = req.nextUrl.searchParams.get("from") ?? "/";
  const lang = isLang(to) ? to : "en";
  // The sign-in steps (choose a company, a new password) have one address in both languages.
  const target = /^\/(choose|password)$/.test(from) ? from : twinOf(from.startsWith("/") ? from : "/", lang);
  const res = NextResponse.redirect(new URL(target, req.url));
  res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}
