"use client";

import { useEffect, useState } from "react";
import { useT } from "./I18nProvider";
import { latinDigits } from "@/lib/dates";
import { num } from "@/lib/format";

/** The total of some weight boxes, following what is typed in them. */
export function WeightTotal({ names, value }: { names: string[]; value: number }) {
  const t = useT();
  const [sum, setSum] = useState(value);
  useEffect(() => {
    const boxes = names.flatMap((n) => [...document.getElementsByName(n)] as HTMLInputElement[]);
    const count = () => setSum(boxes.reduce((s, b) => s + (Number(latinDigits(b.value)) || 0), 0));
    boxes.forEach((b) => b.addEventListener("input", count));
    count();
    return () => boxes.forEach((b) => b.removeEventListener("input", count));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names.join()]);
  return <>{num(t, sum)}</>;
}
