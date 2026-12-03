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

/** The person's bar colour by score: green at 90 % and over, blue from 70, amber from 50, red under 50. */
function band(v: number) {
  if (v >= 90) return { bar: `linear-gradient(90deg, ${PERSON}, #2fbf8f)`, badge: "border-emerald-200 bg-emerald-50 text-emerald-700" };
  if (v >= 70) return { bar: PERSON, badge: "border-blue-200 bg-blue-50 text-blue-700" };
  if (v >= 50) return { bar: "#e8a23a", badge: "border-amber-200 bg-amber-50 text-amber-700" };
  return { bar: "#dc4a4a", badge: "border-red-200 bg-red-50 text-red-700" };
}

/** A glassy fill: the colour under a soft highlight, with a light inner edge. */
const glass = (background: string): React.CSSProperties => ({
  background: `linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.12) 48%, rgba(255,255,255,0) 52%, rgba(0,0,0,0.06) 100%), ${background}`,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(0,0,0,0.08), 0 1px 3px rgba(15,23,42,0.12)",
});

/**
 * For each factor, the person's score as one glassy bar on 0–100, the department as an orange mark and the
 * organization as a purple line with a diamond, then the score and its difference from the organization.
 * The legend chips show or hide each of the three.
 */
export function FactorBars({
  groups,
  names,
  text,
  locale,
}: {
  /** Each group (efficiency, effectiveness) under its own heading. */
  groups: { title: string; rows: { label: string; person: number | null; dept: number | null; org: number | null }[] }[];
  names: { person: string; dept: string; org: string };
  text: { legend: string; factor: string; score: string };
  locale: string;
}) {
  const [show, setShow] = useState({ person: true, dept: true, org: true });
  const fmt = (v: number) => pctSign(locale, v);
  const diff = (v: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" }).format(v / 100);
  const at = (v: number) => ({ insetInlineStart: `${Math.max(0, Math.min(100, v))}%` });
  const chip = (key: keyof typeof show, label: string, mark: React.ReactNode, tone: string) => (
    <button
      type="button"
      aria-pressed={show[key]}
      onClick={() => setShow((s) => ({ ...s, [key]: !s[key] }))}
      className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-opacity ${tone} ${show[key] ? "" : "opacity-40"}`}
    >
      {mark}
      {label}
    </button>
  );
  const header = (
    <div className="factor-head hidden grid-cols-[minmax(5.5rem,10rem)_1fr_7.5rem] items-end gap-4 border border-transparent px-4 text-[11px] text-slate-500 md:grid">
      <span>{text.factor}</span>
      <span className="relative h-4">
        {[0, 25, 50, 75, 100].map((v) => (
          <span key={v} className="absolute -translate-x-1/2 rtl:translate-x-1/2" style={at(v)}>{fmt(v)}</span>
        ))}
      </span>
      <span className="text-end">{text.score}</span>
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4 print:hidden">
        <span className="me-1 text-xs text-slate-500">{text.legend}</span>
        {chip("person", names.person, <span className="h-3 w-3 rounded-[3px]" style={glass(PERSON)} />, "border-blue-200 bg-blue-50/70 text-blue-800")}
        {chip("dept", names.dept, <span className="h-3.5 w-1.5 rounded-full" style={{ background: DEPT }} />, "border-orange-200 bg-orange-50/70 text-orange-800")}
        {chip("org", names.org, <span className="h-2.5 w-2.5 rotate-45 rounded-[2px]" style={{ background: ORG }} />, "border-purple-200 bg-purple-50/70 text-purple-800")}
      </div>
      {groups.filter((g) => g.rows.length).map((g) => (
      <section key={g.title} className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <span className="h-4 w-1 rounded-full bg-brand-500" aria-hidden />
        {g.title}
      </h3>
      <div className="grid gap-x-8 gap-y-3 md:grid-cols-2">
        {header}
        <div className="factor-head hidden md:block">{header}</div>
        {g.rows.map((r) => {
          const b = r.person == null ? null : band(r.person);
          const d = r.person != null && r.org != null ? r.person - r.org : null;
          return (
            <div
              key={r.label}
              className="factor-row grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 rounded-2xl border border-slate-200/70 bg-slate-50/60 px-4 py-3 text-sm md:grid-cols-[minmax(5.5rem,10rem)_1fr_7.5rem] md:gap-4"
              title={[`${names.person}: ${r.person == null ? "—" : fmt(r.person)}`, `${names.dept}: ${r.dept == null ? "—" : fmt(r.dept)}`, `${names.org}: ${r.org == null ? "—" : fmt(r.org)}`].join(" · ")}
            >
              <span className="font-medium text-slate-800">{r.label}</span>
              <span className="factor-bar relative order-last col-span-2 block h-7 md:order-none md:col-span-1">
                <span className="absolute inset-x-0 top-1/2 h-3.5 -translate-y-1/2 rounded-full bg-slate-200/70 shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)]">
                  {show.person && b && (
                    <span className="absolute inset-y-0 start-0 overflow-hidden rounded-full" style={{ width: `${Math.max(0, Math.min(100, r.person!))}%`, ...glass(b.bar) }}>
                      {[25, 50, 75].map((q) => (
                        <span key={q} className="absolute inset-y-0 w-px bg-white/70" style={{ insetInlineStart: `${(q / r.person!) * 100}%` }} />
                      ))}
                    </span>
                  )}
                </span>
                {show.dept && r.dept != null && (
                  <span className="absolute top-1/2 h-6 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-sm rtl:translate-x-1/2" style={{ ...at(r.dept), background: DEPT }} />
                )}
                {show.org && r.org != null && (
                  <span className="absolute inset-y-0 -translate-x-1/2 rtl:translate-x-1/2" style={at(r.org)}>
                    <span className="absolute inset-y-0 start-1/2 w-0.5 -translate-x-1/2 rtl:translate-x-1/2" style={{ background: ORG }} />
                    <span className="absolute -top-1 start-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 rounded-[2px] shadow-sm rtl:translate-x-1/2" style={{ background: ORG }} />
                  </span>
                )}
              </span>
              <span className="flex items-center justify-end gap-2 whitespace-nowrap">
                <b className="text-slate-800">{r.person == null ? "—" : fmt(r.person)}</b>
                {d != null && b && <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${b.badge}`} dir="ltr">{diff(d)}</span>}
              </span>
            </div>
          );
        })}
      </div>
      </section>
      ))}
    </div>
  );
}

/**
 * Two views of the same factors, one at a time on screen: the comparison bars and the radar charts. The
 * printed report (PDF) has all three: the radar charts, then the bars, then the table.
 */
export function FactorViews({
  labels,
  radar,
  bars,
  table,
}: {
  labels: { bars: string; radar: string; table: string };
  radar: React.ReactNode;
  bars: React.ReactNode;
  table: React.ReactNode;
}) {
  const [tab, setTab] = useState<"radar" | "bars" | "table">("radar");
  const button = (id: "radar" | "bars" | "table", label: string, icon: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
        tab === id ? "bg-white text-ink shadow-sm ring-1 ring-slate-200/70" : "text-slate-600 hover:text-ink"
      }`}
    >
      {icon}
      {label}
    </button>
  );
  return (
    <div className="space-y-4 lg:col-span-2">
      <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-slate-100/70 p-1 print:hidden">
        {button(
          "bars",
          labels.bars,
          <svg className="h-4 w-4 text-brand-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M4 6h16M4 12h10M4 18h13" />
          </svg>,
        )}
        {button(
          "radar",
          labels.radar,
          <svg className="h-4 w-4 text-purple-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden>
            <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
          </svg>,
        )}
        {button(
          "table",
          labels.table,
          <svg className="h-4 w-4 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden>
            <rect x="3.5" y="5" width="17" height="14" rx="2" />
            <path d="M3.5 10h17M3.5 14.5h17M10 10v9" />
          </svg>,
        )}
      </div>
      <div role="tabpanel" className={`${tab === "radar" ? "" : "hidden"} print:block`}>{radar}</div>
      <div role="tabpanel" className={`${tab === "bars" ? "" : "hidden"} print:mt-5 print:block`}>{bars}</div>
      <div role="tabpanel" className={`${tab === "table" ? "" : "hidden"} print:mt-5 print:block`}>{table}</div>
    </div>
  );
}

type TableRow = { label: string; person: number | null; dept: number | null; org: number | null };

/**
 * The factors as a table: the person, the department and the organization side by side, the difference
 * from the organization and a status. Filters (all, above the organization, needs improvement), a sort, and
 * legend chips that show or hide the three columns. Efficiency and effectiveness stay in their own parts.
 */
export function FactorTable({
  groups,
  names,
  text,
  locale,
}: {
  groups: { title: string; rows: TableRow[] }[];
  names: { person: string; dept: string; org: string };
  text: {
    legend: string;
    all: string;
    above: string;
    below: string;
    sort: string;
    sorts: { standard: string; high: string; low: string; gap: string };
    factor: string;
    diff: string;
    status: string;
    better: string;
    equal: string;
    improve: string;
  };
  locale: string;
}) {
  const [show, setShow] = useState({ person: true, dept: true, org: true });
  const [filter, setFilter] = useState<"all" | "above" | "below">("all");
  const [sort, setSort] = useState<"standard" | "high" | "low" | "gap">("standard");
  const fmt = (v: number | null) => (v == null ? "—" : pctSign(locale, v));
  const diffOf = (r: TableRow) => (r.person != null && r.org != null ? r.person - r.org : null);
  const signed = (v: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" }).format(v / 100);
  const all = groups.flatMap((g) => g.rows);
  const count = { all: all.length, above: all.filter((r) => (diffOf(r) ?? 0) > 0.05).length, below: all.filter((r) => (diffOf(r) ?? 0) < -0.05).length };
  const keep = (r: TableRow) => filter === "all" || (filter === "above" ? (diffOf(r) ?? 0) > 0.05 : (diffOf(r) ?? 0) < -0.05);
  const order = (rows: TableRow[]) => {
    const n = (v: number | null, d: number) => v ?? d;
    if (sort === "high") return [...rows].sort((a, b) => n(b.person, -1) - n(a.person, -1));
    if (sort === "low") return [...rows].sort((a, b) => n(a.person, 101) - n(b.person, 101));
    if (sort === "gap") return [...rows].sort((a, b) => Math.abs(n(diffOf(b), 0)) - Math.abs(n(diffOf(a), 0)));
    return rows;
  };
  const chip = (key: keyof typeof show, label: string, mark: React.ReactNode, tone: string) => (
    <button
      type="button"
      aria-pressed={show[key]}
      onClick={() => setShow((s) => ({ ...s, [key]: !s[key] }))}
      className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition-opacity ${tone} ${show[key] ? "" : "opacity-40"}`}
    >
      {mark}
      {label}
    </button>
  );
  const pill = (id: "all" | "above" | "below", label: string, n: number) => (
    <button
      type="button"
      aria-pressed={filter === id}
      onClick={() => setFilter(id)}
      className={`rounded-xl px-3 py-1.5 text-sm transition ${filter === id ? "bg-white font-semibold text-ink shadow-sm ring-1 ring-slate-200/70" : "text-slate-600 hover:text-ink"}`}
    >
      {label} ({pctFmt(locale, n, 0)})
    </button>
  );
  const cols = 3 + (show.person ? 1 : 0) + (show.dept ? 1 : 0) + (show.org ? 1 : 0) + 1;
  let index = 0;
  return (
    <section className="card space-y-4 p-0 print:break-inside-auto">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-4 pb-4 pt-4 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="me-1 text-xs text-slate-500">{text.legend}</span>
          {chip("person", names.person, <span className="h-3 w-3 rounded-[3px]" style={glass(PERSON)} />, "border-blue-200 bg-blue-50/70 text-blue-800")}
          {chip("dept", names.dept, <span className="h-3.5 w-1.5 rounded-full" style={{ background: DEPT }} />, "border-orange-200 bg-orange-50/70 text-orange-800")}
          {chip("org", names.org, <span className="h-2.5 w-2.5 rotate-45 rounded-[2px]" style={{ background: ORG }} />, "border-purple-200 bg-purple-50/70 text-purple-800")}
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:items-end print:hidden">
          <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-slate-100/70 p-1">
            {pill("all", text.all, count.all)}
            {pill("above", text.above, count.above)}
            {pill("below", text.below, count.below)}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <span className="sr-only">{text.sort}</span>
            <select className="input py-1.5 text-sm" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="standard">{text.sort} {text.sorts.standard}</option>
              <option value="high">{text.sort} {text.sorts.high}</option>
              <option value="low">{text.sort} {text.sorts.low}</option>
              <option value="gap">{text.sort} {text.sorts.gap}</option>
            </select>
          </label>
        </div>
      </div>
      <div className="overflow-x-auto px-2 pb-3 sm:px-4">
        <table className="factor-table w-full min-w-[40rem] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-slate-500">
              <th className="rounded-s-xl bg-slate-50 px-3 py-3 text-start font-medium">#</th>
              <th className="bg-slate-50 px-3 py-3 text-start font-medium">{text.factor}</th>
              {show.person && <th className="bg-slate-50 px-3 py-3 text-center font-semibold" style={{ color: PERSON }}>{names.person}</th>}
              {show.dept && <th className="bg-slate-50 px-3 py-3 text-center font-semibold" style={{ color: DEPT }}>{names.dept}</th>}
              {show.org && <th className="bg-slate-50 px-3 py-3 text-center font-semibold" style={{ color: ORG }}>{names.org}</th>}
              <th className="bg-slate-50 px-3 py-3 text-center font-medium">{text.diff}</th>
              <th className="rounded-e-xl bg-slate-50 px-3 py-3 text-center font-medium">{text.status}</th>
            </tr>
          </thead>
          {groups.map((g) => {
            const rows = order(g.rows).filter(keep);
            if (!rows.length) return null;
            return (
              <tbody key={g.title}>
                <tr>
                  <td colSpan={cols} className="px-3 pb-1 pt-4">
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <span className="h-4 w-1 rounded-full bg-brand-500" aria-hidden />
                      {g.title}
                    </span>
                  </td>
                </tr>
                {rows.map((r) => {
                  const d = diffOf(r);
                  const state = d == null ? null : d > 0.05 ? "better" : d < -0.05 ? "improve" : "equal";
                  index += 1;
                  return (
                    <tr key={r.label} className="[&>td]:border-b [&>td]:border-slate-100">
                      <td className="px-3 py-3 text-slate-400">{pctFmt(locale, index, 0)}</td>
                      <td className="px-3 py-3 font-medium text-slate-800">{r.label}</td>
                      {show.person && <td className="px-3 py-3 text-center font-semibold" style={{ color: PERSON }}>{fmt(r.person)}</td>}
                      {show.dept && <td className="px-3 py-3 text-center font-semibold" style={{ color: DEPT }}>{fmt(r.dept)}</td>}
                      {show.org && <td className="px-3 py-3 text-center font-semibold" style={{ color: ORG }}>{fmt(r.org)}</td>}
                      <td className={`px-3 py-3 text-center font-semibold ${d == null ? "text-slate-400" : d > 0.05 ? "text-emerald-600" : d < -0.05 ? "text-amber-600" : "text-slate-500"}`} dir="ltr">
                        {d == null ? "—" : signed(d)}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {state && (
                          <span
                            className={`inline-block whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${
                              state === "better" ? "border-blue-200 bg-blue-50 text-blue-700" : state === "improve" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-slate-200 bg-slate-50 text-slate-600"
                            }`}
                          >
                            {state === "better" ? text.better : state === "improve" ? text.improve : text.equal}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </section>
  );
}

/**
 * "Download PDF": the server makes the report into a PDF file (the same as printing it) and the browser saves
 * it under the report's name. If that fails, the browser's print window opens instead.
 */
export function PdfButton({ label, busy, fileName }: { label: string; busy: string; fileName: string }) {
  const [working, setWorking] = useState(false);
  const print = () => {
    const old = document.title;
    document.title = fileName;
    window.print();
    document.title = old;
  };
  const download = async () => {
    setWorking(true);
    try {
      const q = new URLSearchParams(window.location.search);
      q.set("name", fileName);
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const res = await fetch(`${base}/api/report-pdf?${q}`);
      if (!res.ok) throw new Error(String(res.status));
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileName}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      print();
    } finally {
      setWorking(false);
    }
  };
  return (
    <button type="button" disabled={working} aria-busy={working} className="btn bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-70 print:hidden" onClick={download}>
      {working && <span className="me-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white align-[-3px]" aria-hidden />}
      {working ? busy : label}
    </button>
  );
}
