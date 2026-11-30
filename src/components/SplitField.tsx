"use client";

import { useState } from "react";
import { useT } from "./I18nProvider";
import { latinDigits } from "@/lib/dates";
import { num } from "@/lib/format";

/** Efficiency's share and, beside it, effectiveness's: the rest of 100. Read-only without a name. */
export function SplitField({ name, value }: { name?: string; value: number }) {
  const t = useT();
  const [eff, setEff] = useState(String(value));
  const n = Number(latinDigits(eff));
  const rest = Number.isInteger(n) && n >= 0 && n <= 100 ? 100 - n : null;
  const box = "input w-20 text-center";
  return (
    <div className="flex items-end gap-2">
      <div>
        <label className="label">{t("Efficiency")}</label>
        {name ? (
          <input className={box} name={name} inputMode="numeric" value={eff} onChange={(e) => setEff(e.target.value)} required />
        ) : (
          <p className={`${box} bg-slate-50`}>{num(t, value)}</p>
        )}
      </div>
      <span className="pb-2 text-slate-500">/</span>
      <div>
        <label className="label">{t("Effectiveness")}</label>
        <p className={`${box} bg-slate-50`}>{rest == null ? "—" : num(t, rest)}</p>
      </div>
    </div>
  );
}
