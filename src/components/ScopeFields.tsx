"use client";

import { useState } from "react";
import { useT } from "@/components/I18nProvider";

type Scope = "all" | "dept" | "title";

/** Who an effectiveness factor is for: the whole company, some departments or some job titles. */
export function ScopeFields({
  depts,
  titles,
  deptIds = [],
  jobTitles = [],
}: {
  depts: { id: string; name: string }[];
  titles: string[];
  deptIds?: string[];
  jobTitles?: string[];
}) {
  const t = useT();
  const [scope, setScope] = useState<Scope>(deptIds.length ? "dept" : jobTitles.length ? "title" : "all");
  // Job titles no one has any more still show while the factor is for them.
  const allTitles = [...titles, ...jobTitles.filter((j) => !titles.some((x) => x.toLowerCase() === j.toLowerCase()))];
  const options: [Scope, string][] = [
    ["all", t("Whole company")],
    ["dept", t("Departments")],
    ["title", t("Job titles")],
  ];
  const boxes = (name: string, list: { value: string; label: string }[], checked: string[]) =>
    list.length ? (
      <div className="grid max-h-48 gap-x-4 gap-y-1.5 overflow-y-auto rounded-md border border-slate-200 p-2.5 text-sm sm:grid-cols-2 dark:border-slate-700">
        {list.map((o) => (
          <label key={o.value} className="flex items-center gap-1.5">
            <input type="checkbox" name={name} value={o.value} defaultChecked={checked.some((c) => c.toLowerCase() === o.value.toLowerCase())} />
            <span className="truncate">{o.label}</span>
          </label>
        ))}
      </div>
    ) : (
      <p className="text-sm text-slate-500">{name === "dept" ? t("No departments yet.") : t("No job titles yet.")}</p>
    );
  return (
    <div className="space-y-2">
      <label className="label">{t("Applies to")}</label>
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
        {options.map(([v, label]) => (
          <label key={v} className="flex items-center gap-1.5">
            <input type="radio" name="scope" value={v} checked={scope === v} onChange={() => setScope(v)} /> {label}
          </label>
        ))}
      </div>
      {scope === "dept" && boxes("dept", depts.map((d) => ({ value: d.id, label: d.name })), deptIds)}
      {scope === "title" && boxes("title", allTitles.map((x) => ({ value: x, label: x })), jobTitles)}
    </div>
  );
}
