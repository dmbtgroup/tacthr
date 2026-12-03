"use client";

import { MAKER_CONTACT, makerAddress, makerPhone } from "@/lib/brand";
import { useT } from "./I18nProvider";

/** The foot of every app page: House Of Management Engineering, who make RASD, with their address and phone. */
export function MakerFooter({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <footer className={`border-t border-slate-200 print:hidden ${className}`}>
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 text-xs leading-5 text-slate-500 sm:text-sm">
        <img src="/home-logo.webp" width={120} height={59} alt={t("House Of Management Engineering")} className="h-9 w-auto shrink-0 rounded bg-white p-0.5 sm:h-11" />
        <div className="min-w-0">
          <p>{t("Created by House Of Management Engineering")}</p>
          <p>
            {makerAddress(t.lang)} · {t("Phone")}:{" "}
            <a href={`tel:${MAKER_CONTACT.phone.tel}`} dir="ltr" className="hover:text-brand-700">
              {makerPhone(t.lang)}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
