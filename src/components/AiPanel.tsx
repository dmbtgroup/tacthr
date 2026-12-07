"use client";

import { useActionState, useState } from "react";
import { useT } from "@/components/I18nProvider";
import { Modal } from "@/components/Modal";
import { disconnectAi, issueAiCode } from "@/app/platform/actions";

function Copy({ text }: { text: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-secondary shrink-0 px-2 py-1 text-xs"
      onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true))}
    >
      {done ? t("Copied") : t("Copy")}
    </button>
  );
}

/** The company's AI scorer on the platform: add it, give it a new code, or disconnect it. */
export function AiPanel({ orgId, url, ai }: { orgId: string; url: string; ai: { name: string; lastUsed: string | null } | null }) {
  const t = useT();
  const [state, action, pending] = useActionState(issueAiCode, null);
  return (
    <div className="space-y-3">
      {state?.code && (
        <div className="space-y-2 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm">
          <p className="font-medium text-emerald-900">{t("Give these two to the company. The code is shown only now.")}</p>
          <div>
            <span className="label">{t("Address (URL)")}</span>
            <div className="flex items-center gap-2">
              <code className="input min-w-0 flex-1 truncate bg-white text-start" dir="ltr">{url}</code>
              <Copy text={url} />
            </div>
          </div>
          <div>
            <span className="label">{t("Code")}</span>
            <div className="flex items-center gap-2">
              <code className="input min-w-0 flex-1 truncate bg-white text-start" dir="ltr">{state.code}</code>
              <Copy text={state.code} />
            </div>
          </div>
        </div>
      )}
      {state?.error && <p className="text-sm text-red-700">{t(state.error)}</p>}
      {ai ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="me-auto text-sm">
            <span className="font-medium">{ai.name}</span>
            <span className="ms-2 text-slate-500">{ai.lastUsed ? t("Last used {date}", { date: ai.lastUsed }) : t("Not used yet")}</span>
          </p>
          <form action={action}>
            <input type="hidden" name="orgId" value={orgId} />
            <button className="btn-secondary" type="submit" disabled={pending}>{t("New code")}</button>
          </form>
          <Modal buttonLabel={t("Disconnect")} buttonClassName="btn-danger" title={t("Disconnect the AI")} small>
            <form action={disconnectAi} className="space-y-3 text-start">
              <input type="hidden" name="orgId" value={orgId} />
              <p className="text-sm text-slate-600">{t("The AI can no longer score this company. Scores it already gave stay.")}</p>
              <button className="btn-danger" type="submit">{t("Disconnect")}</button>
            </form>
          </Modal>
        </div>
      ) : (
        <form action={action} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="orgId" value={orgId} />
          <div className="min-w-0 flex-1">
            <label className="label">{t("Name")}</label>
            <input className="input" name="name" placeholder={t("e.g. Company AI")} required />
          </div>
          <button className="btn-primary" type="submit" disabled={pending}>{t("Add AI")}</button>
        </form>
      )}
    </div>
  );
}
