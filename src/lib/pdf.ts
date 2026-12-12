import "server-only";
import { copyFile, mkdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makerPhone } from "@/lib/brand";
import { dirOf, makeT, type Lang } from "@/lib/i18n";

/** Headless Chrome: the serverless build on Vercel, the local one (CHROME_PATH) elsewhere. */
export async function launch() {
  const puppeteer = (await import("puppeteer-core")).default;
  if (process.env.VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    const executablePath = await chromium.executablePath();
    // Its only font is Open Sans: Vazirmatn joins it, for the Arabic page footer.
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
 * The foot of every PDF page: the DMBT logo, "Created by…", their phone and
 * the page number. Chrome draws it in the page margin, so it carries its own font and logo.
 */
export async function pageFooter(lang: Lang) {
  const dir = join(process.cwd(), "assets", "pdf");
  const [font, logo] = await Promise.all([readFile(join(dir, "Vazirmatn-Regular.woff2")), readFile(join(dir, "dmbt-logo.webp"))]);
  const t = makeT(lang);
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<style>
    @font-face { font-family: Vz; src: url(data:font/woff2;base64,${font.toString("base64")}) format("woff2"); }
    .f { font-family: Vazirmatn, Vz, sans-serif; font-size: 8.5px; line-height: 1.5; color: #64748b; width: 100%; margin: 0 12mm;
      display: flex; align-items: center; gap: 8px; border-top: 0.5px solid #cbd5e1; padding-top: 4px; direction: ${dirOf(lang)}; }
    .f img { height: 24px; }
    .f .n { margin-inline-start: auto; white-space: nowrap; }
  </style>
  <div class="f">
    <img src="data:image/webp;base64,${logo.toString("base64")}" />
    <div>${esc(t("Created by DMBT"))}<br />${esc(t("Phone"))}: <span dir="ltr">${esc(makerPhone())}</span></div>
    <div class="n"><span class="pageNumber"></span> / <span class="totalPages"></span></div>
  </div>`;
}

/** A file name without characters that file systems refuse. */
export function safeName(name: string, fallback = "report") {
  const clean = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 150);
  return `${clean || fallback}.pdf`;
}
