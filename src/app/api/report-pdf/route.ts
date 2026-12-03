import { copyFile, mkdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { makerAddress, makerPhone } from "@/lib/brand";
import { isLang, LANG_COOKIE, makeT } from "@/lib/i18n";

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
    const executablePath = await chromium.executablePath();
    // Its only font is Open Sans: Vazirmatn joins it, for the Persian page footer.
    const fonts = join(tmpdir(), "fonts");
    await mkdir(fonts, { recursive: true });
    await copyFile(join(process.cwd(), "assets", "pdf", "Vazirmatn-Regular.ttf"), join(fonts, "Vazirmatn-Regular.ttf"));
    return puppeteer.launch({ args: chromium.args, executablePath, headless: true });
  }
  const executablePath = process.env.CHROME_PATH;
  if (!executablePath) throw new Error("CHROME_PATH is not set");
  return puppeteer.launch({ executablePath, headless: true, args: ["--no-sandbox"] });
}

/**
 * The foot of every PDF page: the House Of Management Engineering logo, "Created by…", their address and
 * phone, and the page number. Chrome draws it in the page margin, so it carries its own font and logo.
 */
async function pageFooter(lang: "fa" | "en") {
  const dir = join(process.cwd(), "assets", "pdf");
  const [font, logo] = await Promise.all([readFile(join(dir, "Vazirmatn-Regular.woff2")), readFile(join(dir, "home-logo.webp"))]);
  const t = makeT(lang);
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<style>
    @font-face { font-family: Vz; src: url(data:font/woff2;base64,${font.toString("base64")}) format("woff2"); }
    .f { font-family: Vazirmatn, Vz, sans-serif; font-size: 8.5px; line-height: 1.5; color: #64748b; width: 100%; margin: 0 12mm;
      display: flex; align-items: center; gap: 8px; border-top: 0.5px solid #cbd5e1; padding-top: 4px; direction: ${lang === "fa" ? "rtl" : "ltr"}; }
    .f img { height: 24px; }
    .f .n { margin-inline-start: auto; white-space: nowrap; }
  </style>
  <div class="f">
    <img src="data:image/webp;base64,${logo.toString("base64")}" />
    <div>${esc(t("Created by House Of Management Engineering"))}<br />${esc(makerAddress(lang))} · ${esc(t("Phone"))}: <span dir="ltr">${esc(makerPhone(lang))}</span></div>
    <div class="n"><span class="pageNumber"></span> / <span class="totalPages"></span></div>
  </div>`;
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
  // Tells the page that the foot of every PDF page already names the maker.
  target.searchParams.set("pdf", "1");
  const fileName = safeName(req.nextUrl.searchParams.get("name") ?? "");
  const langCookie = req.cookies.get(LANG_COOKIE)?.value;
  const lang = isLang(langCookie) ? langCookie : "fa";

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
