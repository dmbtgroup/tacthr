"use client";

import { useState } from "react";
import { dirOf } from "@/lib/i18n";
import { appName } from "@/lib/brand";
import type { SiteLang } from "@/lib/site";

export type DemoPerson = { role: string; label: string; email: string };

/**
 * Looks like a sign-in form: choose who to be, and the button signs in to the demo company as that person
 * (GET /demo/start?role=…&lang=…). The email and password are shown only; there is nothing to type.
 */
export function DemoCard({
  people,
  lang,
  company,
  text,
}: {
  people: DemoPerson[];
  lang: SiteLang;
  company: string;
  text: { demo: string; signInAs: string; email: string; password: string; button: string };
}) {
  const [role, setRole] = useState(people[0]?.role ?? "HR");
  const person = people.find((p) => p.role === role) ?? people[0];
  return (
    <form className="lp-card" method="get" action="/demo/start">
      <input type="hidden" name="lang" value={lang} />
      <div className="lp-card-head">
        <span className="lp-brand lp-brand-sm" dir={dirOf(lang)}>
          <img src="/tacthr-mark.png" alt="" />
          <span className={lang === "ar" ? "lp-name lp-name-ar" : "lp-name"}>{appName(lang)}</span>
        </span>
        <b>{company}</b>
        <span className="lp-tag">{text.demo}</span>
      </div>
      <div className="lp-field">
        <label htmlFor="demo-role">{text.signInAs}</label>
        <select id="demo-role" name="role" value={role} onChange={(e) => setRole(e.target.value)}>
          {people.map((p) => (
            <option key={p.role} value={p.role}>{p.label}</option>
          ))}
        </select>
      </div>
      <div className="lp-field">
        <label htmlFor="demo-email">{text.email}</label>
        <input id="demo-email" value={person?.email ?? ""} readOnly dir="ltr" tabIndex={-1} />
      </div>
      <div className="lp-field">
        <label htmlFor="demo-password">{text.password}</label>
        <input id="demo-password" type="password" value="••••••••" readOnly dir="ltr" tabIndex={-1} />
      </div>
      <button className="lp-btn lp-btn-fill" type="submit">{text.button}</button>
    </form>
  );
}
