"use client";

import { useState } from "react";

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
  lang: "en" | "fa";
  company: string;
  text: { demo: string; signInAs: string; email: string; password: string; button: string };
}) {
  const [role, setRole] = useState(people[0]?.role ?? "HR");
  const person = people.find((p) => p.role === role) ?? people[0];
  return (
    <form className="lp-card" method="get" action="/demo/start">
      <input type="hidden" name="lang" value={lang} />
      <div className="lp-card-head">
        <span className="lp-brand lp-brand-sm" dir={lang === "fa" ? "rtl" : "ltr"}>
          <img src="/tacthr-mark.png" alt="" />
          <span className={lang === "fa" ? "lp-name lp-name-fa" : "lp-name"}>{lang === "fa" ? "رصد" : "RASAD"}</span>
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
