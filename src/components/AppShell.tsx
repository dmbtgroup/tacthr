"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "./I18nProvider";

export type ShellLink = { href: string; label: string; icon: keyof typeof ICONS };

const ICONS = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  staff: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6m13 9v-1a4 4 0 0 0-3-3.87M16 4.13a3 3 0 0 1 0 5.75",
  evaluations: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9",
  salaries: "M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  reports: "M3 3v18h18M7 15l4-4 3 3 5-6",
  factors: "M4 6h16M4 12h10M4 18h6",
  users: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-8 9a8 8 0 0 1 16 0",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6m7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2",
  alerts: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  platform: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6",
  me: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7 9a7 7 0 0 1 14 0M17 3.5l1.5 1.5L21 2.5",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  signout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
} as const;

export function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

/** The page frame: a slim top bar (company, bell, account) and a Dock-style menu at the bottom, as on macOS. */
export function AppShell({
  links,
  brand,
  account,
  children,
}: {
  links: ShellLink[];
  brand: React.ReactNode;
  account: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useT();
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b print:hidden border-slate-200 bg-white/90 text-ink backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:py-3">
          <div className="min-w-0">{brand}</div>
          <div className="ms-auto flex items-center gap-3 text-sm text-slate-500">{account}</div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-36 pt-6 print:max-w-none print:p-0">{children}</main>
      <nav
        aria-label={t("Menu")}
        className="fixed inset-x-0 bottom-3 z-10 flex justify-center px-2 print:hidden"
      >
        <ul className="flex max-w-full gap-1 overflow-x-auto rounded-3xl border border-white/60 bg-white/75 px-2 pb-1.5 pt-2 shadow-[0_10px_40px_rgba(15,23,42,0.18)] backdrop-blur-xl sm:gap-2 sm:px-3">
          {links.map((l) => {
            const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <li key={l.href} className="shrink-0">
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className="group flex w-16 flex-col items-center gap-1 sm:w-[4.5rem]"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm transition-transform duration-150 group-hover:-translate-y-1.5 group-hover:scale-110 sm:h-12 sm:w-12 ${
                      active ? "bg-brand-500 text-white shadow-brand-500/40" : "bg-gradient-to-b from-white to-slate-100 text-slate-600 ring-1 ring-slate-200"
                    }`}
                  >
                    <Icon name={l.icon} className="h-6 w-6" />
                  </span>
                  <span className={`max-w-full truncate text-[11px] leading-tight sm:text-xs ${active ? "font-semibold text-brand-700" : "text-slate-600"}`}>{l.label}</span>
                  <span className={`h-1 w-1 rounded-full ${active ? "bg-brand-500" : "bg-transparent"}`} aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
