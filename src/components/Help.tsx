import { Modal } from "./Modal";
import { HELP, type HelpKey } from "@/lib/help";
import type { T } from "@/lib/i18n";

/** An (i) beside a heading that opens its short explanation. */
export function Help({ t, k }: { t: T | ((s: string) => string); k: HelpKey }) {
  const h = HELP[k];
  return (
    <Modal
      small
      title={t(h.title)}
      buttonAriaLabel={t(h.title)}
      buttonClassName="ms-1.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-brand-500 align-middle text-[11px] font-semibold italic leading-none text-brand-600 hover:bg-brand-50 print:hidden"
      buttonLabel={<span aria-hidden>i</span>}
    >
      <p className="text-sm leading-relaxed text-slate-700">{t(h.text)}</p>
    </Modal>
  );
}
