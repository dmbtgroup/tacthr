import { NextResponse, type NextRequest } from "next/server";
import { isLang, LANG_COOKIE } from "@/lib/i18n";
import { twinOf } from "@/lib/site";

/** The public pages' EN | فا switch: remembers the choice and opens the same page in that language. */
export function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to");
  const from = req.nextUrl.searchParams.get("from") ?? "/";
  const lang = isLang(to) ? to : "en";
  const res = NextResponse.redirect(new URL(twinOf(from.startsWith("/") ? from : "/", lang), req.url));
  res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}
