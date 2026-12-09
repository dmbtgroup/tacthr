"use client";

import { useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "dir"> & { showLabel: string; hideLabel: string };

/** A password box with an eye button that shows or hides what was typed. */
export function PasswordField({ showLabel, hideLabel, style, ...input }: Props) {
  const [shown, setShown] = useState(false);
  const label = shown ? hideLabel : showLabel;
  return (
    <div className="relative" dir="ltr">
      <input {...input} type={shown ? "text" : "password"} dir="ltr" style={{ ...style, paddingRight: 40 }} />
      <button
        type="button"
        className="absolute inset-y-0 right-1 flex items-center px-2 text-slate-400 hover:text-slate-700"
        onClick={() => setShown((s) => !s)}
        aria-label={label}
        title={label}
        aria-pressed={shown}
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {shown && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  );
}
