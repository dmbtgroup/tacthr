"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/I18nProvider";
import type { Mode } from "@/lib/format";

/**
 * The evaluation mode in Settings. Saving a different mode first asks for confirmation, since the
 * company's factors are replaced with the new mode's factors.
 */
export function ModeField({ value, names, aiReady = true }: { value: Mode; names: Record<Mode, string>; aiReady?: boolean }) {
  const t = useT();
  const [mode, setMode] = useState<Mode>(value);
  const select = useRef<HTMLSelectElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const confirmed = useRef(false);

  useEffect(() => {
    const form = select.current?.form;
    if (!form) return;
    function check(e: SubmitEvent) {
      // Other buttons in the form (e.g. removing the logo) don't save the mode.
      if (e.submitter?.hasAttribute("formaction") || confirmed.current) return;
      if (select.current?.value === value) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      dialog.current?.showModal();
      dialog.current?.focus();
    }
    form.addEventListener("submit", check, true);
    return () => form.removeEventListener("submit", check, true);
  }, [value]);

  function go() {
    confirmed.current = true;
    dialog.current?.close();
    select.current?.form?.requestSubmit();
  }

  return (
    <>
      <select ref={select} className="input" name="mode" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
        <option value="STANDARD">{names.STANDARD}</option>
        <option value="OWN">{names.OWN}</option>
        <option value="AI" disabled={!aiReady && value !== "AI"}>{names.AI}</option>
      </select>
      <dialog
        ref={dialog}
        tabIndex={-1}
        className="w-full max-w-md whitespace-normal rounded-lg p-0 text-start font-normal shadow-xl outline-none backdrop:bg-slate-900/40"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="space-y-3 p-6">
          <div className="flex items-center">
            <h2 className="text-lg font-semibold">{t("Change the evaluation mode?")}</h2>
            <button
              type="button"
              className="ms-auto rounded px-2 text-xl leading-none text-slate-500 outline-none hover:text-slate-900 focus-visible:bg-slate-100 focus-visible:text-slate-900"
              aria-label={t("Close")}
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </div>
          <p className="text-sm text-slate-600">
            {mode === "AI"
              ? t("The factors and weights will be removed, in open periods too, with their scores. The company's AI will suggest the new factors, and each one is used once you accept it. Closed periods keep theirs.")
              : t("The factors and weights will be replaced with the factors of {mode}, in open periods too. Factors you added or changed will be removed with their scores. Closed periods keep theirs.", { mode: names[mode] })}
          </p>
          <button type="button" className="btn-danger" onClick={go}>{t("Change and save")}</button>
        </div>
      </dialog>
    </>
  );
}
