"use client";

import { useRef, useState } from "react";
import { useT } from "@/components/I18nProvider";

type Grid = { headers: string[]; rows: string[][] };

const FIELDS = "input, select, textarea";
/** What a downloaded grid leaves out: popups, buttons, icons and anything marked for the screen only. */
const SCREEN_ONLY = "dialog, button, svg, script, style, [aria-hidden='true'], [data-export='skip']";

/** A cell's text as shown: typed values in place of their boxes, no buttons or popups, words kept apart. */
function cellText(cell: Element) {
  const copy = cell.cloneNode(true) as HTMLElement;
  const live = cell.querySelectorAll(FIELDS);
  copy.querySelectorAll(FIELDS).forEach((el, i) => {
    const src = live[i] as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    let v = "";
    if (src instanceof HTMLSelectElement) v = src.selectedOptions[0]?.text ?? "";
    else if (!(src instanceof HTMLInputElement) || !["checkbox", "radio", "hidden", "file", "submit"].includes(src.type)) v = src.value;
    el.replaceWith(document.createTextNode(` ${v} `));
  });
  // A choice made with buttons (e.g. a score from 1 to 5) shows as the chosen one.
  copy.querySelectorAll("[role='radiogroup']").forEach((g) => {
    const on = g.querySelector("[aria-checked='true']");
    const text = on ? [...on.childNodes].map((n) => n.textContent ?? "").join(" ") : "";
    g.replaceWith(document.createTextNode(` ${text} `));
  });
  copy.querySelectorAll(SCREEN_ONLY).forEach((el) => el.remove());
  copy.querySelectorAll("*").forEach((el) => el.after(document.createTextNode(" ")));
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** The table's rows as text cells, spans spread out, columns that are empty throughout left out. */
function readGrid(table: HTMLTableElement): Grid {
  const line = (tr: HTMLTableRowElement) =>
    [...tr.cells].flatMap((c) => [cellText(c), ...Array<string>(Math.max(0, c.colSpan - 1)).fill("")]);
  const head = table.tHead?.rows.length ? line(table.tHead.rows[table.tHead.rows.length - 1]) : [];
  const body = [...table.tBodies, ...(table.tFoot ? [table.tFoot] : [])]
    .flatMap((b) => [...b.rows])
    .filter((tr) => !tr.hidden && !tr.closest("[data-export='skip']"))
    .map(line);
  const width = Math.max(head.length, ...body.map((r) => r.length));
  const keep = [...Array(width).keys()].filter((i) => head[i] || body.some((r) => r[i]));
  return { headers: keep.map((i) => head[i] ?? ""), rows: body.map((r) => keep.map((i) => r[i] ?? "")) };
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const DIGITS: Record<string, string> = { "٫": ".", "٬": "", ",": "" };
/** A number for Excel when the cell is just a number (any digits); codes with leading zeros stay text. */
function asNumber(s: string) {
  const latin = s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[٫٬,]/g, (c) => DIGITS[c]);
  return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(latin) && latin.length < 16 ? Number(latin) : null;
}

/** A file icon: a page with a coloured band naming its type (PDF, XLS). */
function FileIcon({ color, label }: { color: string; label: string }) {
  return (
    <svg className="h-7 w-7" viewBox="0 0 28 28" aria-hidden>
      <path d="M7 2.5h10l6 6v17H7z" fill="#fff" stroke="#94a3b8" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M17 2.5v6h6" fill="none" stroke="#94a3b8" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="3" y="14" width="19" height="9" rx="1.5" fill={color} />
      <text x="12.5" y="21" textAnchor="middle" fontSize="7" fontWeight="700" fontFamily="Arial, sans-serif" fill="#fff" direction="ltr">{label}</text>
    </svg>
  );
}

/** The grid inside, downloadable as PDF or Excel just as it shows on screen (filters and order included). */
export function GridExport({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"" | "pdf" | "xlsx">("");
  const [failed, setFailed] = useState(false);
  const grid = () => {
    const table = box.current?.querySelector("table");
    return table ? readGrid(table) : { headers: [], rows: [] };
  };
  const fileName = (ext: string) => `${title.replace(/[\\/:*?"<>|]+/g, " ").trim() || "grid"} ${new Date().toISOString().slice(0, 10)}.${ext}`;

  async function pdf() {
    setBusy("pdf");
    setFailed(false);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/grid-pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, ...grid() }),
      });
      if (!res.ok) throw new Error(String(res.status));
      save(await res.blob(), fileName("pdf"));
    } catch {
      setFailed(true);
    } finally {
      setBusy("");
    }
  }

  async function xlsx() {
    setBusy("xlsx");
    setFailed(false);
    try {
      const { default: write } = await import("write-excel-file/browser");
      const { headers, rows } = grid();
      const data = [
        headers.map((h) => ({ value: h, fontWeight: "bold" as const, backgroundColor: "#E7E6E6" })),
        ...rows.map((r) => r.map((v) => (asNumber(v) === null ? { type: String, value: v } : { type: Number, value: asNumber(v)! }))),
      ];
      const sheet = title.replace(/[\\/:*?[\]]+/g, " ").trim().slice(0, 31) || "Sheet1";
      const blob = await write(data, { sheet, rightToLeft: document.documentElement.dir === "rtl", stickyRowsCount: 1 }).toBlob();
      save(blob, fileName("xlsx"));
    } catch {
      setFailed(true);
    } finally {
      setBusy("");
    }
  }

  const spin = <span className="block h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" aria-hidden />;
  const icon = "rounded p-1 hover:bg-slate-100 disabled:opacity-60";
  return (
    <div>
      <div className="flex flex-wrap items-center justify-end gap-1 px-4 pt-3 print:hidden" data-export="skip">
        {failed && <span className="me-auto text-xs text-red-600">{t("The file could not be made. Please try again.")}</span>}
        <button type="button" disabled={!!busy} onClick={pdf} className={icon} aria-label={t("PDF")} title={t("PDF")}>
          {busy === "pdf" ? spin : <FileIcon color="#059669" label="PDF" />}
        </button>
        <button type="button" disabled={!!busy} onClick={xlsx} className={icon} aria-label={t("Excel")} title={t("Excel")}>
          {busy === "xlsx" ? spin : <FileIcon color="#107C41" label="XLS" />}
        </button>
      </div>
      <div ref={box}>{children}</div>
    </div>
  );
}
