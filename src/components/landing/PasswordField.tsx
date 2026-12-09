"use client";

import { useState } from "react";

/** A password box with an eye button that shows or hides what was typed. */
export function PasswordField({ id, name, autoComplete, showLabel, hideLabel }: { id: string; name: string; autoComplete: string; showLabel: string; hideLabel: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="lp-pass" dir="ltr">
      <input id={id} name={name} type={shown ? "text" : "password"} autoComplete={autoComplete} dir="ltr" required />
      <button type="button" className="lp-pass-eye" onClick={() => setShown((s) => !s)} aria-label={shown ? hideLabel : showLabel} title={shown ? hideLabel : showLabel} aria-pressed={shown}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {shown && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  );
}
