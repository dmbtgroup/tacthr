"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "./I18nProvider";
import { INFO_EMAIL } from "@/lib/brand";
import type { Band, PriceFreq, Prices } from "@/lib/pricing";

type Freq = PriceFreq;
const FREQS: { id: Freq; label: string }[] = [
  { id: "YEARLY", label: "Once a year" },
  { id: "HALF", label: "Every 6 months" },
  { id: "QUARTER", label: "Every 3 months" },
  { id: "MONTH", label: "Every month" },
];
const EVALUATIONS: Record<Freq, number> = { YEARLY: 1, HALF: 2, QUARTER: 4, MONTH: 12 };

/** The staff count a range's price per person is shown at: its top, or twice its start when open-ended. */
const topOf = (b: Band) => b.maxStaff ?? Math.max(b.minStaff, (b.minStaff - 1) * 2);

function Check() {
  return (
    <svg className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** "Simple pricing, sized to your company": the staff ranges, a frequency switch, the yearly price of each. */
export function Pricing({ prices }: { prices: Prices }) {
  const t = useT();
  const [freq, setFreq] = useState<Freq>("HALF");
  const fa = t.lang === "fa";
  const fmt = (v: number) => new Intl.NumberFormat(t.locale).format(v);
  const label = (b: Band) =>
    b.maxStaff == null ? t("{n} staff or more", { n: fmt(b.minStaff) }) : t("{from}–{to} staff", { from: fmt(b.minStaff), to: fmt(b.maxStaff) });
  const off = prices.discount;
  const money = (s: Band) =>
    fa ? new Intl.NumberFormat("fa-IR").format(s.toman[freq]) : `$${new Intl.NumberFormat("en-US").format(s.usd[freq])}`;
  const perPerson = (s: Band) =>
    fa
      ? new Intl.NumberFormat("fa-IR").format(Math.round(s.toman[freq] / topOf(s) / 1000) * 1000)
      : `$${(s.usd[freq] / topOf(s)).toFixed(2)}`;
  const n = EVALUATIONS[freq];
  return (
    <section id="pricing" className="scroll-mt-6 space-y-6">
      <div className="mx-auto max-w-2xl space-y-3 text-center">
        <h2 className="text-3xl font-bold text-ink">{t("Simple pricing, sized to your company")}</h2>
        <p className="text-slate-600">{t("Every feature in every plan. The price depends only on how many staff you evaluate, and how often.")}</p>
        <div className="flex flex-wrap justify-center gap-2 text-xs font-semibold">
          {off > 0 && <span className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700">{t("Launch price: {n} % off the first year", { n: fmt(off) })}</span>}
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
      <div className={`grid gap-4 sm:grid-cols-2 ${["lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4", "lg:grid-cols-5", "lg:grid-cols-3", "lg:grid-cols-4"][Math.min(prices.bands.length, 7) - 1] ?? "lg:grid-cols-4"}`}>
        {prices.bands.map((s, i) => {
          const featured = i === 1;
          const last = i === prices.bands.length - 1;
          return (
            <div key={s.id} className={`relative flex flex-col rounded-2xl bg-white p-5 shadow-sm ${featured ? "border-2 border-brand-500" : "border border-slate-200"}`}>
              {featured && (
                <span className="absolute -top-3 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-500 px-3 py-1 text-[10px] font-bold uppercase text-white rtl:translate-x-1/2">
                  {t("Most chosen")}
                </span>
              )}
              <p className="font-bold text-ink">{label(s)}</p>
              <p className="mt-3 whitespace-nowrap text-3xl font-extrabold text-slate-800">
                {money(s)}
                {fa && <span className="ms-1 text-sm font-medium text-slate-500">{t("toman")}</span>}
              </p>
              <p className="text-xs text-slate-500">{t("a year, before tax")}</p>
              {off > 0 && <span className="mt-3 self-start rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">{t("−{n} % in the first year", { n: fmt(off) })}</span>}
              <ul className="my-4 space-y-2 text-sm text-slate-700">
                <li className="flex gap-2"><Check />{t("Every feature included")}</li>
                <li className="flex gap-2"><Check />{t("Unlimited sign-ins")}</li>
                <li className="flex gap-2"><Check />{t.n(n, "{n} evaluation a year", "{n} evaluations a year", { n: new Intl.NumberFormat(t.locale).format(n) })}</li>
                {last && <li className="flex gap-2"><Check />{t("Help with setup and import")}</li>}
              </ul>
              <p className="mt-auto rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
                {t("About {price} per person a year at {n} staff", { price: `${perPerson(s)}${fa ? ` ${t("toman")}` : ""}`, n: fmt(topOf(s)) })}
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
