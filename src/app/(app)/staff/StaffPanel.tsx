import Link from "next/link";
import type { T } from "@/lib/i18n";
import { num } from "@/lib/format";

/** A panel on the Staff tab that opens one of its pages, with a few counts. */
export function StaffPanel({ t, href, title, note, stats }: { t: T; href: string; title: string; note: string; stats: [string, number][] }) {
  return (
    <Link href={href} className="card flex flex-wrap items-center gap-x-6 gap-y-2 transition hover:border-brand-500 hover:shadow-md">
      <div className="me-auto">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-slate-500">{note}</p>
      </div>
      <div className="flex flex-wrap gap-6 text-center">
        {stats.map(([label, n]) => (
          <div key={label}>
            <p className="text-2xl font-semibold text-brand-700">{num(t, n)}</p>
            <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      <span aria-hidden className="inline-block text-2xl text-brand-600 rtl:rotate-180">›</span>
    </Link>
  );
}

/** Back to the Staff tab's panels. */
export function BackLink({ t }: { t: T }) {
  return (
    <Link href="/staff" className="text-sm text-slate-500 hover:text-brand-700">
      <span className="inline-block rtl:rotate-180" aria-hidden>←</span> {t("Staff")}
    </Link>
  );
}
