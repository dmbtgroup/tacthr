import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isLang, LANG_COOKIE } from "@/lib/i18n";
import { launch, pageFooter, safeName } from "@/lib/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** The report's own filters, passed on to the page that is printed. */
const PARAMS = ["view", "period", "dept", "person"] as const;

/**
 * The report as a PDF file: the same page, as the signed-in user sees it, printed by headless Chrome. The
 * page's print styles make it the formal document (logos, details, sign-off).
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.org) return new NextResponse("Unauthorized", { status: 401 });

  const target = new URL(`${process.env.BASE_PATH ?? ""}/reports`, req.nextUrl.origin);
  for (const p of PARAMS) {
    const v = req.nextUrl.searchParams.get(p);
    if (v) target.searchParams.set(p, v);
  }
  // Tells the page that the foot of every PDF page already names the maker.
  target.searchParams.set("pdf", "1");
  const fileName = safeName(req.nextUrl.searchParams.get("name") ?? "");
  const langCookie = req.cookies.get(LANG_COOKIE)?.value;
  const lang = isLang(langCookie) ? langCookie : "en";

  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    // The user's own session and language, so the PDF shows exactly what they may see.
    await browser.setCookie(...req.cookies.getAll().map((c) => ({ name: c.name, value: c.value, domain: target.hostname, path: "/" })));
    const res = await page.goto(target.toString(), { waitUntil: "networkidle0", timeout: 40_000 });
    if (!res || !res.ok() || new URL(page.url()).pathname.endsWith("/signin")) throw new Error(`report page: ${res?.status()}`);
    await page.evaluate(() => document.fonts.ready);
    // Room at the bottom of every page for the footer.
    await page.addStyleTag({ content: "@page { size: A4; margin: 12mm 12mm 22mm 12mm; }" });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "12mm", right: "12mm", bottom: "22mm", left: "12mm" },
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: await pageFooter(lang),
    });
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="report.pdf"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("report-pdf", e);
    return new NextResponse("The PDF could not be made.", { status: 500 });
  } finally {
    await browser.close();
  }
}
