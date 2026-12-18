import { db } from "@/lib/db";
import { requirePlatformAdmin } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { LANG_NAMES, LANGS, type T } from "@/lib/i18n";
import type { Frequency } from "@prisma/client";
import { frequencyName, modeName, modeNames, num, type Mode } from "@/lib/format";
import { Flash } from "@/components/Flash";
import { Modal } from "@/components/Modal";
import { EditIcon } from "@/components/EditIcon";
import { TrashIcon } from "@/components/TrashIcon";
import { LangSwitch } from "@/components/LangSwitch";
import { logout } from "../login/actions";
import { saveBackups, sendBackupsNow } from "./actions";
import { backupSettings } from "@/lib/backup";
import { addAdmin, addCompany, deleteCompany, deletePriceBand, demoData, editCompany, openCompany, reloadDemo, removeAdmin, saveCompanyManager, savePriceBand, savePriceDiscount } from "./actions";
import { getPrices, PRICE_FREQS, type Band } from "@/lib/pricing";
import { Logo } from "@/components/Logo";
import { Help } from "@/components/Help";
import { AiPanel } from "@/components/AiPanel";
import { headers } from "next/headers";
import { formatDate } from "@/lib/dates";
import { ModeField } from "@/components/ModeField";
import { PopupForm } from "@/components/PopupForm";
import { GridExport } from "@/components/GridExport";

type Company = { id: string; name: string; slug: string; mode: Mode; frequency: Frequency; allowedStaff: number; languages: string[]; active: boolean; isDemo: boolean };

function CompanyFields({ t, c }: { t: T; c?: Company }) {
  return (
    <>
      <div>
        <span className="label">{t("Company type")}</span>
        <div className="flex flex-wrap gap-4 py-1 text-sm">
          <label className="flex items-center gap-1.5">
            <input type="radio" name="kind" value="customer" defaultChecked={c ? !c.isDemo : undefined} required /> {t("Customer company")}
          </label>
          <label className="flex items-center gap-1.5">
            <input type="radio" name="kind" value="demo" defaultChecked={c ? c.isDemo : undefined} required /> {t("Demo company (made-up data)")}
          </label>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">{t("Company name")}</label>
          <input className="input" name="name" defaultValue={c?.name} required />
        </div>
        <div>
          <label className="label">{t("Short name (in English, no spaces)")}</label>
          <input className="input text-start" dir="ltr" name="slug" defaultValue={c?.slug} pattern="[a-z0-9][a-z0-9\-]{0,39}" required />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">{t("Evaluation mode")}</label>
          {c ? (
            <ModeField value={c.mode} names={modeNames(t)} />
          ) : (
            <select className="input" name="mode" defaultValue="STANDARD">
              <option value="STANDARD">{modeName(t, "STANDARD")}</option>
              <option value="OWN">{modeName(t, "OWN")}</option>
              <option value="AI">{modeName(t, "AI")}</option>
            </select>
          )}
        </div>
        <div>
          <label className="label">{t("Evaluation frequency")}</label>
          <select className="input" name="frequency" defaultValue={c?.frequency ?? "HALF"}>
            {(["YEARLY", "HALF", "QUARTER", "MONTH"] as const).map((f) => (
              <option key={f} value={f}>{frequencyName(t, f)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t("Allowed active staff")}</label>
          <input className="input" name="allowedStaff" inputMode="numeric" defaultValue={c?.allowedStaff ?? 50} required />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">{t("Languages")}</label>
          <div className="flex gap-4 py-2 text-sm">
            {LANGS.map((l) => (
              <label key={l} className="flex items-center gap-1.5">
                <input type="checkbox" name={`lang_${l}`} defaultChecked={!c || c.languages.includes(l)} /> <span lang={l}>{LANG_NAMES[l]}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function DownloadIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" />
    </svg>
  );
}

function staffRange(t: T, b: { minStaff: number; maxStaff: number | null }) {
  return b.maxStaff == null ? t("{n} staff or more", { n: num(t, b.minStaff) }) : t("{from}–{to} staff", { from: num(t, b.minStaff), to: num(t, b.maxStaff) });
}

/** A staff range and its yearly prices in dollars: one row per evaluation frequency. */
function PriceBandForm({ t, b }: { t: T; b?: Band }) {
  return (
    <PopupForm action={savePriceBand} className="space-y-4 text-start">
      {b && <input type="hidden" name="id" value={b.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">{t("Staff from")}</label>
          <input className="input text-center" name="minStaff" inputMode="numeric" dir="ltr" defaultValue={b?.minStaff} required />
        </div>
        <div>
          <label className="label">{t("Staff to")}</label>
          <input className="input text-center" name="maxStaff" inputMode="numeric" dir="ltr" defaultValue={b?.maxStaff ?? ""} placeholder={t("or more")} />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(7rem,auto)_1fr] items-center gap-x-3 gap-y-2">
        <span />
        <span className="label mb-0">{t("Yearly price (dollars)")}</span>
        {PRICE_FREQS.map((f) => {
          const key = { YEARLY: "Yearly", HALF: "Half", QUARTER: "Quarter", MONTH: "Month" }[f];
          return (
            <div key={f} className="contents">
              <span className="text-sm font-medium text-slate-700">{frequencyName(t, f)}</span>
              <input className="input text-end" name={`usd${key}`} inputMode="numeric" dir="ltr" defaultValue={b?.usd[f]} required />
            </div>
          );
        })}
      </div>
      <div className="flex justify-end">
        <button className="btn-primary" type="submit">{t("Save")}</button>
      </div>
    </PopupForm>
  );
}

export default async function PlatformPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const me = await requirePlatformAdmin();
  const t = await getT();
  const [companies, admins, prices, backup] = await Promise.all([
    db.organization.findMany({ orderBy: { name: "asc" }, include: {
        _count: { select: { employees: { where: { active: true } }, users: true } },
        aiScorer: { select: { name: true, lastUsedAt: true } },
        users: { where: { role: "HR" }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, active: true } },
      },
    }),
    db.user.findMany({ where: { isPlatformAdmin: true }, orderBy: { name: "asc" } }),
    getPrices(),
    backupSettings(),
  ]);
  const h = await headers();
  const mcpUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/mcp`;
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <header className="flex flex-wrap items-center gap-3">
        <Logo className="h-8 w-auto" textClassName="text-xl" />
        <h1 className="text-xl font-semibold">{t("Platform")}</h1>
        <span className="ms-auto text-sm text-slate-500">{me.name}</span>
        <LangSwitch />
        <form action={logout}>
          <button className="btn-secondary" type="submit">{t("Sign out")}</button>
        </form>
      </header>
      <Flash {...await searchParams} />

      <section className="card space-y-3">
        <div className="flex items-center gap-3">
          <h2 className="me-auto text-lg font-semibold">{t("Companies")}</h2>
          <Modal buttonLabel={`+ ${t("New company")}`} title={t("New company")} titleExtra={<Help t={t} k="newCompany" />}>
            <PopupForm action={addCompany} className="space-y-3">
              <CompanyFields t={t} />
              <div className="flex items-center pt-2 text-sm font-medium text-slate-700">{t("First user (HR)")}<Help t={t} k="firstUser" /></div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">{t("Name")}</label>
                  <input className="input" name="adminName" required />
                </div>
                <div>
                  <label className="label">{t("Email")}</label>
                  <input className="input" name="adminEmail" type="email" dir="ltr" required />
                </div>
                <div>
                  <label className="label">{t("Password")}</label>
                  <input className="input" name="adminPassword" type="password" minLength={8} dir="ltr" required />
                </div>
              </div>
              <button className="btn-primary" type="submit">{t("Create")}</button>
            </PopupForm>
          </Modal>
        </div>
        <GridExport title={t("Companies")}>
        <table className="table table-stack">
          <thead>
            <tr>
              <th>{t("Company")}</th>
              <th>{t("Short name")}</th>
              <th>{t("Mode")}</th>
              <th>{t("Evaluation frequency")}</th>
              <th>{t("Staff")}</th>
              <th>{t("Users")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.id} className={c.active ? "" : "text-slate-400"}>
                <td data-label={t("Company")}>
                  {c.name}
                  {c.isDemo && <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{t("Demo")}</span>}
                  {!c.active && <span className="ms-1 text-xs">({t("suspended")})</span>}
                </td>
                <td data-label={t("Short name")} dir="ltr" className="text-start">{c.slug}</td>
                <td data-label={t("Mode")}>{modeName(t, c.mode)}</td>
                <td data-label={t("Evaluation frequency")}>{frequencyName(t, c.frequency)}</td>
                <td data-label={t("Staff")}>{t("Active: {n} of {max}", { n: num(t, c._count.employees), max: num(t, c.allowedStaff) })}</td>
                <td data-label={t("Users")}>{c._count.users}</td>
                <td className="whitespace-nowrap text-end">
                  <div className="inline-flex items-center gap-1">
                    <form action={openCompany}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="btn-secondary px-2 py-1 text-xs" type="submit">
                        {t("Go to company")} <span aria-hidden className="inline-block rtl:rotate-180">→</span>
                      </button>
                    </form>
                    {!c.isDemo ? null : c._count.employees === 0 ? (
                      <form action={demoData}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="btn-secondary px-2 py-1 text-xs" type="submit">{t("Load demo data")}</button>
                      </form>
                    ) : (
                      <Modal buttonLabel={t("Reload demo data")} buttonClassName="btn-secondary px-2 py-1 text-xs" title={t("Reload demo data")}>
                        <PopupForm action={reloadDemo} className="space-y-3 text-start">
                          <input type="hidden" name="id" value={c.id} />
                          <p className="text-sm text-slate-600">
                            {t("Replaces this company's staff, departments, staff sign-ins, factors and evaluations with made-up demo data. Type its name to confirm.")}
                          </p>
                          <input className="input" name="confirm" placeholder={c.name} required />
                          <button className="btn-danger" type="submit">{t("Reload demo data")}</button>
                        </PopupForm>
                      </Modal>
                    )}
                    {backup.password && (
                      <a className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50" href={`${BASE}/platform/backup?org=${c.id}`} download aria-label={t("Download backup")} title={t("Download backup")}>
                        <DownloadIcon />
                      </a>
                    )}
                    <Modal
                      buttonLabel={<EditIcon />}
                      buttonAriaLabel={t("Edit")}
                      buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      title={t("Edit company")}
                      wide
                    >
                      <PopupForm action={editCompany} className="space-y-3 text-start">
                        <input type="hidden" name="id" value={c.id} />
                        <CompanyFields t={t} c={c} />
                        <div className="grid items-end gap-3 sm:grid-cols-2">
                          <div>
                            <label className="label">{t("Backup email")}</label>
                            <input className="input text-start" name="backupEmail" type="email" dir="ltr" defaultValue={c.backupEmail ?? ""} />
                          </div>
                          <label className="flex items-center gap-2 py-2 text-sm">
                            <input type="checkbox" name="active" defaultChecked={c.active} /> {t("Active (users can sign in)")}
                          </label>
                        </div>
                        <div className="flex justify-end">
                          <button className="btn-primary" type="submit">{t("Save")}</button>
                        </div>
                      </PopupForm>
                      <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-start">
                        <h3 className="flex items-center font-semibold">{t("AI scorer")}<Help t={t} k="aiScorer" /></h3>
                        <AiPanel
                          orgId={c.id}
                          url={mcpUrl}
                          ai={c.aiScorer && { name: c.aiScorer.name, lastUsed: c.aiScorer.lastUsedAt && formatDate(c.aiScorer.lastUsedAt, t.locale) }}
                        />
                      </div>
                      <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-start">
                        <h3 className="flex items-center font-semibold">
                          {t("Company managers (HR)")}
                          <Help t={t} k="companyManagers" />
                        </h3>
                        {c.users.map((u, i) => (
                          <PopupForm key={u.id} action={saveCompanyManager} className="grid items-end gap-2 sm:grid-cols-[1fr_1.3fr_1fr_auto]">
                            <input type="hidden" name="id" value={u.id} />
                            <div>
                              <label className="label">
                                {t("Name")}
                                {i === 0 && <span className="ms-1.5 rounded bg-brand-50 px-1.5 text-[11px] text-brand-700">{t("First user")}</span>}
                                {!u.active && <span className="ms-1.5 rounded bg-slate-100 px-1.5 text-[11px] text-slate-600">{t("Inactive")}</span>}
                              </label>
                              <input className="input" name="name" defaultValue={u.name} required />
                            </div>
                            <div>
                              <label className="label">{t("Email")}</label>
                              <input className="input text-start" name="email" type="email" defaultValue={u.email} dir="ltr" required />
                            </div>
                            <div>
                              <label className="label">{t("New password")}</label>
                              <input className="input" name="password" type="password" minLength={8} dir="ltr" autoComplete="new-password" placeholder={t("Keep the current one")} />
                            </div>
                            <button className="btn-secondary" type="submit">{t("Save")}</button>
                          </PopupForm>
                        ))}
                        {c.users.length === 0 && <p className="text-sm text-slate-500">{t("This company has no HR user.")}</p>}
                      </div>
                    </Modal>
                    <Modal
                      buttonLabel={<TrashIcon />}
                      buttonAriaLabel={t("Delete")}
                      buttonClassName="rounded p-1.5 text-red-600 hover:bg-red-50"
                      title={t("Delete {name}", { name: c.name })}
                    >
                      <PopupForm action={deleteCompany} className="space-y-3 text-start">
                        <input type="hidden" name="id" value={c.id} />
                        <p className="text-sm text-slate-600">
                          {t("This deletes the company and all its staff and scores for good. Type its name to confirm.")}
                        </p>
                        <input className="input" name="confirm" placeholder={c.name} required />
                        <button className="btn-danger" type="submit">{t("Delete")}</button>
                      </PopupForm>
                    </Modal>
                  </div>
                </td>
              </tr>
            ))}
            {companies.length === 0 && (
              <tr>
                <td colSpan={7} className="text-slate-500">{t("No companies yet.")}</td>
              </tr>
            )}
          </tbody>
        </table>
        </GridExport>
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <h2 className="me-auto flex items-center text-lg font-semibold">{t("Pricing")}<Help t={t} k="prices" /></h2>
          <form action={savePriceDiscount} className="flex items-end gap-2">
            <div>
              <label className="label" htmlFor="discount">{t("First-year discount (%)")}</label>
              <input id="discount" className="input w-24 text-center" name="discount" inputMode="numeric" dir="ltr" defaultValue={prices.discount} required />
            </div>
            <button className="btn-secondary" type="submit">{t("Save")}</button>
          </form>
          <Modal buttonLabel={`+ ${t("New range")}`} title={t("New range")} wide>
            <PriceBandForm t={t} />
          </Modal>
        </div>
        <GridExport title={t("Pricing")}>
        <table className="table table-stack">
          <thead>
            <tr>
              <th>{t("Staff")}</th>
              {PRICE_FREQS.map((f) => <th key={f} className="text-end">{frequencyName(t, f)}</th>)}
              <th />
            </tr>
          </thead>
          <tbody>
            {prices.bands.map((b) => (
              <tr key={b.id}>
                <td data-label={t("Staff")} className="whitespace-nowrap font-medium">{staffRange(t, b)}</td>
                {PRICE_FREQS.map((f) => (
                  <td key={f} data-label={frequencyName(t, f)} className="whitespace-nowrap text-end">
                    <div dir="ltr">${num(t, b.usd[f])}</div>
                  </td>
                ))}
                <td className="whitespace-nowrap text-end">
                  <div className="inline-flex items-center gap-1">
                    <Modal
                      buttonLabel={<EditIcon />}
                      buttonAriaLabel={t("Edit")}
                      buttonClassName="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      title={t("Edit range")}
                      wide
                    >
                      <PriceBandForm t={t} b={b} />
                    </Modal>
                    <Modal
                      buttonLabel={<TrashIcon />}
                      buttonAriaLabel={t("Delete")}
                      buttonClassName="rounded p-1.5 text-red-600 hover:bg-red-50"
                      title={t("Delete the range {range}", { range: staffRange(t, b) })}
                      small
                    >
                      <PopupForm action={deletePriceBand} className="space-y-3 text-start">
                        <input type="hidden" name="id" value={b.id} />
                        <p className="text-sm text-slate-600">{t("The range and its prices are removed from the pricing page.")}</p>
                        <button className="btn-danger" type="submit">{t("Delete")}</button>
                      </PopupForm>
                    </Modal>
                  </div>
                </td>
              </tr>
            ))}
            {prices.bands.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-slate-500">{t("No prices yet.")}</td>
              </tr>
            )}
          </tbody>
        </table>
        </GridExport>
      </section>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="me-auto flex items-center text-lg font-semibold">{t("Backups")}<Help t={t} k="backups" /></h2>
          {backup.password && (
            <a className="btn bg-emerald-600 text-white hover:bg-emerald-700" href={`${BASE}/platform/backup`} download>
              <span className="me-2"><DownloadIcon /></span>
              {t("Download platform backup")}
            </a>
          )}
          {backup.smtpHost && backup.password && (
            <form action={sendBackupsNow}>
              <button className="btn-secondary" type="submit">{t("Send now")}</button>
            </form>
          )}
          {backup.password && (
            <Modal buttonLabel={t("Restore a company")} buttonClassName="btn-secondary" title={t("Restore a company")}>
              <PopupForm upload="/platform/backup/restore" className="space-y-3 text-start">
                <p className="text-sm text-slate-600">
                  {t("The company is replaced by its copy in the backup: everything changed since then is lost. Type its short name to confirm.")}
                </p>
                <div>
                  <label className="label">{t("Backup file")}</label>
                  <input className="input" type="file" name="file" accept=".zip" required />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">{t("Backup password")}</label>
                    <input className="input" name="password" type="password" dir="ltr" autoComplete="off" required />
                  </div>
                  <div>
                    <label className="label">{t("Short name")}</label>
                    <input className="input text-start" name="slug" dir="ltr" required />
                  </div>
                </div>
                <button className="btn-danger" type="submit">{t("Restore")}</button>
              </PopupForm>
            </Modal>
          )}
        </div>
        <form action={saveBackups} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label">{t("Backup email")}</label>
              <input className="input text-start" name="email" type="email" dir="ltr" defaultValue={backup.email ?? ""} />
            </div>
            <div>
              <label className="label">{t("Schedule")}</label>
              <select className="input" name="frequency" defaultValue={backup.frequency}>
                <option value="DAILY">{t("Daily")}</option>
                <option value="WEEKLY">{t("Weekly")}</option>
                <option value="MONTHLY">{t("Monthly")}</option>
              </select>
            </div>
            <div>
              <label className="label">{t("Backup password")}</label>
              <input className="input" name="password" type="password" minLength={8} dir="ltr" autoComplete="new-password" placeholder={backup.password ? t("Keep the current one") : ""} required={!backup.password} />
            </div>
          </div>
          <div className="text-sm font-medium text-slate-700">{t("Mail server")}</div>
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <div>
              <label className="label">{t("Server")}</label>
              <input className="input text-start" name="smtpHost" dir="ltr" defaultValue={backup.smtpHost ?? ""} placeholder="smtp.example.com" />
            </div>
            <div>
              <label className="label">{t("Port")}</label>
              <input className="input text-center" name="smtpPort" inputMode="numeric" dir="ltr" defaultValue={backup.smtpPort ?? ""} placeholder="587" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label">{t("User name")}</label>
              <input className="input text-start" name="smtpUser" dir="ltr" autoComplete="off" defaultValue={backup.smtpUser ?? ""} />
            </div>
            <div>
              <label className="label">{t("Password")}</label>
              <input className="input" name="smtpPassword" type="password" dir="ltr" autoComplete="new-password" placeholder={backup.smtpPassword ? t("Keep the current one") : ""} />
            </div>
            <div>
              <label className="label">{t("Sender's email")}</label>
              <input className="input text-start" name="smtpFrom" type="email" dir="ltr" defaultValue={backup.smtpFrom ?? ""} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="me-auto text-sm text-slate-500">
              {backup.lastSentAt ? t("Last sent: {date}", { date: formatDate(backup.lastSentAt, t.locale) }) : t("Not sent yet.")}
              {backup.lastError && <span className="ms-2 text-red-600" dir="ltr">{backup.lastError}</span>}
            </p>
            <button className="btn-primary" type="submit">{t("Save")}</button>
          </div>
        </form>
      </section>

      <section className="card space-y-3">
        <div className="flex items-center gap-3">
          <h2 className="me-auto text-lg font-semibold">{t("Platform admins")}</h2>
          <Modal buttonLabel={`+ ${t("Add")}`} buttonClassName="btn-secondary" title={t("New platform admin")}>
            <PopupForm action={addAdmin} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">{t("Name")}</label>
                  <input className="input" name="name" required />
                </div>
                <div>
                  <label className="label">{t("Email")}</label>
                  <input className="input" name="email" type="email" dir="ltr" required />
                </div>
                <div>
                  <label className="label">{t("Password")}</label>
                  <input className="input" name="password" type="password" minLength={8} dir="ltr" required />
                </div>
              </div>
              <button className="btn-primary" type="submit">{t("Add")}</button>
            </PopupForm>
          </Modal>
        </div>
        <ul className="divide-y divide-slate-100 text-sm">
          {admins.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2">
              <span>{a.name}</span>
              <span className="text-slate-500" dir="ltr">{a.email}</span>
              {a.id !== me.id && (
                <form action={removeAdmin} className="ms-auto">
                  <input type="hidden" name="id" value={a.id} />
                  <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="submit" aria-label={t("Delete")} title={t("Delete")}>
                    <TrashIcon />
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
