"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useT } from "./I18nProvider";
import { MakerFooter } from "./MakerFooter";

/** `extra`: on phones, in the ☰ menu rather than the Dock. */
export type ShellLink = { href: string; label: string; icon: keyof typeof ICONS; extra?: boolean };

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
  more: "M4 6.5h16M4 12h16M4 17.5h16",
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
/** The rise, `w` wide: from the bottom edge, a smooth bell up near the top around the item, and down again. */
function rise(w: number, h: number) {
  const b = h - 0.9;
  return `M0 ${b}C${w * 0.3} ${b} ${w * 0.18} 4 ${w / 2} 4C${w * 0.82} 4 ${w * 0.7} ${b} ${w} ${b}`;
}
const LINE = "#1488f2";

export function AppShell({
  links,
  brand,
  account,
  meId,
  children,
}: {
  links: ShellLink[];
  /** The user's own staff record: their own person report is "My results", not Reports. */
  meId?: string | null;
  brand: React.ReactNode;
  account: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const search = useSearchParams();
  const mine = !!meId && pathname === "/reports" && search.get("view") === "person" && search.get("person") === meId;
  const isActive = (href: string) =>
    href === "/me" ? mine : !(mine && href === "/reports") && (pathname === href || pathname.startsWith(`${href}/`));
  const extras = links.filter((l) => l.extra);
  const extraActive = extras.some((l) => isActive(l.href));

  // The glowing line along the bottom rises around the current page's item: measured, then slid there.
  const barRef = useRef<HTMLDivElement>(null);
  const [glow, setGlow] = useState<{ x: number; w: number; h: number; r: number } | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const bar = barRef.current;
      const cur = [...(bar?.querySelectorAll<HTMLElement>("[data-current='true']") ?? [])].find((el) => el.offsetParent !== null);
      if (!bar || !cur) return setGlow(null);
      const b = bar.getBoundingClientRect();
      const c = cur.getBoundingClientRect();
      // The bar's ends leave room for the rise, so it centres on the first and last items too.
      const x = c.left - b.left + c.width / 2;
      const r = Math.round(c.width * 1.6);
      setGlow({ x: Math.min(Math.max(x, 22 + r / 2), b.width - 22 - r / 2), w: b.width, h: b.height, r });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [pathname, search, open, links.length]);

  /** One Dock item: the icon and its label; the current page's sits in the bump, in the brand blue. */
  const item = (icon: keyof typeof ICONS, label: string, active: boolean) => (
    <>
      <span
        className={`flex h-8 w-8 items-center justify-center transition-all duration-300 ${
          active ? "text-brand-600 drop-shadow-[0_0_6px_rgba(20,136,242,0.45)]" : "text-slate-600 group-hover:-translate-y-0.5 group-hover:text-brand-600"
        }`}
      >
        <Icon name={icon} className="h-[22px] w-[22px]" />
      </span>
      <span className={`max-w-full truncate text-[11px] leading-tight transition-colors sm:text-xs ${active ? "font-semibold text-brand-700" : "text-slate-600 group-hover:text-brand-700"}`}>
        {label}
      </span>
    </>
  );

  /** One Dock button: the icon tile, its label and the dot under the current page. */
  const tile = (icon: keyof typeof ICONS, label: string, active: boolean) => (
    <>
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm transition-transform duration-150 group-hover:-translate-y-1.5 group-hover:scale-110 sm:h-12 sm:w-12 ${
          active ? "bg-brand-500 text-white shadow-brand-500/40" : "bg-gradient-to-b from-white/60 to-slate-100/40 text-slate-600 ring-1 ring-slate-200/70"
        }`}
      >
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <span className={`max-w-full truncate text-[11px] leading-tight sm:text-xs ${active ? "font-semibold text-brand-700" : "text-slate-600"}`}>{label}</span>
      <span className={`h-1 w-1 rounded-full ${active ? "bg-brand-500" : "bg-transparent"}`} aria-hidden />
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b print:hidden border-slate-200 bg-white/90 text-ink backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:py-3">
          <div className="min-w-0">{brand}</div>
          <div className="ms-auto flex items-center gap-3 text-sm text-slate-500">{account}</div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-6 print:max-w-none print:p-0">{children}</main>
      {/* Room under the footer for the menu that floats over the bottom of the page. */}
      <MakerFooter className="pb-28" />

      {/* Phones: the extra pages in a menu above the Dock. */}
      {open && (
        <div className="fixed inset-0 z-20 sm:hidden print:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/30" aria-hidden />
          <div
            id="more-menu"
            role="menu"
            className="absolute inset-x-3 bottom-28 rounded-3xl border border-white/50 bg-white/70 p-3 shadow-[0_10px_40px_rgba(15,23,42,0.25)] backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center px-2">
              <span className="text-sm font-semibold text-slate-700">{t("More")}</span>
              <button
                type="button"
                className="ms-auto rounded px-2 text-xl leading-none text-slate-500 hover:text-slate-900"
                aria-label={t("Close")}
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <ul className="grid grid-cols-4 gap-1">
              {extras.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} role="menuitem" aria-current={isActive(l.href) ? "page" : undefined} className="group flex flex-col items-center gap-1 py-1">
                    {tile(l.icon, l.label, isActive(l.href))}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <nav aria-label={t("Menu")} className="fixed inset-x-0 bottom-3 z-30 flex justify-center px-2 print:hidden">
        <div ref={barRef} className="relative max-w-full">
          <ul className="flex max-w-full gap-0.5 rounded-3xl border border-slate-300/70 bg-white/45 px-[42px] pb-2.5 pt-2.5 shadow-[0_10px_40px_rgba(15,23,42,0.18)] backdrop-blur-sm backdrop-saturate-150 sm:gap-1 sm:px-12">
            {links.map((l) => (
              <li key={l.href} className={`shrink-0 ${l.extra ? "hidden sm:block" : ""}`}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  data-current={isActive(l.href) && !open}
                  className="group flex w-14 flex-col items-center gap-0.5 sm:w-[4.5rem]"
                >
                  {item(l.icon, l.label, isActive(l.href) && !open)}
                </Link>
              </li>
            ))}
            {extras.length > 0 && (
              <li className="shrink-0 sm:hidden">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls="more-menu"
                  onClick={() => setOpen((o) => !o)}
                  data-current={open || extraActive}
                  className="group flex w-14 flex-col items-center gap-0.5"
                >
                  {item("more", t("More"), open || extraActive)}
                </button>
              </li>
            )}
          </ul>
          {glow && (
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {/* The line along the bottom, up into the rounded corners where it fades, on each side of the rise. */}
              <span
                className="absolute bottom-0 left-0 h-9 rounded-bl-3xl border-b-[1.8px] border-l-[1.8px] transition-[width] duration-300 ease-out [mask-image:linear-gradient(to_top,black_45%,transparent)]"
                style={{ width: glow.x - glow.r / 2 + 0.5, borderColor: LINE, filter: `drop-shadow(0 0 3px ${LINE})` }}
              />
              <span
                className="absolute bottom-0 right-0 h-9 rounded-br-3xl border-b-[1.8px] border-r-[1.8px] transition-[width] duration-300 ease-out [mask-image:linear-gradient(to_top,black_45%,transparent)]"
                style={{ width: glow.w - glow.x - glow.r / 2 + 0.5, borderColor: LINE, filter: `drop-shadow(0 0 3px ${LINE})` }}
              />
              {/* The rise around the current item, softly lit inside. */}
              <svg
                className="absolute bottom-0 left-0 overflow-visible transition-transform duration-300 ease-out"
                width={glow.r}
                height={glow.h}
                viewBox={`0 0 ${glow.r} ${glow.h}`}
                style={{ transform: `translateX(${glow.x - glow.r / 2}px)` }}
              >
                <defs>
                  <linearGradient id="dock-rise" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0" stopColor={LINE} stopOpacity="0.16" />
                    <stop offset="1" stopColor={LINE} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={rise(glow.r, glow.h)} fill="url(#dock-rise)" />
                <path d={rise(glow.r, glow.h)} fill="none" stroke={LINE} strokeWidth="1.8" style={{ filter: `drop-shadow(0 0 3px ${LINE})` }} />
              </svg>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}
