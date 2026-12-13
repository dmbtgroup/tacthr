"use client";

import { useRef, useState, useTransition } from "react";
import { useT } from "@/components/I18nProvider";
import { parseMsg } from "@/lib/i18n/message";

/**
 * A form in a popup: saving keeps the popup open with what was typed, and shows any error at its top.
 * A second Save while the first is still saving is ignored.
 */
export function PopupForm({
  action,
  className,
  children,
}: {
  action: (form: FormData) => Promise<void>;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useT();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const top = useRef<HTMLParagraphElement>(null);
  return (
    <form
      className={`${className ?? ""} ${pending ? "pointer-events-none opacity-60" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const form = e.currentTarget;
        const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
        data.set("_popup", "1");
        start(async () => {
          const result = (await action(data)) as unknown as { error?: string } | undefined;
          if (result?.error) {
            setError(result.error);
            requestAnimationFrame(() => top.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
          } else {
            setError("");
            form.closest("dialog")?.close();
          }
        });
      }}
    >
      {error && (
        <p ref={top} role="alert" className="col-span-full basis-full rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {(() => {
            const { key, vars } = parseMsg(error);
            return t(key, vars);
          })()}
        </p>
      )}
      {children}
      {pending && (
        <span className="flex items-center gap-2 text-sm text-slate-600" role="status">
          <span className="block h-5 w-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" aria-hidden />
          {t("Please wait…")}
        </span>
      )}
    </form>
  );
}
