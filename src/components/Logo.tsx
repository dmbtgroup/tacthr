"use client";

import { withBase } from "@/lib/paths";
import { appName } from "@/lib/brand";
import { dirOf, type Lang } from "@/lib/i18n";
import { useT } from "./I18nProvider";

/**
 * The RASAD logo: the two figures and the name beside them (RASAD, or رصد on Arabic screens), in the
 * logo blue. `className` sizes the figures; the name follows the font size of `textClassName`.
 */
export function Logo({
  className = "h-9 w-auto",
  textClassName = "text-2xl",
  lang,
}: {
  className?: string;
  textClassName?: string;
  lang?: Lang;
}) {
  const t = useT();
  const l = lang ?? t.lang;
  return (
    <span className="inline-flex items-center gap-2 align-middle" dir={dirOf(l)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={withBase("/tacthr-mark.png")} alt="" className={className} />
      <span className={`font-extrabold leading-none text-brand-500 ${l === "ar" ? "" : "tracking-[0.08em]"} ${textClassName}`}>{appName(l)}</span>
    </span>
  );
}
