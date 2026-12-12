import { NextResponse, type NextRequest } from "next/server";
import { PAGE_LANG_HEADER, readSession, SESSION_COOKIE } from "@/lib/session";
import { langOfPath, twinOf } from "@/lib/site";

/** The app's own pages, which need a session; the rest is public. */
const PROTECTED = /^\/(choose|password|home|staff|users|settings|factors|evaluations|salaries|reports|people|me|alerts|notifications|platform|account|api)(\/|$)/;

/** Everything but the public pages stays out of search engines. */
function noindex(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // The nightly demo reset checks its own secret.
  if (path.startsWith("/api/cron/")) return noindex(NextResponse.next());
  if (path === "/robots.txt" || path === "/sitemap.xml") return NextResponse.next();

  // The former Persian pages now go to the English ones.
  if (path === "/fa" || path.startsWith("/fa/")) {
    const url = req.nextUrl.clone();
    url.pathname = path.slice(3) || "/";
    return NextResponse.redirect(url, 301);
  }

  // Public pages: one address per language. The English address sends a visitor who chose French or Arabic to the twin.
  const pageLang = langOfPath(path);
  if (pageLang) {
    const chosen = req.cookies.get("lang")?.value;
    if (pageLang === "en" && (chosen === "fr" || chosen === "ar")) {
      const url = req.nextUrl.clone();
      url.pathname = twinOf(path, chosen);
      return NextResponse.redirect(url);
    }
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set(PAGE_LANG_HEADER, pageLang);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  if (!PROTECTED.test(path)) return noindex(NextResponse.next());
  if (!(await readSession(req.cookies.get(SESSION_COOKIE)?.value))) {
    const url = req.nextUrl.clone();
    url.pathname = "/signin";
    url.search = "";
    return noindex(NextResponse.redirect(url));
  }
  return noindex(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpe?g|svg|webp|ico|mp4)$).*)"],
};
