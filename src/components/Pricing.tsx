"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "./I18nProvider";
import { INFO_EMAIL } from "@/lib/brand";

type Freq = "YEARLY" | "HALF" | "QUARTER" | "MONTH";
const FREQS: { id: Freq; label: string }[] = [
  { id: "YEARLY", label: "Once a year" },
  { id: "HALF", label: "Every 6 months" },
  { id: "QUARTER", label: "Every 3 months" },
  { id: "MONTH", label: "Every month" },
];
const EVALUATIONS: Record<Freq, number> = { YEARLY: 1, HALF: 2, QUARTER: 4, MONTH: 12 };

/**
 * The yearly prices of the pricing chapter (docs/PRICING.md): dollars on English pages, toman on Persian
 * ones, by size and by how often staff are evaluated. `top` is the staff count the price per person is
 * shown at.
 */
const SIZES: { label: string; top: number; usd: Record<Freq, number>; toman: Record<Freq, number> }[] = [
  {
    label: "1–50 staff",
    top: 50,
    usd: { YEARLY: 490, HALF: 610, QUARTER: 780, MONTH: 1080 },
    toman: { YEARLY: 25_000_000, HALF: 31_000_000, QUARTER: 40_000_000, MONTH: 55_000_000 },
  },
  {
    label: "51–100 staff",
    top: 100,
    usd: { YEARLY: 880, HALF: 1100, QUARTER: 1410, MONTH: 1940 },
    toman: { YEARLY: 45_000_000, HALF: 56_000_000, QUARTER: 72_000_000, MONTH: 99_000_000 },
  },
  {
    label: "101–150 staff",
    top: 150,
    usd: { YEARLY: 1270, HALF: 1590, QUARTER: 2040, MONTH: 2800 },
    toman: { YEARLY: 65_000_000, HALF: 81_000_000, QUARTER: 104_000_000, MONTH: 143_000_000 },
  },
  {
    label: "151–250 staff",
    top: 250,
    usd: { YEARLY: 1860, HALF: 2330, QUARTER: 2980, MONTH: 4100 },
    toman: { YEARLY: 95_000_000, HALF: 119_000_000, QUARTER: 152_000_000, MONTH: 209_000_000 },
  },
  {
    label: "251 staff or more",
    top: 500,
    usd: { YEARLY: 2550, HALF: 3190, QUARTER: 4080, MONTH: 5610 },
    toman: { YEARLY: 130_000_000, HALF: 163_000_000, QUARTER: 208_000_000, MONTH: 286_000_000 },
  },
];

function Check() {
  return (
    <svg className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** "Simple pricing, sized to your company": five sizes, a frequency switch, the yearly price of each. */
export function Pricing() {
  const t = useT();
  const [freq, setFreq] = useState<Freq>("HALF");
  const fa = t.lang === "fa";
  const money = (s: (typeof SIZES)[number]) =>
    fa ? new Intl.NumberFormat("fa-IR").format(s.toman[freq]) : `$${new Intl.NumberFormat("en-US").format(s.usd[freq])}`;
  const perPerson = (s: (typeof SIZES)[number]) =>
    fa
      ? new Intl.NumberFormat("fa-IR").format(Math.round(s.toman[freq] / s.top / 1000) * 1000)
      : `$${(s.usd[freq] / s.top).toFixed(2)}`;
  const n = EVALUATIONS[freq];
  return (
    <section id="pricing" className="scroll-mt-6 space-y-6">
      <div className="mx-auto max-w-2xl space-y-3 text-center">
        <h2 className="text-3xl font-bold text-ink">{t("Simple pricing, sized to your company")}</h2>
        <p className="text-slate-600">{t("Every feature in every plan. The price depends only on how many staff you evaluate, and how often.")}</p>
        <div className="flex flex-wrap justify-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700">{t("Launch price: 30 % off the first year")}</span>
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700">{t("Paid once a year · tax added")}</span>
        </div>
      </div>
      <div className="flex justify-center">
        <div className="inline-flex flex-wrap justify-center gap-1 rounded-full border border-slate-300 bg-white p-1" role="radiogroup" aria-label={t("How often staff are evaluated")}>
          {FREQS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={freq === f.id}
              onClick={() => setFreq(f.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${freq === f.id ? "bg-brand-500 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {t(f.label)}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {SIZES.map((s, i) => {
          const featured = i === 1;
          const last = i === SIZES.length - 1;
          return (
            <div key={s.label} className={`relative flex flex-col rounded-2xl bg-white p-5 shadow-sm ${featured ? "border-2 border-brand-500" : "border border-slate-200"}`}>
              {featured && (
                <span className="absolute -top-3 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-500 px-3 py-1 text-[10px] font-bold uppercase text-white rtl:translate-x-1/2">
                  {t("Most chosen")}
                </span>
              )}
              <p className="font-bold text-ink">{t(s.label)}</p>
              <p className="mt-3 whitespace-nowrap text-3xl font-extrabold text-slate-800">
                {money(s)}
                {fa && <span className="ms-1 text-sm font-medium text-slate-500">{t("toman")}</span>}
              </p>
              <p className="text-xs text-slate-500">{t("a year, before tax")}</p>
              <span className="mt-3 self-start rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">{t("−30 % in the first year")}</span>
              <ul className="my-4 space-y-2 text-sm text-slate-700">
                <li className="flex gap-2"><Check />{t("Every feature included")}</li>
                <li className="flex gap-2"><Check />{t("Unlimited sign-ins")}</li>
                <li className="flex gap-2"><Check />{t.n(n, "{n} evaluation a year", "{n} evaluations a year", { n: new Intl.NumberFormat(t.locale).format(n) })}</li>
                {last && <li className="flex gap-2"><Check />{t("Help with setup and import")}</li>}
              </ul>
              <p className="mt-auto rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
                {t("About {price} per person a year at {n} staff", { price: `${perPerson(s)}${fa ? ` ${t("toman")}` : ""}`, n: new Intl.NumberFormat(t.locale).format(s.top) })}
              </p>
              <a
                href={`mailto:${INFO_EMAIL}?subject=RASAD`}
                className={`mt-3 rounded-lg px-3 py-2 text-center text-sm font-semibold ${featured ? "bg-brand-500 text-white hover:bg-brand-600" : "border border-ink text-ink hover:bg-slate-50"}`}
              >
                {t("Get started")}
              </a>
            </div>
          );
        })}
      </div>
      <p className="text-center text-sm text-slate-600">
        {t("Every plan: up to three scorers per person, both evaluation modes, notifications and reminders, reports and rankings, Persian and English, and staff import from Excel.")}{" "}
        <Link href="/try" className="font-medium text-brand-700 hover:underline">{t("Try the demo")}</Link>
      </p>
    </section>
  );
}
