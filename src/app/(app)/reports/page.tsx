import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { canManage, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";
import { formatDate, today } from "@/lib/dates";
import { factorText } from "@/lib/defaults";
import { num, pct, periodLabel, periodShort, pointsOf } from "@/lib/format";
import { finalizeDue, teamOf } from "@/lib/evaluations";
import { BANDS, loadResults, mean, rankOf, type ReportPeriod, type ResultRow } from "@/lib/reports";
import type { HelpKey } from "@/lib/help";
import { LineChart, BarList } from "@/components/Charts";
import { ColumnChart, DEPT, FactorBars, FactorTable, FactorViews, GroupedBars, Legend, ORG, PERSON, POOR, PdfButton, RadarChart } from "@/components/ReportCharts";
import { AutoSelect } from "@/components/AutoSelect";
import { Help } from "@/components/Help";
import { ScorePct } from "@/components/Score";
import { Modal } from "@/components/Modal";
import { reportSigner } from "@/lib/signer";
import { makerPhone } from "@/lib/brand";
import { GridExport } from "@/components/GridExport";

type View = "org" | "dept" | "person";

function Card({ t, title, help, children, className = "" }: { t: T; title: string; help: HelpKey; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card space-y-3 break-inside-avoid ${className}`}>
      <h2 className="flex items-center font-semibold">
        {title}
        <Help t={t} k={help} />
      </h2>
      {children}
    </section>
  );
}

/**
 * The end of a person's report: their strongest factor (highest score; on a tie, furthest above the
 * organization) and their development priority (lowest score; on a tie, furthest below it), each against
 * the organization and the department.
 */
function Highlights({ t, factors, values }: { t: T; factors: string[]; values: (number | null)[][] }) {
  const [person, dept, org] = values;
  const items = factors
    .map((name, i) => ({ name, p: person[i], d: dept[i], o: org[i] }))
    .filter((x): x is { name: string; p: number; d: number | null; o: number | null } => x.p != null);
  if (items.length < 2) return null;
  const gap = (x: (typeof items)[number]) => x.p - (x.o ?? x.p);
  const best = [...items].sort((a, b) => b.p - a.p || gap(b) - gap(a))[0];
  const worst = [...items].sort((a, b) => a.p - b.p || gap(a) - gap(b))[0];
  if (best === worst) return null;
  const vs = (x: (typeof items)[number]) => {
    const parts: string[] = [];
    if (x.o != null) {
      const d = x.p - x.o;
      parts.push(
        Math.abs(d) < 0.05
          ? t("equal to the organization average ({avg})", { avg: pct(t, x.o, 1) })
          : t(d > 0 ? "{d} above the organization average ({avg})" : "{d} below the organization average ({avg})", { d: pct(t, Math.abs(d), 1), avg: pct(t, x.o, 1) }),
      );
    }
    if (x.d != null && Math.abs(x.p - x.d) >= 0.05)
      parts.push(t(x.p > x.d ? "and {d} above the department" : "and {d} below the department", { d: pct(t, Math.abs(x.p - x.d), 1) }));
    return parts.join(" ");
  };
  const card = (tone: "good" | "work", label: string, x: (typeof items)[number], note: string, icon: React.ReactNode) => (
    <section className="card flex items-center gap-4 break-inside-avoid rounded-3xl">
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className={`flex items-center gap-1.5 text-sm font-semibold ${tone === "good" ? "text-emerald-700" : "text-amber-700"}`}>
          <span className={`h-2 w-2 rounded-full ${tone === "good" ? "bg-emerald-500" : "bg-amber-500"}`} aria-hidden />
          {label}
        </p>
        <h3 className="text-xl font-bold text-ink">
          {x.name} ({pct(t, x.p, 1)})
        </h3>
        <p className="text-sm leading-6 text-slate-500">{note}</p>
      </div>
      <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${tone === "good" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`} aria-hidden>
        {icon}
      </span>
    </section>
  );
  const below = worst.o != null && worst.p < worst.o;
  return (
    <div className="grid gap-5 lg:col-span-2 lg:grid-cols-2">
      {card(
        "good",
        t("Top strength"),
        best,
        vs(best),
        <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 4l1.8 4.7L18.5 10.5 13.8 12.3 12 17l-1.8-4.7L5.5 10.5l4.7-1.8z" />
          <path d="M18.5 3.5v3M17 5h3M5.5 16.5v3M4 18h3" />
        </svg>,
      )}
      {card(
        "work",
        t("Development priority"),
        worst,
        below ? `${vs(worst)} ${t("— needs a development plan")}` : vs(worst),
        <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
          <path d="M13 3L5 13.5h6L10 21l8-10.5h-6z" />
        </svg>,
      )}
    </div>
  );
}

function Kpi({ label, value, note, more }: { label: string; value: React.ReactNode; note?: React.ReactNode; more?: React.ReactNode }) {
  return (
    <div className="card break-inside-avoid">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
      {more && <div className="mt-1 print:hidden">{more}</div>}
    </div>
  );
}

/** For each factor of the period, the average share of its weight over these results. */
function factorMeans(period: ReportPeriod, rows: ResultRow[], kind?: "EFFICIENCY" | "EFFECTIVENESS") {
  return period.factors.filter((f) => !kind || f.kind === kind).map((f) => mean(rows.map((r) => r.shares.get(f.key))));
}

/**
 * Reports at three levels (documentation, Reports chapter): the organization, a department and a person,
 * each with headline figures and charts, for the chosen period; the person always against their department
 * and the organization. Colours: blue the person, orange the department, purple the organization.
 */
export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; period?: string; dept?: string; person?: string; pdf?: string }>;
}) {
  const user = await requireUser();
  const t = await getT();
  const sp = await searchParams;
  const manage = canManage(user);
  await finalizeDue(user.org.id);

  // What each role may see: HR and the CEO everything; managers their team; everyone their own results.
  const team = manage ? null : await teamOf(user.org.id, user.employeeId);
  const mayPerson = (id: string) => manage || id === user.employeeId || !!team?.has(id);
  const views: View[] = manage ? ["org", "dept", "person"] : team && team.size ? ["dept", "person"] : ["person"];
  const view: View = views.includes(sp.view as View) ? (sp.view as View) : views[0];

  const [periods, departments, staff] = await Promise.all([
    loadResults(user.org.id),
    db.department.findMany({ where: { organizationId: user.org.id }, orderBy: { name: "asc" } }),
    db.employee.findMany({ where: { organizationId: user.org.id }, select: { id: true, firstName: true, lastName: true, departmentId: true } }),
  ]);
  const header = (
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <h1 className="me-auto flex items-center text-2xl font-semibold">
        {t("Reports")}
        <Help t={t} k="reports" />
      </h1>
      {views.length > 1 && (
        <div className="inline-flex overflow-hidden rounded-lg border border-slate-300 bg-white text-sm print:hidden">
          {views.map((v) => (
            <Link
              key={v}
              href={`/reports?view=${v}${sp.period ? `&period=${sp.period}` : ""}`}
              className={`px-4 py-2 ${v === view ? "bg-brand-500 font-medium text-white" : "hover:bg-slate-100"}`}
            >
              {{ org: t("Organization"), dept: t("Department"), person: t("Person") }[v]}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
  if (!periods.length)
    return (
      <div className="space-y-4">
        {header}
        <p className="text-slate-500">{t("Reports show once an evaluation is closed.")}</p>
      </div>
    );

  // By default the latest closed period, where every result is in; else the latest with results.
  const period = periods.find((p) => p.id === sp.period) ?? [...periods].reverse().find((p) => p.closed) ?? periods[periods.length - 1];
  const upTo = periods.filter((p) => p.end <= period.end);
  const allRows = period.rows;
  const deptName = (id: string | null) => departments.find((d) => d.id === id)?.name ?? t("No department");
  const fname = (f: ReportPeriod["factors"][number]) => factorText(t.lang, f).name;
  const effFactors = period.factors.filter((f) => f.kind === "EFFICIENCY");
  const effvFactors = period.factors.filter((f) => f.kind === "EFFECTIVENESS");
  const periodAll = period;
  /** The period with only the effectiveness factors some of these people were scored on (some are for some departments or job titles). */
  const narrowed = (rows: ResultRow[]) => {
    const factors = periodAll.factors.filter((f) => f.kind === "EFFICIENCY" || !rows.length || rows.some((r) => r.shares.has(f.key)));
    return { period: { ...periodAll, factors }, effvFactors: factors.filter((f) => f.kind === "EFFECTIVENESS") };
  };
  const orgAvg = mean(allRows.map((r) => r.total));
  const bandBars = (rows: ResultRow[], color: string) =>
    BANDS.map(([lo, hi], i) => ({
      // Isolated so Arabic keeps the range in reading order.
      label: `\u2066${i === 0 ? "<50" : `${num(t, lo)}–${num(t, Math.floor(hi))}`}\u2069`,
      value: rows.filter((r) => r.total >= lo && r.total < hi).length,
      color: i === 0 ? POOR : color,
    }));

  // Filters, the PDF button and the heading that only printing shows.
  const deptChoices = departments.filter((d) => manage || staff.some((e) => e.departmentId === d.id && (team?.has(e.id) || e.id === user.employeeId)));
  const dept = view === "dept" ? (deptChoices.find((d) => d.id === sp.dept) ?? deptChoices[0]) : undefined;
  const people = staff
    .filter((e) => mayPerson(e.id) && periods.some((p) => p.rows.some((r) => r.employeeId === e.id)))
    .sort((a, b) => `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`, t.locale));
  const personId = view === "person" ? (people.find((e) => e.id === sp.person)?.id ?? (user.employeeId && people.some((e) => e.id === user.employeeId) ? user.employeeId : people[0]?.id)) : undefined;
  if (view === "person" && sp.person && !mayPerson(sp.person)) redirect("/reports");
  const title = { org: t("Organization report"), dept: t("Department report"), person: t("Person report") }[view];
  const subject = view === "dept" ? dept?.name : view === "person" ? staff.find((e) => e.id === personId) : null;
  const subjectName = typeof subject === "string" ? subject : subject ? `${subject.firstName} ${subject.lastName}` : "";

  const fileDate = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" })
    .format(today())
    .replace(/[^0-9]+/g, "-");
  const filters = (
    <div className="flex flex-wrap items-end gap-3 print:hidden">
      <form className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="view" value={view} />
        <AutoSelect
          name="period"
          label={t("Evaluation period")}
          value={period.id}
          options={[...periods].reverse().map((p) => ({ value: p.id, label: periodLabel(t, p) }))}
        />
        {view === "dept" && dept && (
          <AutoSelect name="dept" label={t("Department")} value={dept.id} options={deptChoices.map((d) => ({ value: d.id, label: d.name }))} />
        )}
        {view === "person" && personId && (
          <AutoSelect
            name="person"
            label={t("Person")}
            value={personId}
            options={people.map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}` }))}
          />
        )}
      </form>
      <span className="ms-auto" />
      <PdfButton
        label={t("Download PDF")}
        busy={t("Preparing the PDF…")}
        fileName={[user.org.name, title, subjectName, periodLabel(t, period), fileDate].filter(Boolean).join(" - ")}
      />
    </div>
  );
  // The formal document that printing shows: the company, the report, the person and their scorers, then
  // the sign-off and who made the software.
  const company = await db.organization.findUnique({ where: { id: user.org.id }, select: { logo: true, reportHrId: true, isDemo: true } });
  // Demo companies show the RASAD logo until one is uploaded.
  const companyLogo = company?.logo ?? (company?.isDemo ? "/tacthr-mark.png" : null);
  const [signer, person, evaluation] = await Promise.all([
    reportSigner(user.org.id, company?.reportHrId ?? null),
    view === "person" && personId
      ? db.employee.findUnique({
          where: { id: personId },
          select: { code: true, firstName: true, lastName: true, jobTitle: true, department: { select: { name: true } }, manager: { select: { firstName: true, lastName: true } } },
        })
      : null,
    view === "person" && personId
      ? db.evaluation.findFirst({
          where: { periodId: period.id, employeeId: personId },
          select: { sheets: { orderBy: { slot: "asc" }, select: { slot: true, completedAt: true, scorer: { select: { firstName: true, lastName: true } } } } },
        })
      : null,
  ]);
  const reportDate = formatDate(today(), t.locale);
  const slotName = (slot: number) => (slot === 1 ? t("Supervisor") : slot === 2 ? t("Second scorer") : slot === 3 ? t("Third scorer") : t("AI scorer"));
  const aiName = evaluation?.sheets.some((s) => !s.scorer) ? (await db.aiScorer.findUnique({ where: { organizationId: user.org.id }, select: { name: true } }))?.name : null;
  const cell = "border border-slate-300 px-2 py-1.5 text-start";
  const printHead = (
    <div className="hidden space-y-4 print:block">
      <div className="flex items-center gap-4 border-b-2 border-slate-800 pb-3">
        {companyLogo && <img src={companyLogo} alt="" className="h-14 max-w-[8rem] object-contain" />}
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{user.org.name}</p>
          <p className="text-base font-semibold text-slate-700">{title}{subjectName && ` · ${subjectName}`}</p>
        </div>
        <div className="shrink-0 text-end text-sm leading-6 text-slate-700">
          <p>{t("Evaluation period: {period}", { period: periodLabel(t, period) })}</p>
          <p>{t("Report date: {date}", { date: reportDate })}</p>
        </div>
      </div>
      {person && (
        <div className="grid grid-cols-2 gap-4 break-inside-avoid">
          <table className="w-full border-collapse text-sm">
            <tbody>
              <tr><th className={`${cell} w-1/3 bg-slate-50 font-medium`}>{t("Name")}</th><td className={cell}>{person.firstName} {person.lastName}</td></tr>
              <tr><th className={`${cell} bg-slate-50 font-medium`}>{t("Personnel no.")}</th><td className={cell} dir="ltr">{person.code}</td></tr>
              <tr><th className={`${cell} bg-slate-50 font-medium`}>{t("Job title")}</th><td className={cell}>{person.jobTitle ?? "—"}</td></tr>
              <tr><th className={`${cell} bg-slate-50 font-medium`}>{t("Department")}</th><td className={cell}>{person.department?.name ?? "—"}</td></tr>
              <tr><th className={`${cell} bg-slate-50 font-medium`}>{t("Supervisor")}</th><td className={cell}>{person.manager ? `${person.manager.firstName} ${person.manager.lastName}` : "—"}</td></tr>
            </tbody>
          </table>
          <table className="w-full self-start border-collapse text-sm">
            <thead>
              <tr>
                <th className={`${cell} bg-slate-50 font-medium`}>{t("Scored by")}</th>
                <th className={`${cell} bg-slate-50 font-medium`}>{t("As")}</th>
                <th className={`${cell} bg-slate-50 font-medium`}>{t("Completed")}</th>
              </tr>
            </thead>
            <tbody>
              {(evaluation?.sheets ?? []).map((s) => (
                <tr key={s.slot}>
                  <td className={cell}>{s.scorer ? `${s.scorer.firstName} ${s.scorer.lastName}` : (aiName ?? t("AI scorer"))}</td>
                  <td className={cell}>{slotName(s.slot)}</td>
                  <td className={cell}>{s.completedAt ? formatDate(s.completedAt, t.locale) : t("Not yet")}</td>
                </tr>
              ))}
              {!evaluation?.sheets.length && (
                <tr><td colSpan={3} className={`${cell} text-slate-500`}>—</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
  const signBox = (role: string, name: string | null) => (
    <div className="space-y-3 rounded border border-slate-300 p-3 text-sm">
      <p className="font-semibold">{role}</p>
      <p>{t("Name")}: {name ?? "—"}</p>
      <p className="flex gap-2">{t("Signature")}: <span className="mt-4 flex-1 border-b border-dotted border-slate-400" /></p>
      <p className="flex gap-2">{t("Date")}: <span className="mt-4 flex-1 border-b border-dotted border-slate-400" /></p>
    </div>
  );
  const printFoot = (
    <div className="hidden space-y-5 break-inside-avoid pt-4 print:block">
      <p className="text-sm text-slate-700">{t("Prepared by {name} on {date}.", { name: user.name, date: reportDate })}</p>
      <div className={`grid gap-4 ${person ? "grid-cols-2" : "grid-cols-1 max-w-sm"}`}>
        {signBox(t("HR manager"), signer?.name ?? null)}
        {person && signBox(t("Supervisor"), person.manager ? `${person.manager.firstName} ${person.manager.lastName}` : null)}
      </div>
      {/* The PDF download draws this at the foot of every page instead. */}
      {sp.pdf !== "1" && (
        <div className="flex items-center justify-center gap-3 border-t border-slate-300 pt-3 text-xs text-slate-500">
          <a href="https://dmbtgroup.com" target="_blank" rel="noopener"><img src="/dmbt-logo.webp" width={240} height={83} alt="DMBT" className="h-9 w-auto" /></a>
          <span className="flex flex-col gap-0.5">
            <span>{t("Created by DMBT")}</span>
            <span>
              {t("Phone")}: <span dir="ltr">{makerPhone()}</span>
            </span>
          </span>
        </div>
      )}
    </div>
  );

  let body: React.ReactNode = null;

  if (view === "org") {
    const prevOf = (employeeId: string) => {
      const before = upTo.slice(0, -1).reverse().find((p) => p.rows.some((r) => r.employeeId === employeeId));
      return before?.rows.find((r) => r.employeeId === employeeId)?.total ?? null;
    };
    const poor = allRows.filter((r) => r.total < 50).sort((a, b) => a.total - b.total);
    const lowBefore = new Set(poor.filter((r) => (prevOf(r.employeeId) ?? 100) < 50).map((r) => r.employeeId));
    const twoLow = lowBefore.size;
    const peopleN = (n: number) => t.n(n, "{n} person", "{n} people", { n: num(t, n) });
    const deptBars = departments
      .map((d) => ({ d, avg: mean(allRows.filter((r) => r.departmentId === d.id).map((r) => r.total)), n: allRows.filter((r) => r.departmentId === d.id).length }))
      .filter((x) => x.avg != null);
    const fm = factorMeans(period, allRows);
    body = (
      <>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Kpi label={t("Average total")} value={<ScorePct t={t} value={orgAvg} />} />
          <Kpi label={t("Efficiency")} value={pct(t, mean(allRows.map((r) => r.efficiency)), 1)} />
          <Kpi label={t("Effectiveness")} value={pct(t, mean(allRows.map((r) => r.effectiveness)), 1)} />
          <Kpi label={t("People evaluated")} value={peopleN(allRows.length)} />
          <Kpi
            label={t("Under 50 %")}
            value={peopleN(poor.length)}
            note={t("2 periods in a row: {n}", { n: peopleN(twoLow) })}
            more={
              poor.length > 0 && (
                <Modal buttonLabel={t("See the list")} buttonClassName="text-sm font-medium text-brand-700 hover:underline" title={t("Under 50 %")} wide>
                  <GridExport title={t("Under 50 %")}>
                  <table className="table table-stack">
                    <thead>
                      <tr>
                        <th className="ps-4">{t("Name")}</th>
                        <th>{t("Department")}</th>
                        <th>{t("Total score")}</th>
                        <th>{t("Previous period")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {poor.map((r) => {
                        const before = prevOf(r.employeeId);
                        return (
                          <tr key={r.employeeId}>
                            <td data-label={t("Name")} className="ps-4 font-medium">
                              <Link className="text-brand-700 hover:underline" href={`/reports?view=person&person=${r.employeeId}&period=${period.id}`}>
                                {r.name}
                              </Link>
                            </td>
                            <td data-label={t("Department")}>{deptName(r.departmentId)}</td>
                            <td data-label={t("Total score")}><ScorePct t={t} value={r.total} /></td>
                            <td data-label={t("Previous period")}><ScorePct t={t} value={before} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  </GridExport>
                </Modal>
              )
            }
          />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card t={t} title={t("Organization average over the periods")} help="orgTrend">
            <LineChart
              labels={upTo.map((p) => periodShort(t, p))}
              series={[{ name: t("Organization"), color: ORG, values: upTo.map((p) => mean(p.rows.map((r) => r.total))) }]}
              locale={t.locale}
              floorLabel={t("50 % floor")}
            />
          </Card>
          <Card t={t} title={t("Departments compared")} help="deptCompare">
            <ColumnChart
              locale={t.locale}
              reference={orgAvg}
              bars={deptBars.map((x) => ({ label: x.d.name, value: x.avg!, color: DEPT, detail: t("{n} people", { n: num(t, x.n) }) }))}
            />
            <Legend items={[{ label: t("Department average"), color: DEPT }, { label: t("Organization average (dashed)"), color: ORG, dashed: true }]} />
          </Card>
          <Card t={t} title={t("People by total score")} help="distribution">
            <ColumnChart locale={t.locale} counts max={Math.max(4, ...bandBars(allRows, ORG).map((b) => b.value))} bars={bandBars(allRows, ORG)} />
            <p className="text-xs text-slate-500">{t("Number of people out of the {n} evaluated", { n: num(t, allRows.length) })}</p>
          </Card>
          <Card t={t} title={t("Average per factor (% of the weight earned)")} help="factorAvg">
            <BarList
              color={ORG}
              rows={period.factors.map((f, i) => ({ label: fname(f), value: fm[i] ?? 0, text: pct(t, fm[i], 0) }))}
            />
          </Card>
        </div>
      </>
    );
  }

  if (view === "dept" && dept) {
    const rows = allRows.filter((r) => r.departmentId === dept.id).sort((a, b) => b.total - a.total);
    const avg = mean(rows.map((r) => r.total));
    const ranking = departments
      .map((d) => mean(allRows.filter((r) => r.departmentId === d.id).map((r) => r.total)))
      .filter((x): x is number => x != null);
    const rank = avg == null ? null : ranking.filter((x) => x > avg).length + 1;
    const { period, effvFactors } = narrowed(rows);
    const deptF = (kind?: "EFFICIENCY" | "EFFECTIVENESS") => factorMeans(period, rows, kind);
    const orgF = (kind?: "EFFICIENCY" | "EFFECTIVENESS") => factorMeans(period, allRows, kind);
    body = (
      <>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Kpi label={t("Department average")} value={<ScorePct t={t} value={avg} />} note={t("Organization: {v}", { v: pct(t, orgAvg, 1) })} />
          <Kpi label={t("Efficiency")} value={pct(t, mean(rows.map((r) => r.efficiency)), 1)} />
          <Kpi label={t("Effectiveness")} value={pct(t, mean(rows.map((r) => r.effectiveness)), 1)} />
          <Kpi label={t("People evaluated")} value={num(t, rows.length)} />
          <Kpi label={t("Rank among departments")} value={rank ? t("{rank} of {n}", { rank: num(t, rank), n: num(t, ranking.length) }) : "—"} />
        </div>
        {rows.length === 0 ? (
          <p className="text-slate-500">{t("No results for this department in this period.")}</p>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            <Card t={t} title={t("Department and organization over the periods")} help="deptTrend">
              <LineChart
                labels={upTo.map((p) => periodShort(t, p))}
                series={[
                  { name: dept.name, color: DEPT, values: upTo.map((p) => mean(p.rows.filter((r) => r.departmentId === dept.id).map((r) => r.total))) },
                  { name: t("Organization"), color: ORG, values: upTo.map((p) => mean(p.rows.map((r) => r.total))) },
                ]}
                locale={t.locale}
                floorLabel={t("50 % floor")}
              />
            </Card>
            <Card t={t} title={t("People in the department")} help="deptPeople">
              <ColumnChart
                locale={t.locale}
                reference={avg}
                referenceColor={DEPT}
                bars={rows.map((r) => ({ label: r.name, value: r.total, color: r.total < 50 ? POOR : DEPT, detail: r.jobTitle ?? undefined }))}
              />
              <Legend items={[{ label: t("Total score"), color: DEPT }, { label: t("Under 50 %"), color: POOR }, { label: t("Department average (dashed)"), color: DEPT, dashed: true }]} />
            </Card>
            <Card t={t} title={t("Efficiency: {n} factors", { n: num(t, effFactors.length) })} help="deptRadarEfficiency">
              <RadarChart
                locale={t.locale}
                axes={effFactors.map(fname)}
                series={[
                  { name: dept.name, color: DEPT, values: deptF("EFFICIENCY") },
                  { name: t("Organization"), color: ORG, values: orgF("EFFICIENCY") },
                ]}
              />
            </Card>
            <Card t={t} title={t("Effectiveness: {n} factors", { n: num(t, effvFactors.length) })} help="deptRadarEffectiveness">
              <RadarChart
                locale={t.locale}
                axes={effvFactors.map(fname)}
                series={[
                  { name: dept.name, color: DEPT, values: deptF("EFFECTIVENESS") },
                  { name: t("Organization"), color: ORG, values: orgF("EFFECTIVENESS") },
                ]}
              />
            </Card>
            <Card t={t} title={t("Factors: department and organization")} help="deptFactors">
              <GroupedBars
                locale={t.locale}
                series={[{ name: dept.name, color: DEPT }, { name: t("Organization"), color: ORG }]}
                rows={period.factors.map((f, i) => ({ label: fname(f), values: [deptF()[i], orgF()[i]] }))}
              />
            </Card>
            <Card t={t} title={t("People by total score")} help="deptDistribution">
              <ColumnChart locale={t.locale} counts max={Math.max(4, ...bandBars(rows, DEPT).map((b) => b.value))} bars={bandBars(rows, DEPT)} />
            </Card>
          </div>
        )}
      </>
    );
  }

  if (view === "person" && personId) {
    const me = allRows.find((r) => r.employeeId === personId);
    const { period, effvFactors } = narrowed(me ? [me] : []);
    const history = upTo
      .map((p) => ({ p, row: p.rows.find((r) => r.employeeId === personId) }))
      .filter((x): x is { p: ReportPeriod; row: ResultRow } => !!x.row);
    const before = history.length > 1 && me ? history[history.length - 2].row : null;
    const deptId = me?.departmentId ?? staff.find((e) => e.id === personId)?.departmentId ?? null;
    const deptRows = allRows.filter((r) => r.departmentId === deptId);
    const dName = deptName(deptId);
    const pName = me?.name ?? subjectName;
    const own = (kind?: "EFFICIENCY" | "EFFECTIVENESS") =>
      period.factors.filter((f) => !kind || f.kind === kind).map((f) => me?.shares.get(f.key) ?? null);
    const series3 = (kind?: "EFFICIENCY" | "EFFECTIVENESS") => [
      { name: pName, color: PERSON, values: own(kind) },
      { name: dName, color: DEPT, values: factorMeans(period, deptRows, kind) },
      { name: t("Organization"), color: ORG, values: factorMeans(period, allRows, kind) },
    ];
    const change = me && before ? me.total - before.total : null;
    /** The factors by kind, with the person's, the department's and the organization's share of each. */
    const factorGroups = (["EFFICIENCY", "EFFECTIVENESS"] as const).map((kind) => {
      const [pv, dv, ov] = series3(kind).map((s) => s.values);
      const fs = kind === "EFFICIENCY" ? effFactors : effvFactors;
      return {
        title: kind === "EFFICIENCY" ? t("Efficiency factors") : t("Effectiveness factors"),
        rows: fs.map((f, i) => ({ label: fname(f), person: pv[i], dept: dv[i], org: ov[i] })),
      };
    });
    body = (
      <>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Kpi
            label={t("Total score")}
            value={<ScorePct t={t} value={me?.total} />}
            note={change != null && t("{change} since the period before", { change: `${change >= 0 ? "+" : "−"}${num(t, Math.abs(change), 1)}` })}
          />
          <Kpi label={t("Efficiency")} value={me ? pointsOf(t, me.efficiencyPoints, me.efficiencyMax, me.efficiency) : "—"} />
          <Kpi label={t("Effectiveness")} value={me ? pointsOf(t, me.effectivenessPoints, me.effectivenessMax, me.effectiveness) : "—"} />
          <Kpi
            label={t("Rank in the department")}
            value={me ? t("{rank} of {n}", { rank: num(t, rankOf(deptRows, personId)!), n: num(t, deptRows.length) }) : "—"}
          />
          <Kpi
            label={t("Rank in the organization")}
            value={me ? t("{rank} of {n}", { rank: num(t, rankOf(allRows, personId)!), n: num(t, allRows.length) }) : "—"}
          />
        </div>
        {!me && <p className="text-slate-500">{t("No result for this person in this period.")}</p>}
        <div className="grid gap-5 lg:grid-cols-2">
          <Card t={t} title={t("Person, department and organization over the periods")} help="personTrend" className="lg:col-span-2">
            <LineChart
              labels={upTo.map((p) => periodShort(t, p))}
              series={[
                { name: pName, color: PERSON, values: upTo.map((p) => p.rows.find((r) => r.employeeId === personId)?.total ?? null) },
                { name: dName, color: DEPT, values: upTo.map((p) => mean(p.rows.filter((r) => r.departmentId === deptId).map((r) => r.total))) },
                { name: t("Organization"), color: ORG, values: upTo.map((p) => mean(p.rows.map((r) => r.total))) },
              ]}
              locale={t.locale}
              floorLabel={t("50 % floor")}
            />
          </Card>
          <Card t={t} title={t("Results per period")} help="personTable" className="overflow-x-auto lg:col-span-2">
            <GridExport title={t("Results per period")}>
            <table className="table">
              <thead>
                <tr>
                  <th className="ps-0">{t("Evaluation period")}</th>
                  <th>{t("Efficiency")}</th>
                  <th>{t("Effectiveness")}</th>
                  <th className="text-end">{t("Total")}</th>
                  <th className="text-end">{t("Department")}</th>
                  <th className="text-end">{t("Organization")}</th>
                </tr>
              </thead>
              <tbody>
                {[...history].reverse().map(({ p, row }) => (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap ps-0">{periodLabel(t, p)}</td>
                    <td className="whitespace-nowrap">{pointsOf(t, row.efficiencyPoints, row.efficiencyMax, row.efficiency)}</td>
                    <td className="whitespace-nowrap">{pointsOf(t, row.effectivenessPoints, row.effectivenessMax, row.effectiveness)}</td>
                    <td className="text-end font-semibold"><ScorePct t={t} value={row.total} /></td>
                    <td className="text-end">{pct(t, mean(p.rows.filter((r) => r.departmentId === deptId).map((r) => r.total)), 1)}</td>
                    <td className="text-end">{pct(t, mean(p.rows.map((r) => r.total)), 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </GridExport>
          </Card>
          {me && (
            <>
              <FactorViews
                labels={{ bars: t("Comparison view"), radar: t("Radar charts: {n} factors", { n: num(t, effFactors.length + effvFactors.length) }), table: t("Analytical table") }}
                radar={
                  <div className="grid gap-5 lg:grid-cols-2">
                    <Card t={t} title={t("Efficiency: {n} factors", { n: num(t, effFactors.length) })} help="personRadarEfficiency">
                      <RadarChart locale={t.locale} axes={effFactors.map(fname)} series={series3("EFFICIENCY")} />
                    </Card>
                    <Card t={t} title={t("Effectiveness: {n} factors", { n: num(t, effvFactors.length) })} help="personRadarEffectiveness">
                      <RadarChart locale={t.locale} axes={effvFactors.map(fname)} series={series3("EFFECTIVENESS")} />
                    </Card>
                  </div>
                }
                bars={
                  <Card t={t} title={t("Factors: person, department and organization")} help="personFactors">
                    <FactorBars
                      locale={t.locale}
                      names={{ person: t("{name} (person)", { name: pName }), dept: t("{name} (department)", { name: dName }), org: t("Organization (reference line)") }}
                      text={{ legend: t("Show or hide:"), factor: t("Factor"), score: t("Score / difference") }}
                      groups={factorGroups}
                    />
                  </Card>
                }
                table={
                  <FactorTable
                    locale={t.locale}
                    names={{ person: pName, dept: dName, org: t("Organization") }}
                    text={{
                      legend: t("Show or hide:"),
                      all: t("All"),
                      above: t("Above the organization"),
                      below: t("Needs improvement"),
                      sort: t("Sort:"),
                      sorts: { standard: t("standard order"), high: t("highest score first"), low: t("lowest score first"), gap: t("largest difference first") },
                      factor: t("Factor"),
                      diff: t("Difference from the organization"),
                      status: t("Status"),
                      better: t("Better than the organization"),
                      equal: t("Same as the organization"),
                      improve: t("Needs improvement"),
                    }}
                    groups={factorGroups}
                  />
                }
              />
              <Highlights t={t} factors={period.factors.map(fname)} values={series3().map((s) => s.values)} />
            </>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="report space-y-5">
      {header}
      {filters}
      {printHead}
      {body}
      {printFoot}
    </div>
  );
}
