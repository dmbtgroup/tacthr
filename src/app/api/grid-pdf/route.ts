import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { dirOf, isLang, LANG_COOKIE, makeT } from "@/lib/i18n";
import { launch, pageFooter, safeName } from "@/lib/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Grid = { title?: unknown; headers?: unknown; rows?: unknown };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const strings = (v: unknown) => (Array.isArray(v) ? v.map((x) => String(x ?? "")) : []);

/** A grid as the user sees it on screen (sent by GridExport), printed as a PDF table. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user?.org) return new NextResponse("Unauthorized", { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Grid;
  const title = String(body.title ?? "").slice(0, 200);
  const headers = strings(body.headers);
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 20_000).map(strings) : [];
  const langCookie = req.cookies.get(LANG_COOKIE)?.value;
  const lang = isLang(langCookie) ? langCookie : "en";
  const t = makeT(lang);
  const font = await readFile(join(process.cwd(), "assets", "pdf", "Vazirmatn-Regular.woff2"));
  const wide = headers.length > 6;
  const html = `<!doctype html><html lang="${lang}" dir="${dirOf(lang)}"><head><meta charset="utf-8"><style>
    @font-face { font-family: Vz; src: url(data:font/woff2;base64,${font.toString("base64")}) format("woff2"); }
    @page { size: A4 ${wide ? "landscape" : "portrait"}; }
    body { font-family: Vz, sans-serif; color: #0f172a; font-size: 10px; margin: 0; }
    h1 { font-size: 16px; margin: 0 0 2px; }
    .sub { color: #64748b; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #f1f5f9; text-align: start; font-weight: 700; }
    th, td { border: 0.5px solid #cbd5e1; padding: 4px 6px; vertical-align: top; }
    tr:nth-child(even) td { background: #f8fafc; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
  </style></head><body>
    <h1>${esc(title)}</h1>
    <div class="sub"><bdi>${esc(user.org.name)}</bdi> · <bdi>${esc(formatDate(new Date(), t.locale))}</bdi></div>
    <table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${headers.map((_, i) => `<td>${esc(r[i] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table>
  </body></html>`;

  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({
      format: "A4",
      landscape: wide,
      printBackground: true,
      margin: { top: "12mm", right: "12mm", bottom: "22mm", left: "12mm" },
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: await pageFooter(lang),
    });
    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="grid.pdf"; filename*=UTF-8''${encodeURIComponent(safeName(title, "grid"))}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("grid-pdf", e);
    return new NextResponse("The PDF could not be made.", { status: 500 });
  } finally {
    await browser.close();
  }
}
