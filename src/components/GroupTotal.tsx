"use client";

import { useEffect, useState } from "react";
import { useT } from "./I18nProvider";
import { latinDigits } from "@/lib/dates";
import { num } from "@/lib/format";

type Group = { label: string; names: string[]; value: number };

/**
 * The total row of a factors table: everyone else's total, with a list to show another department's or
 * job title's. With `live`, the totals follow what is typed in the weight boxes.
 */
export function GroupTotal({ groups, live = false }: { groups: Group[]; live?: boolean }) {
  const t = useT();
  const [pick, setPick] = useState(0);
  const [values, setValues] = useState(groups.map((g) => g.value));
  const names = [...new Set(groups.flatMap((g) => g.names))];
  useEffect(() => {
    if (!live) return;
    const boxes = names.flatMap((n) => [...document.getElementsByName(n)] as HTMLInputElement[]);
    const weight = (n: string) => boxes.filter((b) => b.name === n).reduce((s, b) => s + (Number(latinDigits(b.value)) || 0), 0);
    const count = () => setValues(groups.map((g) => g.names.reduce((s, n) => s + weight(n), 0)));
    boxes.forEach((b) => b.addEventListener("input", count));
    count();
    return () => boxes.forEach((b) => b.removeEventListener("input", count));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, names.join()]);
  const g = Math.min(pick, groups.length - 1);
  return (
    <tr className="font-semibold">
      <td className="ps-4">
        {groups.length > 1 ? (
          <select className="input w-auto py-1 font-semibold" value={g} onChange={(e) => setPick(Number(e.target.value))} aria-label={t("Total")}>
            {groups.map((x, i) => (
              <option key={x.label} value={i}>{x.label}</option>
            ))}
          </select>
        ) : (
          groups[0]?.label
        )}
      </td>
      <td className="text-center">{num(t, values[g] ?? 0)}</td>
      <td />
    </tr>
  );
}
