"use client";

import { useState } from "react";

/** The report colours, the same everywhere: the person, the department, the organization. */
export const PERSON = "#1488f2";
export const DEPT = "#c8641a";
export const ORG = "#a34fb8";
/** Bars under 50 %. */
export const POOR = "#9aa3ae";

const pctFmt = (locale: string, n: number, digits = 1) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(n);
const pctSign = (locale: string, n: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(n / 100);

export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={i.dashed ? { border: `2px dashed ${i.color}`, background: "transparent" } : { background: i.color }}
          />
          {i.label}
        </span>
      ))}
    </div>
  );
}

/**
 * Vertical bars with their value on top, on a 0–`max` scale, optionally with a dashed reference line
 * (an average). Hovering a bar shows its label, value and detail.
 */
export function ColumnChart({
  bars,
  locale,
  max = 100,
  reference,
  referenceColor = ORG,
  counts = false,
}: {
  bars: { label: string; value: number; color: string; detail?: string }[];
  locale: string;
  max?: number;
  reference?: number | null;
  referenceColor?: string;
  /** Numbers of people rather than percentages. */
  counts?: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640;
  const H = 250;
  const pad = { l: 34, r: 8, t: 14, b: 46 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const step = iw / Math.max(1, bars.length);
  const bw = Math.min(64, step * 0.68);
  const y = (v: number) => pad.t + ih - (Math.max(0, Math.min(max, v)) / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const many = bars.length > 8;
  return (
    <div className="relative" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={bars.map((b) => `${b.label} ${pctFmt(locale, b.value)}`).join(", ")}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="#e2e8f0" />
            <text x={pad.l - 6} y={y(v)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="#64748b">{pctFmt(locale, v, 0)}</text>
          </g>
        ))}
        {bars.map((b, i) => {
          const cx = pad.l + step * i + step / 2;
          const top = y(b.value);
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onTouchStart={() => setHover(i)}>
              <rect x={cx - step / 2} y={pad.t} width={step} height={ih} fill="transparent" />
              <rect x={cx - bw / 2} y={top} width={bw} height={pad.t + ih - top} rx={4} fill={b.color} opacity={hover == null || hover === i ? 1 : 0.6} />
              {!many && b.value > 0 && (
                <text x={cx} y={pad.t + ih - top > 18 ? top + 14 : top - 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={pad.t + ih - top > 18 ? "#fff" : "#334155"}>
                  {pctFmt(locale, b.value)}
                </text>
              )}
              <text
                x={cx}
                y={H - pad.b + 16}
                textAnchor={many ? "end" : "middle"}
                fontSize={many ? 10 : 11}
                fill="#475569"
                transform={many ? `rotate(-35 ${cx} ${H - pad.b + 16})` : undefined}
              >
                {b.label.length > 16 ? `${b.label.slice(0, 15)}…` : b.label}
              </text>
            </g>
          );
        })}
        {reference != null && (
          <line x1={pad.l} x2={W - pad.r} y1={y(reference)} y2={y(reference)} stroke={referenceColor} strokeWidth={2} strokeDasharray="7 5" />
        )}
      </svg>
      {hover != null && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"
          style={{ left: `${((pad.l + step * hover + step / 2) / W) * 100}%`, transform: `translateX(${hover > bars.length / 2 ? "-105%" : "5%"})` }}
        >
          <p className="font-medium text-slate-700">{bars[hover].label}</p>
          <p className="text-slate-700">{counts ? pctFmt(locale, bars[hover].value) : pctSign(locale, bars[hover].value)}</p>
          {bars[hover].detail && <p className="text-slate-500">{bars[hover].detail}</p>}
        </div>
      )}
    </div>
  );
}

/**
 * A radar (spider) chart on 0–100: one spoke per factor, the first series filled, the others as
 * outlines. Labels sit outside the spokes.
 */
export function RadarChart({
  axes,
  series,
  locale,
}: {
  axes: string[];
  series: { name: string; color: string; values: (number | null)[] }[];
  locale: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = 440;
  const cx = W / 2;
  const cy = H / 2;
  const r = 140;
  const n = Math.max(3, axes.length);
  const ang = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;
  const pt = (i: number, v: number) => [cx + Math.cos(ang(i)) * r * (v / 100), cy + Math.sin(ang(i)) * r * (v / 100)] as const;
  // Long names go on two lines of about 18 characters.
  const lines = (a: string) => {
    if (a.length <= 18) return [a];
    const words = a.split(" ");
    let first = "";
    while (words.length && (first + " " + words[0]).trim().length <= 18) first = `${first} ${words.shift()}`.trim();
    if (!first) first = words.shift() ?? "";
    const rest = words.join(" ");
    return [first, rest.length > 20 ? `${rest.slice(0, 19)}…` : rest].filter(Boolean);
  };
  const poly = (vals: (number | null)[]) => vals.map((v, i) => pt(i, v ?? 0).join(",")).join(" ");
  return (
    <div className="relative" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-xl" role="img" aria-label={axes.join(", ")}>
        {[20, 40, 60, 80, 100].map((v) => (
          <polygon key={v} points={axes.map((_, i) => pt(i, v).join(",")).join(" ")} fill="none" stroke="#e2e8f0" />
        ))}
        {axes.map((_, i) => {
          const [x, y] = pt(i, 100);
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#e2e8f0" />;
        })}
        {[20, 40, 60, 80, 100].map((v) => (
          <text key={v} x={cx + 3} y={cy - (r * v) / 100 + 4} fontSize={9} fill="#94a3b8">{pctFmt(locale, v, 0)}</text>
        ))}
        {[...series].reverse().map((s, k) => {
          const first = k === series.length - 1;
          return (
            <g key={s.name}>
              <polygon points={poly(s.values)} fill={first ? s.color : "none"} fillOpacity={first ? 0.18 : 0} stroke={s.color} strokeWidth={first ? 2.5 : 2} strokeLinejoin="round" />
              {first && s.values.map((v, i) => v != null && <circle key={i} cx={pt(i, v)[0]} cy={pt(i, v)[1]} r={3.5} fill={s.color} stroke="#fff" strokeWidth={1.5} />)}
            </g>
          );
        })}
        {axes.map((a, i) => {
          const [x, y] = pt(i, 112);
          const cos = Math.cos(ang(i));
          const sin = Math.sin(ang(i));
          const ls = lines(a);
          // Labels above the chart grow upwards, those below downwards.
          const y0 = y - (sin < -0.3 ? (ls.length - 1) * 13 : sin > 0.3 ? 0 : ((ls.length - 1) * 13) / 2);
          return (
            <text
              key={i}
              x={x}
              y={y0}
              textAnchor={Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end"}
              dominantBaseline="middle"
              fontSize={11.5}
              fill={hover === i ? "#0f172a" : "#475569"}
              fontWeight={hover === i ? 600 : 400}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              {ls.map((l, k) => (
                <tspan key={k} x={x} dy={k === 0 ? 0 : 13}>{l}</tspan>
              ))}
            </text>
          );
        })}
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute start-2 top-2 z-10 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
          <p className="mb-1 font-medium text-slate-700">{axes[hover]}</p>
          {series.map((s) => (
            <p key={s.name} className="flex items-center gap-2 text-slate-700">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.name}
              <span className="ms-auto ps-3 font-medium">{s.values[hover] == null ? "—" : pctSign(locale, s.values[hover]!)}</span>
            </p>
          ))}
        </div>
      )}
      <Legend items={series.map((s) => ({ label: s.name, color: s.color }))} />
    </div>
  );
}

/** For each row (a factor), one short bar per series on 0–100, with the value at its end. */
export function GroupedBars({
  rows,
  series,
  locale,
  columns = 1,
}: {
  rows: { label: string; values: (number | null)[] }[];
  series: { name: string; color: string }[];
  locale: string;
  columns?: 1 | 2;
}) {
  const fmt = (v: number) => pctSign(locale, v);
  return (
    <div>
      <div className={`grid gap-x-8 gap-y-3 ${columns === 2 ? "md:grid-cols-2" : ""}`}>
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-3 text-sm">
            <span className="text-slate-700">{r.label}</span>
            <div className="space-y-1">
              {series.map((s, i) => {
                const v = r.values[i];
                return (
                  <div key={s.name} className="flex items-center gap-2" title={`${s.name}: ${v == null ? "—" : fmt(v)}`}>
                    <span className="h-2.5 flex-1 rounded-e bg-slate-100">
                      <span className="block h-full rounded-e" style={{ width: `${Math.max(0, Math.min(100, v ?? 0))}%`, background: s.color }} />
                    </span>
                    <span className="w-12 text-end text-xs text-slate-600">{v == null ? "—" : fmt(v)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <Legend items={series.map((s) => ({ label: s.name, color: s.color }))} />
    </div>
  );
}

/** "Download PDF": prints the report; the browser saves it as a PDF named after the report. */
export function PdfButton({ label, fileName }: { label: string; fileName: string }) {
  return (
    <button
      type="button"
      className="btn bg-emerald-600 text-white hover:bg-emerald-700 print:hidden"
      onClick={() => {
        const old = document.title;
        document.title = fileName;
        window.print();
        document.title = old;
      }}
    >
      {label}
    </button>
  );
}
