import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** The report's own filters, passed on to the page that is printed. */
const PARAMS = ["view", "period", "dept", "person"] as const;

/** Headless Chrome: the serverless build on Vercel, the local one (CHROME_PATH) elsewhere. */
async function launch() {
  const puppeteer = (await import("puppeteer-core")).default;
  if (process.env.VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
  }
  const executablePath = process.env.CHROME_PATH;
  if (!executablePath) throw new Error("CHROME_PATH is not set");
  return puppeteer.launch({ executablePath, headless: true, args: ["--no-sandbox"] });
}

/** A file name without characters that file systems refuse. */
function safeName(name: string) {
  const clean = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 150);
  return `${clean || "report"}.pdf`;
}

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
  const fileName = safeName(req.nextUrl.searchParams.get("name") ?? "");

  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    // The user's own session and language, so the PDF shows exactly what they may see.
    await browser.setCookie(...req.cookies.getAll().map((c) => ({ name: c.name, value: c.value, domain: target.hostname, path: "/" })));
    const res = await page.goto(target.toString(), { waitUntil: "networkidle0", timeout: 40_000 });
    if (!res || !res.ok() || new URL(page.url()).pathname.endsWith("/signin")) throw new Error(`report page: ${res?.status()}`);
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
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
