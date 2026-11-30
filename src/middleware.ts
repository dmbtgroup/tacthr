import { NextResponse, type NextRequest } from "next/server";
import { COMPANY_HEADER, HOME_COOKIE, PAGE_LANG_HEADER, SESSION_COOKIE, SLUG_PATTERN, verifySession } from "@/lib/session";
import { langOfPath, twinOf } from "@/lib/site";

/** The app's own pages, which need a session. The public pages, /login and company pages (/homeco) are open. */
const PROTECTED = /^\/(home|staff|users|settings|factors|evaluations|salaries|reports|people|me|alerts|notifications|platform|account|api)(\/|$)/;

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

  // Public pages: one address per language. The English address sends a visitor who chose Persian to the twin.
  const pageLang = langOfPath(path);
  if (pageLang) {
    if (pageLang === "en" && req.cookies.get("lang")?.value === "fa") {
      const url = req.nextUrl.clone();
      url.pathname = twinOf(path, "fa");
      return NextResponse.redirect(url);
    }
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set(PAGE_LANG_HEADER, pageLang);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  if (!PROTECTED.test(path)) {
    // A company's sign-in page (e.g. /homeco) is shown in that company's languages.
    const slug = path.slice(1).toLowerCase();
    if (SLUG_PATTERN.test(slug)) {
      const requestHeaders = new Headers(req.headers);
      requestHeaders.set(COMPANY_HEADER, slug);
      return noindex(NextResponse.next({ request: { headers: requestHeaders } }));
    }
    return noindex(NextResponse.next());
  }
  const userId = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!userId) {
    const url = req.nextUrl.clone();
    // Back to the company page they last signed in on, else the main sign-in page.
    const home = req.cookies.get(HOME_COOKIE)?.value;
    url.pathname = home && SLUG_PATTERN.test(home) ? `/${home}` : "/login";
    url.search = "";
    return noindex(NextResponse.redirect(url));
  }
  return noindex(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpe?g|svg|webp|ico)$).*)"],
};
