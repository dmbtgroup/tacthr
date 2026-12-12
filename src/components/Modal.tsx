"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/I18nProvider";

/** A button that opens its children in a modal overlay (closes with ✕, Esc or a click on the backdrop). */
export function Modal({
  buttonLabel,
  buttonAriaLabel,
  buttonClassName = "btn-primary",
  title,
  titleExtra,
  defaultOpen = false,
  wide = false,
  noButton = false,
  small = false,
  children,
}: {
  buttonLabel?: React.ReactNode;
  /** The button's accessible name, when its label is an icon. */
  buttonAriaLabel?: string;
  buttonClassName?: string;
  title: string;
  /** Shown after the title, e.g. a help (i). */
  titleExtra?: React.ReactNode;
  defaultOpen?: boolean;
  /** Room for a table, e.g. an import preview. */
  wide?: boolean;
  /** Opened by the page (with defaultOpen), not by a button. */
  noButton?: boolean;
  /** A short text, e.g. help. */
  small?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useT();
  // Closing without saving throws away what was typed: the contents start afresh next time.
  const [round, setRound] = useState(0);
  // A form inside is being saved: a second tap on Save would send it twice.
  const [busy, setBusy] = useState(false);
  useEffect(() => setBusy(false), [children, round]);

  // Focus the dialog itself rather than its first button, so Safari doesn't outline the ✕ on open.
  function open() {
    ref.current?.showModal();
    ref.current?.focus();
  }

  useEffect(() => {
    if (defaultOpen) open();
  }, [defaultOpen]);

  return (
    <>
      {!noButton && (
        <button type="button" className={buttonClassName} onClick={open} aria-label={buttonAriaLabel} title={buttonAriaLabel}>
          {buttonLabel}
        </button>
      )}
      <dialog
        ref={ref}
        tabIndex={-1}
        className={`w-full ${wide ? "max-w-5xl" : small ? "max-w-md" : "max-w-2xl"} whitespace-normal rounded-lg p-0 text-start font-normal shadow-xl outline-none backdrop:bg-slate-900/40`}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        onClose={() => setRound((r) => r + 1)}
      >
        <div className="p-6">
          <div className="mb-4 flex items-center">
            <h2 className="flex items-center text-lg font-semibold">{title}{titleExtra}</h2>
            <button
              type="button"
              className="ms-auto rounded px-2 text-xl leading-none text-slate-500 outline-none hover:text-slate-900 focus-visible:bg-slate-100 focus-visible:text-slate-900"
              aria-label={t("Close")}
              onClick={() => ref.current?.close()}
            >
              ×
            </button>
          </div>
          {/* The × above closes it; popups have no Cancel button. */}
          <div
            key={round}
            className={busy ? "pointer-events-none opacity-60" : undefined}
            onSubmitCapture={(e) => {
              if (busy) e.preventDefault();
              setBusy(true);
            }}
          >
            {children}
          </div>
        </div>
      </dialog>
    </>
  );
}
