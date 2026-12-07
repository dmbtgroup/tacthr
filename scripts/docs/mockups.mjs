// Draws a picture of each data-entry page, in the app's look (gray menu, blue, white) with the fields of
// docs/DATA-ENTRY.md and made-up sample data, to docs/screens/en/*.png and docs/screens/fa/*.png.
// Usage: node scripts/docs/mockups.mjs <node_modules with vazirmatn@33>
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const mods = process.argv[2];
const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const font = (w) => readFileSync(join(mods, "vazirmatn", "fonts", "webfonts", `Vazirmatn-${w}.woff2`)).toString("base64");

const ICONS = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  staff: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6m13 9v-1a4 4 0 0 0-3-3.87M16 4.13a3 3 0 0 1 0 5.75",
  evaluations: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9",
  reports: "M3 3v18h18M7 15l4-4 3 3 5-6",
  factors: "M4 6h16M4 12h10M4 18h6",
  users: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-8 9a8 8 0 0 1 16 0",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6m7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2",
  platform: "M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6",
};
const icon = (n, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[n]}"/></svg>`;
const pencil = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="1.8"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16z"/></svg>`;
const bin = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="1.8"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>`;
const lock = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;

const CSS = `
@font-face{font-family:Vazirmatn;font-weight:400;src:url(data:font/woff2;base64,${font("Regular")})}
@font-face{font-family:Vazirmatn;font-weight:600;src:url(data:font/woff2;base64,${font("SemiBold")})}
@font-face{font-family:Vazirmatn;font-weight:700;src:url(data:font/woff2;base64,${font("Bold")})}
*{box-sizing:border-box}
body{margin:0;font-family:Vazirmatn,Arial,sans-serif;font-size:13px;color:#334155;background:#f8fafc}
.shell{min-height:100vh;display:flex;flex-direction:column}
.main{flex:1;min-width:0;display:flex;flex-direction:column}
.top{background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 22px;display:flex;justify-content:flex-end;align-items:center;gap:12px;color:#64748b}
.top .brand{margin-inline-end:auto;font-weight:700;font-size:15px;color:#1e293b}
.dock{display:flex;gap:4px;width:max-content;margin:6px auto 18px;padding:8px 10px 6px;background:rgba(255,255,255,.82);border:1px solid #d5dbe3;border-radius:22px;box-shadow:0 12px 32px rgba(15,23,42,.16),0 2px 6px rgba(15,23,42,.08)}
.dock .di{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:84px;padding:0 6px}
.dock .ic{width:46px;height:46px;border-radius:13px;display:grid;place-items:center;color:#3a3d42;background:linear-gradient(#ffffff,#e5e9ef);box-shadow:inset 0 1px 0 #fff,0 1px 3px rgba(15,23,42,.18)}
.dock .on .ic{background:linear-gradient(#45a0f5,#1488f2);color:#fff;transform:translateY(-3px) scale(1.08)}
.dock .lb{font-size:11px;color:#475569;white-space:nowrap}
.dock .on .lb{color:#0d5ca8;font-weight:700}
.dock .dot{width:4px;height:4px;border-radius:50%;background:transparent}
.dock .on .dot{background:#1488f2}
.lang{display:inline-flex;border:1px solid #cbd5e1;border-radius:4px;overflow:hidden;font-size:11px;font-weight:600}
.lang span{padding:2px 7px}.lang .on{background:#3a3d42;color:#fff}
.page{padding:22px 26px}
h1{font-size:20px;margin:0 0 4px;color:#1e293b}
.sub{color:#64748b;margin-bottom:16px}
.card{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:16px 18px;margin-bottom:14px}
.card h2{font-size:15px;margin:0 0 12px;color:#1e293b}
.info{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border:1.5px solid #1488f2;border-radius:50%;color:#1488f2;font:700 11px/1 Georgia,serif;margin-inline-start:7px;vertical-align:middle;font-style:italic}
.pop{position:absolute;z-index:5;width:380px;background:#fff;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 16px 40px rgba(15,23,42,.22);padding:14px 16px}
.pop .head{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.pop .head b{color:#0b3d6b;font-size:14px}
.pop p{margin:0;color:#475569;line-height:1.7}
.tabs{display:inline-flex;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;background:#fff}
.tabs span{padding:7px 16px;font-weight:600;color:#475569}.tabs .on{background:#1488f2;color:#fff}
.filters{display:flex;gap:10px;align-items:center;margin:14px 0}
.filters .in{min-width:170px}
.btn.pdf{background:#16a34a;border-color:#16a34a;color:#fff}
.kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:14px}
.kpi{background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px}
.kpi span{color:#64748b;font-size:12px}.kpi b{display:block;font-size:22px;color:#1e293b;margin-top:2px}.kpi small{color:#64748b}
.charts{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.charts .card{margin:0}
.wide{grid-column:1/-1}
.cols2{display:grid;grid-template-columns:1fr 1fr;column-gap:36px}
.legend{display:flex;gap:16px;font-size:12px;color:#475569;margin-top:6px;flex-wrap:wrap}
.legend i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-inline-end:6px;vertical-align:-1px}
.hb{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center;margin:7px 0;font-size:12px;color:#334155}
.hbars{display:grid;gap:2px}
.hbar{height:9px;border-radius:0 4px 4px 0;position:relative}
[dir=rtl] .hbar{border-radius:4px 0 0 4px}
.hval{font-size:11px;color:#475569;margin-inline-start:6px}
.hrow{display:flex;align-items:center}
.rk{display:grid;grid-template-columns:24px 130px 1fr 60px;gap:8px;align-items:center;margin:6px 0;font-size:12.5px;color:#334155}
.rk .bar{height:12px;border-radius:0 4px 4px 0;background:#1488f2}
[dir=rtl] .rk .bar{border-radius:4px 0 0 4px}
.rk .track{background:#f1f5f9;border-radius:4px;position:relative;height:12px}
.rk .avg{position:absolute;top:-4px;bottom:-4px;width:0;border-inline-start:2px dashed #c8641a}

.grid{display:grid;gap:12px 14px}
.g2{grid-template-columns:repeat(2,1fr)}.g3{grid-template-columns:repeat(3,1fr)}.g4{grid-template-columns:repeat(4,1fr)}
label{display:block;font-size:12px;color:#475569;margin-bottom:4px;font-weight:600}
.req{color:#dc2626}
.in{border:1px solid #cbd5e1;border-radius:6px;padding:7px 10px;background:#fff;min-height:34px;color:#1e293b;display:flex;align-items:center;justify-content:space-between}
.in.ph{color:#94a3b8}
.in.sel:after{content:"▾";color:#64748b;font-size:11px}
.in.locked{background:#f1f5f9}
.check{display:flex;align-items:center;gap:7px;margin-top:6px;white-space:nowrap}
.box{width:16px;height:16px;border:1.5px solid #94a3b8;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;color:#fff}
.box.on{background:#1488f2;border-color:#1488f2}
.radio{width:16px;height:16px;border:1.5px solid #94a3b8;border-radius:50%;display:inline-block;position:relative}
.radio.on{border-color:#1488f2}.radio.on:after{content:"";position:absolute;inset:3px;border-radius:50%;background:#1488f2}
.btn{display:inline-flex;align-items:center;gap:6px;border-radius:6px;padding:8px 16px;font-weight:600;border:1px solid #cbd5e1;background:#fff;color:#334155}
.btn.p{background:#1488f2;border-color:#1488f2;color:#fff}
.row{display:flex;gap:10px;align-items:center}
.end{justify-content:flex-end}
.between{justify-content:space-between}
table{width:100%;border-collapse:collapse}
th{font-size:12px;color:#64748b;font-weight:600;text-align:start;padding:8px;border-bottom:1px solid #e2e8f0}
td{padding:8px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
.muted{color:#94a3b8}
.badge{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:600;background:#eef6fe;color:#0d5ca8}
.badge.g{background:#f1f5f9;color:#475569}
.overlay{position:fixed;inset:0;z-index:20;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding-top:40px}
.modal{background:#fff;border-radius:10px;box-shadow:0 20px 50px rgba(0,0,0,.25);width:min(760px,92%);padding:18px 22px}
.modal .head{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
.modal .head b{font-size:16px;color:#1e293b}
.x{font-size:22px;line-height:1;color:#64748b}
.sec{font-size:12px;font-weight:700;color:#0d5ca8;margin:14px 0 8px;padding-bottom:4px;border-bottom:1px solid #e2e8f0}
.scale{display:flex;gap:6px}
.opt{border:1px solid #cbd5e1;border-radius:6px;padding:5px 6px;width:104px;text-align:center;line-height:1.25}
.opt b{display:block;font-size:14px}
.opt span{font-size:10px;color:#64748b}
.opt.on{background:#1488f2;border-color:#1488f2;color:#fff}.opt.on span{color:#dbeafe}
.stat b{display:block;font-size:22px;color:#1e293b}
.w{width:70px;text-align:center;justify-content:center}
.ai{display:inline-block;margin-inline-start:6px;border-radius:4px;background:#ede9fe;color:#6d28d9;font-size:10px;font-weight:700;padding:1px 5px;vertical-align:1px}
`;

const DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const homeLogo = `data:image/png;base64,${readFileSync(join(repo, "docs", "assets", "home-logo.png")).toString("base64")}`;
function make(lang) {
  const fa = lang === "fa";
  const L = (en, f) => (fa ? f : en);
  const d = (s) => (fa ? String(s).replace(/[0-9]/g, (c) => DIGITS[c]).replace(/\./g, "٫") : String(s));
  const pts = (w, sc) => d(Math.round(w * sc * 20) / 100);
  const of = (p, t) => `${d(p)} ${L("of", "از")} ${d(t)} (${d(Math.round((p / t) * 1000) / 10)}٪)`;
  const R = `<span class="req">*</span>`;
  const field = (lab, val, { req = false, ph = false, sel = false, locked = false, cls = "" } = {}) =>
    `<div class="${cls}"><label>${lab}${req ? " " + R : ""}</label><div class="in${ph ? " ph" : ""}${sel ? " sel" : ""}${locked ? " locked" : ""}">${val}</div></div>`;
  const check = (lab, on) => `<div class="check"><span class="box${on ? " on" : ""}">${on ? "✓" : ""}</span>${lab}</div>`;
  const radio = (lab, on) => `<span class="row" style="gap:6px"><span class="radio${on ? " on" : ""}"></span>${lab}</span>`;
  const user = fa ? "مریم توانا" : "Mina Tavana";
  const menuHR = [
    ["home", L("Home", "خانه")], ["staff", L("Staff", "پرسنل")], ["evaluations", L("Evaluations", "ارزیابی‌ها")],
    ["reports", L("Reports", "گزارش‌ها")], ["factors", L("Factors", "شاخص‌ها")], ["users", L("Users", "کاربران")], ["settings", L("Settings", "تنظیمات")],
  ];
  const shell = (on, body, { menu = menuHR, brand = L("Sample Company", "شرکت نمونه"), who = user } = {}) => `
    <div class="shell"><div class="main"><div class="top"><span class="brand">${brand}</span><span>${who}</span><span class="lang"><span class="${fa ? "on" : ""}">فا</span><span class="${fa ? "" : "on"}">EN</span></span></div>
    <div class="page">${body}</div></div>
    <nav class="dock">${menu.map(([k, t]) => `<div class="di${k === on ? " on" : ""}"><span class="ic">${icon(k, 24)}</span><span class="lb">${t}</span><span class="dot"></span></div>`).join("")}</nav></div>`;
  const modal = (title, body, button) =>
    `<div class="overlay"><div class="modal"><div class="head"><b>${title}</b><span class="x">×</span></div>${body}<div class="row end" style="margin-top:16px"><span class="btn p">${button}</span></div></div></div>`;

  const staffList = (rows) => `
    <div class="row between"><div><h1>${L("Staff", "پرسنل")}</h1><div class="sub">${L("Active", "فعال")}: ${d(38)} ${L("of", "از")} ${d(50)}</div></div>
    <div class="row"><span class="btn">${L("Import from Excel", "ورود از اکسل")}</span><span class="btn">${L("Scorer for everyone", "امتیازدهنده برای همه")}</span><span class="btn p">${L("New person", "فرد جدید")}</span></div></div>
    <div class="card"><table><tr><th>${L("Personnel no.", "شماره پرسنلی")}</th><th>${L("Name", "نام")}</th><th>${L("Job title", "سمت")}</th><th>${L("Department", "واحد")}</th><th>${L("Supervisor", "سرپرست")}</th><th></th></tr>
    ${rows.map((r) => `<tr><td>${d(r[0])}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td><td>${pencil}</td></tr>`).join("")}</table></div>`;
  const people = fa
    ? [["1001", "مریم توانا", "کارشناس منابع انسانی", "اداری", "آرش پارسا"], ["1002", "نیما رستگار", "سرپرست تولید", "تولید", "آرش پارسا"], ["1003", "سارا امینی", "اپراتور تولید", "تولید", "نیما رستگار"], ["1004", "رضا کاوه", "کارشناس فروش", "فروش", "لیلا ستوده"], ["1005", "لیلا ستوده", "مدیر فروش", "فروش", "آرش پارسا"]]
    : [["1001", "Mina Tavana", "HR officer", "Admin", "Arash Parsa"], ["1002", "Nima Rastegar", "Production supervisor", "Production", "Arash Parsa"], ["1003", "Sara Amini", "Production operator", "Production", "Nima Rastegar"], ["1004", "Reza Kaveh", "Sales expert", "Sales", "Leila Sotoudeh"], ["1005", "Leila Sotoudeh", "Sales manager", "Sales", "Arash Parsa"]];
  const P = (i) => people[i][1];

  const EFF = fa
    ? [["نظم و انضباط", "رعایت 5S، نظم و انضباط و پاکیزگی محیط کار و وسایل مورد استفاده", 3], ["مدیریت زمان", "وقت‌شناسی، ارزش نهادن به وقت خود و دیگران", 3], ["رعایت قوانین و مقررات", "آگاهی از مقررات و قوانین سازمان و التزام به مصوبات مدیریت", 7], ["تعادل رفتاری", "حسن خلق و رفتار پسندیده، دوری از تنش و حاشیه", 5], ["همدلی و وفاداری به سازمان و تعهد سازمانی", "وفاداری و پایبندی به حضور بلندمدت در سازمان", 8], ["همکاری گروهی", "مشارکت در کارهای تیمی و روحیه تعامل و همکاری", 5], ["تمرکز و دقت", "توجه به جزئیات، عدم فراموشی", 3], ["وظیفه‌شناسی، مسئولیت‌پذیری و پیگیری امور محوله", "قبول مسئولیت و پایبندی به آن", 9], ["سرعت عمل (راندمان)", "تناسب حجم کار با زمان صرف‌شده", 7], ["خلاقیت و ابتکار و مشارکت در نظام پیشنهادات", "ارائه نظرات و پیشنهادات سازنده", 1], ["رضایت مراجعین و همکاران", "برخورد مناسب و برانگیختن احساس خوب در افراد مقابل", 3], ["آموزش‌پذیری و آموزش به دیگران", "اشتیاق برای آموزش و راهنمایی همکاران", 6]]
    : [["Order and discipline", "Following 5S; order and cleanliness of the workplace", 3], ["Time management", "Punctuality; valuing one's own and others' time", 3], ["Following rules and regulations", "Knowing the rules and keeping to management's decisions", 7], ["Behavioural balance", "Good manners; avoiding tension and side issues", 5], ["Loyalty and commitment to the organization", "Loyalty and long-term presence", 8], ["Teamwork", "Taking part in teamwork; cooperation", 5], ["Focus and accuracy", "Attention to detail; not forgetting", 3], ["Conscientiousness and follow-through", "Accepting and keeping to responsibility", 9], ["Speed of work (output)", "Workload in proportion to time spent", 7], ["Creativity and suggestions", "Constructive, useful and innovative ideas", 1], ["Satisfaction of clients and colleagues", "Treating others well", 3], ["Learning and teaching others", "Eagerness to teach and guide colleagues", 6]];
  const EFC = fa
    ? [["تحقق نتیجه", "میزان دستیابی به اهداف و خروجی‌های مورد انتظار", 12], ["تحقق انتظارات کلیدی", "برآورده‌سازی انتظارات کلیدی تعریف‌شده برای نقش", 10], ["تأثیرگذاری", "اثرگذاری بر فرآیندها، تیم یا اهداف کلان", 10], ["کیفیت نتیجه", "دقت، استاندارد و کیفیت خروجی‌ها", 8]]
    : [["Achieving results", "Reaching the expected goals and outputs", 12], ["Meeting key expectations", "Meeting the key expectations of the role", 10], ["Impact", "Effect on processes, the team or broader goals", 10], ["Quality of results", "Accuracy, standard and quality of what is delivered", 8]];
  // Made-up factors and suggestions from a company's AI.
  const AIF = fa
    ? [[["پیگیری مشتری", "پاسخ به مشتری در کمتر از یک روز", 6], ["وقت‌شناسی", "حضور به‌موقع و رعایت زمان جلسات", 5], ["کار تیمی", "همکاری با همکاران در پروژه‌های مشترک", 7]],
       [["تحقق اهداف", "دستیابی به اهداف تعیین‌شده دوره", 10], ["کیفیت کار", "دقت و کیفیت خروجی‌ها", 8]]]
    : [[["Customer follow-up", "Answering customers within a day", 6], ["Punctuality", "On time, and keeping to meeting times", 5], ["Teamwork", "Working with colleagues on shared projects", 7]],
       [["Targets met", "Reaching the period's set targets", 10], ["Quality of work", "Accuracy and quality of what is delivered", 8]]];
  const SUG = fa
    ? [["اشتراک دانش", "کارایی", "انتقال تجربه به همکاران", "کارها به چند متخصص وابسته است؛ اشتراک دانش این ریسک را کم می‌کند.", 4],
       ["توجه به هزینه", "اثربخشی", "صرفه‌جویی در مواد و زمان", "هزینه مواد امسال افزایش یافته است.", 3]]
    : [["Knowledge sharing", "Efficiency", "Passing experience on to colleagues", "Work depends on a few experts; sharing what they know lowers the risk.", 4],
       ["Cost awareness", "Effectiveness", "Saving materials and time", "Material costs rose this year.", 3]];
  const SCALE = fa
    ? [["۱", "محقق نشده"], ["۲", "ضعیف"], ["۳", "قابل قبول"], ["۴", "خوب"], ["۵", "خیلی خوب"]]
    : [["1", "Not achieved"], ["2", "Weak"], ["3", "Acceptable"], ["4", "Good"], ["5", "Excellent"]];
  const scale = (pick) => `<div class="scale">${SCALE.map(([n, t], i) => `<div class="opt${i + 1 === pick ? " on" : ""}"><b>${n}</b><span>${t}</span></div>`).join("")}</div>`;

  const half = L("1405 first half", "نیم‌سال اول ۱۴۰۵");
  const screens = {
    "1-company": shell("platform", `<h1>${L("Companies", "شرکت‌ها")}</h1><div class="sub">&nbsp;</div><div class="card" style="height:300px"></div>` +
      modal(L("New company", "شرکت جدید"), `
        <div class="grid g2">${field(L("Company name", "نام شرکت"), L("Sample Company", "شرکت نمونه"), { req: true })}${field(L("Sign-in address", "نشانی ورود"), "sample", { req: true })}
        ${field(L("Evaluation mode", "حالت ارزیابی"), L("Standard", "استاندارد"), { req: true, sel: true })}${field(L("Evaluation frequency", "دفعات ارزیابی"), L("Every 6 months", "هر ۶ ماه"), { req: true, sel: true })}
        ${field(L("Allowed active staff", "تعداد نیروی انسانی مجاز"), d(50), { req: true })}
        <div><label>${L("Languages", "زبان‌ها")} ${R}</label><div class="row" style="gap:18px">${check("فارسی", true)}${check("English", true)}</div></div></div>
        <div class="sec">${L("First user (HR)", "نخستین کاربر (منابع انسانی)")}</div>
        <div class="grid g3">${field(L("Name", "نام"), user, { req: true })}${field(L("Email", "ایمیل"), "hr@sample.example", { req: true })}${field(L("Password", "رمز عبور"), "••••••••", { req: true })}</div>`,
        L("Create company", "ایجاد شرکت")), { menu: [["platform", L("Companies", "شرکت‌ها")]], brand: L("System administration", "مدیریت سیستم"), who: L("Administrator", "مدیر سیستم") }),
    "2-settings": shell("settings", `<h1>${L("Settings", "تنظیمات")}</h1><div class="sub">&nbsp;</div>
      <div class="card" style="max-width:760px"><h2>${L("Efficiency / effectiveness split", "تعیین نسبت کارایی به اثربخشی")}</h2>
      <div><label>${L("Efficiency / effectiveness split", "نسبت کارایی / اثربخشی")} ${R}</label><div class="row"><div class="in w">${d(50)}</div>/<div class="in w">${d(50)}</div></div></div></div>
      <div class="card" style="max-width:760px"><h2>${L("Reports", "گزارش‌ها")}</h2>
      <div class="grid g2">${field(L("Company logo", "لوگوی شرکت"), L("logo.png", "logo.png"))}${field(L("HR manager who signs reports", "مدیر منابع انسانی امضاکننده گزارش‌ها"), user, { sel: true })}</div></div>
      <div class="card" style="max-width:760px"><h2>${L("AI scorer", "امتیازدهنده هوش مصنوعی")}</h2>
      ${check(L("Company AI scores the company's staff", "Company AI به پرسنل شرکت امتیاز می‌دهد"), true)}
      <div style="margin-top:10px"><label>${L("Departments scored by the AI", "واحدهایی که هوش مصنوعی امتیاز می‌دهد")}</label><div class="row" style="gap:18px">${check(L("Admin", "اداری"), true)}${check(L("Production", "تولید"), true)}${check(L("Sales", "فروش"), false)}</div></div></div>
      <div class="card" style="max-width:760px"><h2>${L("Company", "شرکت")}</h2>
      <div class="grid g2">${field(L("Company name", "نام شرکت"), L("Sample Company", "شرکت نمونه"), { locked: true })}
      ${field(L("Evaluation mode", "حالت ارزیابی"), L("Standard", "استاندارد"), { req: true, sel: true })}
      ${field(L("Evaluation frequency", "دفعات ارزیابی"), L("Every 6 months", "هر ۶ ماه"), { locked: true })}
      <div><label>${L("Languages", "زبان‌ها")} ${R}</label><div class="row" style="gap:18px">${check("فارسی", true)}${check("English", true)}</div></div></div></div>
      <div class="row end" style="max-width:760px"><span class="btn p">${L("Save", "ذخیره")}</span></div>`),
    "3-staff": shell("staff", staffList(people) + modal(L("Edit person", "ویرایش فرد"), `
      <div class="sec" style="margin-top:0">${L("Personal details", "اطلاعات شخصی")}</div>
      <div class="grid g4">${field(L("First name", "نام"), fa ? "سارا" : "Sara", { req: true })}${field(L("Last name", "نام خانوادگی"), fa ? "امینی" : "Amini", { req: true })}${field(L("Father's name", "نام پدر"), fa ? "کامران" : "Kamran")}${field(L("National ID", "کد ملی"), d("0012345679"))}
      ${field(L("ID card number", "شماره شناسنامه"), d("4521"))}${field(L("Date of birth", "تاریخ تولد"), fa ? "۱۳۷۰/۰۴/۱۲" : "1991-07-03")}${field(L("Marital status", "وضعیت تأهل"), L("Married", "متأهل"), { sel: true })}${field(L("Phone", "شماره تماس"), d("555-0134"))}
      ${field(L("Email", "ایمیل"), "sara.amini@sample.example", { req: true })}${field(L("Home address", "آدرس منزل"), L("12 Sample St., Sample City", "شهر نمونه، خیابان نمونه، پلاک ۱۲"), { cls: "" })}</div>
      <div class="sec">${L("Job", "شغل")}</div>
      <div class="grid g4">${field(L("Personnel no.", "شماره پرسنلی"), d("1003"), { req: true })}${field(L("Job title", "سمت"), people[2][2], { req: true })}${field(L("Department", "واحد"), people[2][3], { req: true, sel: true })}${field(L("Start date", "تاریخ شروع به کار"), fa ? "۱۴۰۱/۰۲/۱۵" : "2022-05-05", { req: true })}
      ${field(L("Education level", "مدرک تحصیلی"), L("Bachelor's", "کارشناسی"), { sel: true })}${field(L("Prior experience (years)", "سابقه کار مرتبط قبلی (سال)"), d(4))}${field(L("Field of study", "رشته تحصیلی"), L("Industrial engineering", "مهندسی صنایع"))}<div><label>&nbsp;</label><div class="row" style="gap:24px">${check(L("Full-time", "تمام‌وقت") + " " + R, true)}${check(L("Active", "فعال"), true)}</div></div></div>
      <div class="sec">${L("Scorers", "امتیازدهندگان")}</div>
      <div class="grid g3">${field(L("Supervisor", "سرپرست"), P(1), { req: true, sel: true })}${field(L("Second scorer", "امتیازدهنده دوم"), P(4), { locked: true })}${field(L("Third scorer", "امتیازدهنده سوم"), L("None", "ندارد"), { locked: true, ph: true })}</div>
      <div style="margin-top:10px">${check(L("Scored by Company AI", "امتیازدهی: Company AI"), true)}</div>`,
      L("Save", "ذخیره"))),
    "3-scorer-all": shell("staff", staffList(people) + modal(L("Scorer for everyone", "امتیازدهنده برای همه"), `
      <div class="grid" style="max-width:420px">${field(L("Scorer", "امتیازدهنده"), P(4), { req: true, sel: true })}</div>
      <div class="sec">${L("Their scoring", "امتیازدهی ایشان")}</div>
      <div class="grid"><div><label>${L("As which scorer?", "ایشان چه امتیازدهنده‌ای باشند؟")} ${R}</label><div class="row" style="gap:26px;margin-top:8px">${radio(L("Second scorer", "امتیازدهنده دوم"), true)}${radio(L("Third scorer", "امتیازدهنده سوم"), false)}</div></div>
      <div class="grid g2" style="align-items:end"><div><label>${L("Apply their scoring to", "امتیاز ایشان برای چه کسانی اعمال شود؟")} ${R}</label><div class="row" style="gap:26px;margin-top:8px">${radio(L("All active staff", "همه پرسنل فعال"), false)}${radio(L("One department", "یک واحد"), true)}</div></div>
      ${field(L("Department", "واحد"), people[1][3], { req: true, sel: true })}</div></div>`, L("Save", "ذخیره"))),
    "3-scorer-replace": shell("staff", staffList(people) + modal(L("Some people already have a second scorer", "برخی افراد از قبل امتیازدهنده دوم دارند"), `
      <div style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:8px;padding:10px 14px;margin-bottom:12px">${L(`In the Production department, these second scorers are already set:`, "در واحد تولید این امتیازدهندگان دوم از قبل تعیین شده‌اند:")}</div>
      <table><tr><th>${L("Current scorer", "امتیازدهنده فعلی")}</th><th>${L("Scorer", "امتیازدهی")}</th><th>${L("Set for", "تعیین شده برای")}</th><th>${L("People", "تعداد افراد")}</th></tr>
      <tr><td>${P(3)}</td><td>${L("Second scorer", "امتیازدهنده دوم")}</td><td>${L("Production department", "واحد تولید")}</td><td>${d(8)}</td></tr>
      <tr><td>${fa ? "آرش پارسا" : "Arash Parsa"}</td><td>${L("Second scorer", "امتیازدهنده دوم")}</td><td>${L("All active staff", "همه پرسنل فعال")}</td><td>${d(3)}</td></tr></table>
      <p style="margin:14px 0 0;font-weight:600;color:#1e293b">${L(`Do you want ${P(4)} to replace them as second scorer?`, `آیا می‌خواهید ${P(4)} به‌جای آن‌ها امتیازدهنده دوم شود؟`)}</p>`, L("Replace", "جایگزین شود"))),
    "3-department": shell("staff", staffList(people) + modal(L("New department", "واحد جدید"), `
      <div class="grid" style="max-width:360px">${field(L("Name", "نام"), L("Quality control", "کنترل کیفیت"), { req: true })}</div>`, L("Save", "ذخیره"))),
    "4-users": shell("users", `<div class="row between"><h1>${L("Users", "کاربران")}</h1><span class="btn p">${L("New user", "کاربر جدید")}</span></div><div class="card" style="height:280px;margin-top:14px"></div>` +
      modal(L("New user", "کاربر جدید"), `<div class="grid g2">${field(L("Name", "نام"), P(1), { req: true })}${field(L("Email", "ایمیل"), "nima.rastegar@sample.example", { req: true })}
      ${field(L("Role", "نقش"), L("Manager / supervisor", "مدیر / سرپرست"), { req: true, sel: true })}${field(L("Staff record", "پرونده پرسنلی"), `${d(1002)} · ${P(1)}`, { req: true, sel: true })}
      ${field(L("Password", "رمز عبور"), "••••••••", { req: true })}</div>`, L("Create user", "ایجاد کاربر"))),
    "4-account": shell("home", `<h1>${L("My account", "حساب من")}</h1><div class="sub">&nbsp;</div><div class="card" style="max-width:520px">
      <div class="grid">${field(L("Current password", "رمز عبور فعلی"), "••••••••", { req: true })}${field(L("New password", "رمز عبور جدید"), "••••••••••", { req: true })}</div>
      <div class="row end" style="margin-top:16px"><span class="btn p">${L("Change password", "تغییر رمز عبور")}</span></div></div>`),
    "5-factors-a": shell("factors", `<div class="row between"><div><h1>${L("Factors", "شاخص‌ها")}</h1><div class="sub">${L("Custom", "سفارشی")}</div></div><span class="btn p">${L("Save", "ذخیره")}</span></div>
      ${[[L("Efficiency factors", "شاخص‌های کارایی"), EFF.slice(0, 4)], [L("Effectiveness factors", "شاخص‌های اثربخشی"), EFC]].map(([t, rows]) => `<div class="card"><div class="row between"><h2>${t}</h2><span class="btn">+ ${L("Add a factor", "افزودن شاخص")}</span></div>
      <table><tr><th>${L("Factor", "شاخص")} ${R}</th><th>${L("Description", "شرح")}</th><th style="width:90px">${L("Weight", "وزن")} ${R}</th><th style="width:30px"></th></tr>
      ${rows.map(([n, ds, w]) => `<tr><td><div class="in">${n}</div></td><td><div class="in">${ds}</div></td><td><div class="in w">${d(w)}</div></td><td>${bin}</td></tr>`).join("")}
      <tr><td><b>${L("Total", "جمع")}</b></td><td></td><td style="text-align:center"><b>${d(rows.reduce((a, r) => a + r[2], 0))}</b></td><td></td></tr></table></div>`).join("")}
      <div class="card"><label>${L("Efficiency / effectiveness split", "نسبت کارایی / اثربخشی")}</label><div class="row"><div class="in w locked">${d(50)}</div>/<div class="in w locked">${d(50)}</div></div></div>`),
    "5-factors-b": shell("factors", `<div class="row between"><div><h1>${L("Factors", "شاخص‌ها")}</h1><div class="sub">${L("Standard", "استاندارد")}</div></div><div class="row"><span class="btn">${L("Restore defaults", "بازگرداندن پیش‌فرض‌ها")}</span><span class="btn p">${L("Save", "ذخیره")}</span></div></div>
      <div class="grid g2" style="align-items:start"><div class="card"><h2>${L("The 12 efficiency factors", "۱۲ شاخص کارایی")}</h2><table><tr><th>${L("Factor", "شاخص")}</th><th style="width:80px">${L("Weight", "وزن")} ${R}</th></tr>
      ${EFF.map(([n, , w]) => `<tr><td><span class="row" style="gap:6px">${lock}${n}</span></td><td><div class="in w">${d(w)}</div></td></tr>`).join("")}
      <tr><td><b>${L("Total", "جمع")}</b></td><td style="text-align:center"><b>${d(60)}</b></td></tr></table></div>
      <div><div class="card"><h2>${L("The 4 effectiveness factors", "۴ شاخص اثربخشی")}</h2><table><tr><th>${L("Factor", "شاخص")}</th><th style="width:80px">${L("Weight", "وزن")} ${R}</th></tr>
      ${EFC.map(([n, , w]) => `<tr><td><span class="row" style="gap:6px">${lock}${n}</span></td><td><div class="in w">${d(w)}</div></td></tr>`).join("")}
      <tr><td><b>${L("Total", "جمع")}</b></td><td style="text-align:center"><b>${d(40)}</b></td></tr></table></div>
      <div class="card"><label>${L("Efficiency / effectiveness split", "نسبت کارایی / اثربخشی")}</label><div class="row"><div class="in w locked">${d(50)}</div>/<div class="in w locked">${d(50)}</div></div></div></div></div>`),
    "5-factors-ai": shell("factors", `<div class="row between"><div><h1>${L("Factors", "شاخص‌ها")}</h1><div class="sub">${L("AI-built", "هوش مصنوعی")}</div></div></div>
      <div class="grid g2" style="align-items:start">${[[L("Efficiency factors", "شاخص‌های کارایی"), AIF[0]], [L("Effectiveness factors", "شاخص‌های اثربخشی"), AIF[1]]].map(([t, rows]) => `<div class="card"><h2>${t}</h2>
      <table><tr><th>${L("Factor", "شاخص")}</th><th style="width:70px;text-align:center">${L("Weight", "وزن")}</th><th style="width:60px"></th></tr>
      ${rows.map(([n, ds, w]) => `<tr><td><b>${n}</b><span class="ai">AI</span><div class="muted" style="font-size:11px">${ds}</div></td><td style="text-align:center">${d(w)}</td><td><span class="row" style="gap:8px">${pencil}${bin}</span></td></tr>`).join("")}
      <tr><td><b>${L("Total", "جمع")}</b></td><td style="text-align:center"><b>${d(rows.reduce((a, r) => a + r[2], 0))}</b></td><td></td></tr></table></div>`).join("")}</div>`),
    "5-suggestions": shell("factors", `<div class="row between"><div><h1>${L("Factors", "شاخص‌ها")}</h1><div class="sub">${L("Standard", "استاندارد")}</div></div><div class="row"><span class="btn">${L("Restore defaults", "بازگرداندن پیش‌فرض‌ها")}</span><span class="btn p">${L("Save", "ذخیره")}</span></div></div>
      <div class="card" style="border-color:#ddd6fe"><h2>${L("Suggested by the AI", "پیشنهادهای هوش مصنوعی")}</h2>
      <table><tr><th>${L("Factor", "شاخص")}</th><th>${L("Why", "دلیل")}</th><th style="width:110px;text-align:center">${L("Weight (0–10)", "وزن (۰ تا ۱۰)")}</th><th style="width:120px"></th></tr>
      ${SUG.map(([n, g, ds, why, w]) => `<tr><td><b>${n}</b><div class="muted" style="font-size:11px">${g} · ${ds}</div></td><td class="muted">${why}</td><td><div class="in w" style="margin:auto">${d(w)}</div></td><td><span class="row" style="gap:8px;justify-content:flex-end"><span class="btn p">${L("Accept", "پذیرش")}</span>${bin}</span></td></tr>`).join("")}</table></div>
      <div class="card" style="height:160px"></div>`),
    "6-open": shell("evaluations", `<div class="row between"><h1>${L("Evaluations", "ارزیابی‌ها")}</h1><span class="btn p">${L("Open a period", "باز کردن دوره ارزیابی")}</span></div><div class="card" style="height:260px;margin-top:14px"></div>` +
      modal(L("Open a period", "باز کردن دوره ارزیابی"), `<div class="grid" style="max-width:360px">${field(L("Period", "دوره ارزیابی"), half, { req: true, sel: true })}</div>`, L("Open", "باز کردن"))),
    "6-scoring": shell("evaluations", `<div class="row between"><div><div class="muted">${half}</div><h1>${P(2)}</h1><div class="sub">${people[2][2]} · ${people[2][3]} · ${L("Supervisor", "سرپرست")}: ${P(1)}</div></div>
      <div style="text-align:end"><span class="badge">${L("Scoring", "در حال امتیازدهی")}</span><div class="muted" style="margin-top:6px">${L("Deadline", "مهلت")}: ${fa ? "۱۴۰۵/۰۷/۲۰" : "2026-10-12"}</div></div></div>
      ${[[L("Efficiency", "کارایی"), EFF.slice(0, 4), [4, 4, 4, 3], 60, 45, L("and the other 8 efficiency factors", "و ۸ شاخص کارایی دیگر")], [L("Effectiveness", "اثربخشی"), EFC, [4, 5, 3, 4], 40, 32, ""]].map(([t, rows, sc, tw, tp, more]) => `
      <div class="card"><h2>${t}</h2><table><tr><th>${L("Factor", "شاخص")}</th><th style="width:56px">${L("Weight", "وزن")}</th><th style="width:540px">${L("Score", "امتیاز")} ${R}</th><th style="width:110px;text-align:center">${L("Points", "امتیاز کسب‌شده")}</th></tr>
      ${rows.map(([n, ds, w], i) => `<tr><td><b>${n}</b><div class="muted" style="font-size:11px">${ds}</div></td><td>${d(w)}</td><td>${scale(sc[i])}</td><td style="text-align:center">${pts(w, sc[i])} ${L("of", "از")} ${d(w)}</td></tr>`).join("")}
      ${more ? `<tr><td colspan="4" class="muted">… ${more}</td></tr>` : ""}
      <tr><td><b>${L("Total", "جمع")}</b></td><td><b>${d(tw)}</b></td><td></td><td style="text-align:center;white-space:nowrap"><b>${of(tp, tw)}</b></td></tr></table></div>`).join("")}
      <div class="card">${field(L("Notes", "توضیحات"), "&nbsp;")}
      <div class="row between" style="margin-top:14px"><div class="row" style="gap:42px"><div class="stat">${L("Efficiency", "کارایی")}<b>${of(45, 60)}</b></div><div class="stat">${L("Effectiveness", "اثربخشی")}<b>${of(32, 40)}</b></div><div class="stat">${L("Total (50 / 50)", "کل (۵۰/۵۰)")}<b>${d(77.5)}٪</b></div></div>
      <div class="row"><span class="btn">${L("Save", "ذخیره")}</span><span class="btn p">${L("Complete", "تکمیل")}</span></div></div></div>`, { who: P(1), menu: menuHR.filter(([k]) => ["home", "evaluations", "reports"].includes(k)) }),
    "7-pricing": pricing(),
  };
  // Every page title and section heading gets an (i) that opens a short help window.
  const info = `<span class="info">i</span>`;
  const withInfo = (html) => html
    .replace(/<\/h1>/g, `${info}</h1>`)
    .replace(/(<div class="card[^"]*"[^>]*>(?:<div class="row between">)?<h2>[^<]*)<\/h2>/g, `$1${info}</h2>`)
    .replace(/(<div class="sec"[^>]*>[^<]*)<\/div>/g, `$1${info}</div>`)
    .replace(/(<div class="head"><b>[^<]*)<\/b>/g, `$1${info}</b>`);
  for (const k of Object.keys(screens)) if (k !== "7-pricing") screens[k] = withInfo(screens[k]);
  screens["0-help"] = screens["5-factors-b"].replace('<div class="page">', `<div class="page" style="position:relative">
    <div class="pop" style="top:72px;inset-inline-start:150px"><div class="head"><b>${L("Factors", "شاخص‌ها")}</b><span class="x">×</span></div>
    <p>${L("What people are scored on: the 12 standard efficiency factors and the 4 effectiveness factors. Their titles are fixed; give each a weight, or 0 to leave it out. The total of the weights is shown under each list.",
      "معیارهایی که افراد بر اساس آن امتیاز می‌گیرند: ۱۲ شاخص استاندارد کارایی و ۴ شاخص اثربخشی. عنوان‌ها ثابت است؛ به هر شاخص وزن بدهید یا برای کنار گذاشتن آن صفر بگذارید. جمع وزن‌ها زیر هر فهرست نمایش داده می‌شود.")}</p></div>`);

  // ---- Reports: organization, department and person. Person blue, department orange, organization purple.
  const COL = { p: "#1488f2", d: "#c8641a", o: "#a34fb8" };
  const NAME = { p: P(2), d: L("Production", "تولید"), o: L("Organization", "سازمان") };
  const PER = ["1403/1", "1403/2", "1404/1", "1404/2", "1405/1"].map((x) => d(x));
  const pct = (v) => `${d(v)}٪`;
  const legend = (keys) => `<div class="legend">${keys.map((k) => `<span><i style="background:${COL[k]}"></i>${NAME[k]}</span>`).join("")}</div>`;
  function line(series, { lo = 40, hi = 100 } = {}) {
    const W = 470, H = 210, l = 34, r = 16, t = 12, b = 26, iw = W - l - r, ih = H - t - b;
    const x = (i) => l + (i / (PER.length - 1)) * iw, y = (v) => t + ih - ((v - lo) / (hi - lo)) * ih;
    let g = "";
    for (let v = lo; v <= hi; v += 20) g += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e8f0"/><text x="${l - 6}" y="${y(v) + 4}" font-size="10" fill="#64748b" text-anchor="end">${d(v)}</text>`;
    g += `<line x1="${l}" x2="${W - r}" y1="${y(50)}" y2="${y(50)}" stroke="#94a3b8" stroke-dasharray="4 4"/>`;
    PER.forEach((p, i) => (g += `<text x="${x(i)}" y="${H - 8}" font-size="10" fill="#64748b" text-anchor="middle">${p}</text>`));
    for (const [k, vals] of series) {
      g += `<polyline fill="none" stroke="${COL[k]}" stroke-width="2" stroke-linejoin="round" points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/>`;
      g += vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${COL[k]}" stroke="#fff" stroke-width="2"/>`).join("");
    }
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block" direction="ltr">${g}</svg>`;
  }
  function vbars(items, color, ref) {
    const W = 470, H = 210, l = 34, r = 10, t = 16, b = 30, iw = W - l - r, ih = H - t - b;
    const y = (v) => t + ih - (v / 100) * ih, bw = Math.min(54, iw / items.length - 18);
    let g = "";
    for (let v = 0; v <= 100; v += 25) g += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e8f0"/><text x="${l - 6}" y="${y(v) + 4}" font-size="10" fill="#64748b" text-anchor="end">${d(v)}</text>`;
    items.forEach(([lab, v], i) => {
      const cx = l + (i + 0.5) * (iw / items.length);
      g += `<path d="M${cx - bw / 2},${y(0)} V${y(v) + 4} a4,4 0 0 1 4,-4 H${cx + bw / 2 - 4} a4,4 0 0 1 4,4 V${y(0)} Z" fill="${color}"/>`;
      g += `<text x="${cx}" y="${y(v) + 15}" font-size="10.5" fill="#fff" font-weight="700" text-anchor="middle">${d(v)}</text><text x="${cx}" y="${H - 10}" font-size="10.5" fill="#64748b" text-anchor="middle">${lab}</text>`;
    });
    if (ref) g += `<line x1="${l}" x2="${W - r}" y1="${y(ref)}" y2="${y(ref)}" stroke="${COL.o}" stroke-width="2" stroke-dasharray="6 4"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block" direction="ltr">${g}</svg>`;
  }
  // A radar chart: one spoke per factor, rings at 20 % steps; the person filled, the others as outlines.
  function radar(labels, series) {
    const W = 470, H = 400, cx = W / 2, cy = H / 2 + 4, R = 125, n = labels.length;
    const pt = (j, v) => { const a = -Math.PI / 2 + (2 * Math.PI * j) / n; return [cx + Math.cos(a) * R * v / 100, cy + Math.sin(a) * R * v / 100]; };
    let g = "";
    for (const ring of [20, 40, 60, 80, 100]) {
      g += `<polygon points="${labels.map((_, j) => pt(j, ring).join(",")).join(" ")}" fill="none" stroke="#e2e8f0"/>`;
      g += `<text x="${cx + 3}" y="${pt(0, ring)[1] - 2}" font-size="9" fill="#94a3b8">${d(ring)}</text>`;
    }
    labels.forEach((lab, j) => {
      const [x, y] = pt(j, 100), [lx, ly] = pt(j, 118);
      g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#e2e8f0"/>`;
      const anchor = Math.abs(lx - cx) < 8 ? "middle" : lx > cx ? "start" : "end";
      g += `<text x="${lx}" y="${ly + 4}" font-size="11" fill="#475569" text-anchor="${anchor}">${lab}</text>`;
    });
    const main = series[0][0];
    [...series].reverse().forEach(([k, vals]) => {
      const pts = vals.map((v, j) => pt(j, v).join(",")).join(" ");
      g += `<polygon points="${pts}" fill="${k === main ? COL[k] : "none"}" fill-opacity="${k === main ? 0.18 : 0}" stroke="${COL[k]}" stroke-width="2" stroke-linejoin="round"/>`;
      if (k === main) g += vals.map((v, j) => { const [x, y] = pt(j, v); return `<circle cx="${x}" cy="${y}" r="3.5" fill="${COL[k]}" stroke="#fff" stroke-width="1.5"/>`; }).join("");
    });
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block" direction="ltr">${g}</svg>`;
  }
  const EFF_SHORT = fa ? ["نظم", "مدیریت زمان", "قوانین", "تعادل رفتاری", "وفاداری", "همکاری گروهی", "تمرکز و دقت", "وظیفه‌شناسی", "سرعت عمل", "خلاقیت", "رضایت", "آموزش‌پذیری"]
    : ["Discipline", "Time", "Rules", "Behaviour", "Loyalty", "Teamwork", "Focus", "Conscientiousness", "Speed", "Creativity", "Satisfaction", "Learning"];
  const EFC_SHORT = fa ? ["تحقق نتیجه", "انتظارات کلیدی", "تأثیرگذاری", "کیفیت نتیجه"] : ["Achieving results", "Key expectations", "Impact", "Quality of results"];
  const RAD_EFF = { p: [80, 80, 80, 60, 80, 80, 60, 80, 60, 80, 80, 80], d: [74, 70, 72, 68, 76, 82, 70, 77, 72, 65, 75, 73], o: [78, 72, 75, 70, 77, 80, 73, 74, 74, 68, 77, 75] };
  const RAD_EFC = { p: [80, 100, 60, 80], d: [72, 75, 66, 73], o: [76, 73, 69, 75] };
  const hgroups = (rows, keys) => rows.map(([lab, vals]) => `<div class="hb"><span>${lab}</span><div class="hbars">${keys.map((k, i) =>
    `<div class="hrow"><div class="hbar" style="width:${vals[i] * 0.85}%;background:${COL[k]}"></div><span class="hval">${d(vals[i])}٪</span></div>`).join("")}</div></div>`).join("");
  const kpis = (items) => `<div class="kpis">${items.map(([a, b, c]) => `<div class="kpi"><span>${a}</span><b>${b}</b>${c ? `<small>${c}</small>` : ""}</div>`).join("")}</div>`;
  const card = (title, body, cls = "") => `<div class="card ${cls}"><h2>${title}</h2>${body}</div>`;
  const head = (tab, filters) => `<div class="row between"><h1>${L("Reports", "گزارش‌ها")}</h1>
    <div class="tabs">${[L("Organization", "سازمان"), L("Department", "واحد"), L("Person", "فرد")].map((x, i) => `<span class="${i === tab ? "on" : ""}">${x}</span>`).join("")}</div></div>
    <div class="filters">${filters.map(([lab, v]) => `<div><label>${lab}</label><div class="in sel">${v}</div></div>`).join("")}
    <span class="btn pdf" style="margin-inline-start:auto;align-self:flex-end">${L("Download PDF", "دریافت PDF")}</span></div>`;
  const periodF = [L("Period", "دوره"), L("1405 first half", "نیم‌سال اول ۱۴۰۵")];
  const FACT = fa ? ["نظم و انضباط", "مدیریت زمان", "همکاری گروهی", "وظیفه‌شناسی", "تحقق نتیجه", "تحقق انتظارات کلیدی", "تأثیرگذاری", "کیفیت نتیجه"]
    : ["Order and discipline", "Time management", "Teamwork", "Conscientiousness", "Achieving results", "Key expectations", "Impact", "Quality of results"];
  const ORGF = [78, 72, 80, 74, 76, 73, 69, 75], DEPF = [74, 70, 82, 77, 72, 75, 66, 73], PERF = [80, 80, 100, 80, 80, 100, 60, 80];
  const bands = ["<50", "50–60", "60–70", "70–80", "80–90", "90–100"].map((x) => d(x));

  screens["8-report-org"] = shell("reports", head(0, [periodF]) +
    kpis([[L("Average total", "میانگین امتیاز کل"), pct(74)], [L("Efficiency", "کارایی"), pct(75)], [L("Effectiveness", "اثربخشی"), pct(73)], [L("People evaluated", "ارزیابی‌شدگان"), d(40)], [L("Under 50 %", "زیر ۵۰٪"), d(2), L("2 periods in a row: 1", "دو دوره پیاپی: ۱")]]) +
    `<div class="charts">${card(L("Organization average over the periods", "میانگین سازمان در دوره‌ها"), line([["o", [68, 70, 71, 73, 74]]]))}
    ${card(L("Departments compared", "مقایسه واحدها"), vbars([[L("Production", "تولید"), 72], [L("Sales", "فروش"), 78], [L("Admin", "اداری"), 70], [L("Quality", "کیفیت"), 75], [L("Finance", "مالی"), 69]], COL.d, 74) + `<div class="legend"><span><i style="background:${COL.d}"></i>${L("Department average", "میانگین واحد")}</span><span><i style="background:${COL.o}"></i>${L("Organization average (dashed)", "میانگین سازمان (خط‌چین)")}</span></div>`)}
    ${card(L("People by total score", "پراکندگی افراد بر اساس امتیاز کل"), vbars(bands.map((b, i) => [b, [5, 10, 22.5, 37.5, 20, 5][i]]), COL.o) + `<div class="legend">${L("Share of the 40 people evaluated, %", "سهم از ۴۰ نفر ارزیابی‌شده، درصد")}</div>`)}
    ${card(L("Average per factor (% of the weight earned)", "میانگین هر شاخص (درصد وزن کسب‌شده)"), hgroups(FACT.map((f, i) => [f, [ORGF[i]]]), ["o"]))}</div>`);

  screens["8-report-dept"] = shell("reports", head(1, [periodF, [L("Department", "واحد"), L("Production", "تولید")]]) +
    kpis([[L("Department average", "میانگین واحد"), pct(72), L("Organization 74 %", "سازمان ۷۴٪")], [L("Efficiency", "کارایی"), pct(73)], [L("Effectiveness", "اثربخشی"), pct(71)], [L("People evaluated", "ارزیابی‌شدگان"), d(12)], [L("Rank among departments", "رتبه بین واحدها"), `${d(3)} ${L("of", "از")} ${d(5)}`]]) +
    `<div class="charts">${card(L("Department and organization over the periods", "واحد و سازمان در دوره‌ها"), line([["d", [66, 69, 70, 71, 72]], ["o", [68, 70, 71, 73, 74]]]) + legend(["d", "o"]))}
    ${card(L("People in the department", "افراد واحد"), [[P(2), 80], [fa ? "کیان راد" : "Kian Rad", 78], [fa ? "مهسا نیک" : "Mahsa Nik", 76], [fa ? "پویا سهند" : "Pouya Sahand", 73], [fa ? "نگار آذر" : "Negar Azar", 69], [fa ? "بهرام کیا" : "Bahram Kia", 61], [fa ? "ژیلا مهر" : "Zhila Mehr", 47]]
      .map(([n, v], i) => `<div class="rk"><span>${d(i + 1)}</span><span>${n}</span><div class="track"><div class="bar" style="width:${v}%${v < 50 ? ";background:#94a3b8" : ""}"></div><div class="avg" style="inset-inline-start:72%"></div></div><span>${d(v)}٪</span></div>`).join("") +
      `<div class="legend"><span><i style="background:${COL.p}"></i>${L("Person", "فرد")}</span><span><i style="background:${COL.d}"></i>${L("Department average (dashed)", "میانگین واحد (خط‌چین)")}</span><span><i style="background:#94a3b8"></i>${L("Under 50 %", "زیر ۵۰٪")}</span></div>`)}
    ${card(L("Factors: department and organization", "شاخص‌ها: واحد و سازمان"), hgroups(FACT.map((f, i) => [f, [DEPF[i], ORGF[i]]]), ["d", "o"]) + legend(["d", "o"]))}
    ${card(L("People by total score", "پراکندگی افراد بر اساس امتیاز کل"), vbars(bands.map((b, i) => [b, [8, 8, 25, 42, 17, 0][i]]), COL.d) + `<div class="legend">${L("Share of the 12 people evaluated, %", "سهم از ۱۲ نفر ارزیابی‌شده، درصد")}</div>`)}
    ${card(L("Efficiency: the 12 factors", "کارایی: ۱۲ شاخص"), radar(EFF_SHORT, [["d", RAD_EFF.d], ["o", RAD_EFF.o]]) + legend(["d", "o"]))}
    ${card(L("Effectiveness: the 4 factors", "اثربخشی: ۴ شاخص"), radar(EFC_SHORT, [["d", RAD_EFC.d], ["o", RAD_EFC.o]]) + legend(["d", "o"]))}</div>`);

  screens["8-report-person"] = shell("reports", head(2, [periodF, [L("Person", "فرد"), P(2)]]) +
    kpis([[L("Total score", "امتیاز کل"), pct(77.5), L("+4 since the last period", "۴+ نسبت به دوره قبل")], [L("Efficiency", "کارایی"), of(45, 60)], [L("Effectiveness", "اثربخشی"), of(32, 40)],
      [L("Rank in the department", "رتبه در واحد"), `${d(1)} ${L("of", "از")} ${d(12)}`], [L("Rank in the organization", "رتبه در سازمان"), `${d(6)} ${L("of", "از")} ${d(40)}`]]) +
    `<div class="charts">${card(L("Person, department and organization over the periods", "فرد، واحد و سازمان در دوره‌ها"), line([["p", [66, 70, 72, 73.5, 77.5]], ["d", [66, 69, 70, 71, 72]], ["o", [68, 70, 71, 73, 74]]]) + legend(["p", "d", "o"]))}
    <div class="card"><h2>${L("Results per period", "نتایج هر دوره")}</h2><table><tr><th>${L("Period", "دوره")}</th><th>${L("Efficiency", "کارایی")}</th><th>${L("Effectiveness", "اثربخشی")}</th><th>${L("Total", "کل")}</th><th>${L("Department", "واحد")}</th><th>${L("Organization", "سازمان")}</th></tr>
    ${[[39, 26.4, 66, 66, 68], [42, 28, 70, 69, 70], [43, 28.8, 72, 70, 71], [44, 29.6, 73.5, 71, 73], [45, 32, 77.5, 72, 74]].map(([e, f, t, dv, o], i) =>
      `<tr><td>${PER[i]}</td><td>${of(e, 60)}</td><td>${of(f, 40)}</td><td><b>${pct(t)}</b></td><td>${pct(dv)}</td><td>${pct(o)}</td></tr>`).join("")}</table></div>
    ${card(L("Efficiency: the 12 factors", "کارایی: ۱۲ شاخص"), radar(EFF_SHORT, [["p", RAD_EFF.p], ["d", RAD_EFF.d], ["o", RAD_EFF.o]]) + legend(["p", "d", "o"]))}
    ${card(L("Effectiveness: the 4 factors", "اثربخشی: ۴ شاخص"), radar(EFC_SHORT, [["p", RAD_EFC.p], ["d", RAD_EFC.d], ["o", RAD_EFC.o]]) + legend(["p", "d", "o"]))}
    ${card(L("Factors: person, department and organization", "شاخص‌ها: فرد، واحد و سازمان"), `<div class="cols2">${hgroups(FACT.map((f, i) => [f, [PERF[i], DEPF[i], ORGF[i]]]), ["p", "d", "o"])}</div>` + legend(["p", "d", "o"]), "wide")}</div>`, { who: L("Mina Tavana", "مریم توانا") });
  for (const k of ["8-report-org", "8-report-dept", "8-report-person"]) screens[k] = withInfo(screens[k]);
  return screens;

  /** The suggested pricing page: sizes by staff count, yearly prices, shown for one evaluation a year. */
  function pricing() {
    const money = (usd, rial) => (fa ? `${d(rial.toLocaleString("en-US")).replace(/,/g, "٬")} <small>تومان</small>` : `$${usd}`);
    const tiers = [
      [L("1–50 staff", "۱ تا ۵۰ نفر"), "490", 25000000, L("$9.80", "۵۰۰٬۰۰۰ تومان"), L("at 50 staff", "در ۵۰ نفر")],
      [L("51–100 staff", "۵۱ تا ۱۰۰ نفر"), "880", 45000000, L("$8.80", "۴۵۰٬۰۰۰ تومان"), L("at 100 staff", "در ۱۰۰ نفر")],
      [L("101–150 staff", "۱۰۱ تا ۱۵۰ نفر"), "1,270", 65000000, L("$8.47", "۴۳۳٬۰۰۰ تومان"), L("at 150 staff", "در ۱۵۰ نفر")],
      [L("151–250 staff", "۱۵۱ تا ۲۵۰ نفر"), "1,860", 95000000, L("$7.44", "۳۸۰٬۰۰۰ تومان"), L("at 250 staff", "در ۲۵۰ نفر")],
    ];
    const check = `<span style="color:#1488f2;font-weight:900">✓</span>`;
    const card = ([size, usd, rial, per, at], i) => `
      <div class="pc${i === 1 ? " feat" : ""}">${i === 1 ? `<span class="tag">${L("MOST CHOSEN", "پرانتخاب‌ترین")}</span>` : ""}
        <div class="sz">${size}</div>
        <div class="amt">${money(usd, rial)}</div><div class="per">${L("a year, before tax", "در سال، بدون مالیات")}</div>
        <span class="save">${L("−30% for the first year", "۳۰٪ تخفیف در سال اول")}</span>
        <ul><li>${check}${L("Every feature included", "همه امکانات")}</li><li>${check}${L("Unlimited sign-ins", "ورود نامحدود کاربران")}</li><li>${check}${L("1 evaluation a year", "۱ ارزیابی در سال")}</li></ul>
        <div class="pu">${L("About", "حدود")} <b>${per}</b> ${L("per person a year", "برای هر نفر در سال")} ${at}</div>
        <div class="cta">${L("Get started", "شروع کنید")}</div></div>`;
    return `<style>
      .pricing{padding:26px 34px 34px;background:#f8fafc}
      .ph{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
      .ph img{height:46px}
      .hero{text-align:center;margin:8px 0 18px}.hero h1{font-size:30px;color:#0b3d6b}.hero p{color:#64748b;margin:6px 0 12px;font-size:15px}
      .bdg{display:inline-block;border-radius:999px;padding:6px 12px;margin:0 4px;font-size:12px;font-weight:700;background:#eef6fe;color:#0d5ca8}
      .freq{display:flex;justify-content:center;margin:6px 0 22px}.freq div{display:inline-flex;border:1px solid #cbd5e1;border-radius:999px;background:#fff;padding:3px}
      .freq span{padding:7px 16px;border-radius:999px;font-weight:600;color:#475569}.freq .on{background:#1488f2;color:#fff}
      .cards{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;align-items:stretch}
      .pc{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:20px 16px;position:relative;display:flex;flex-direction:column}
      .pc.feat{border:2px solid #1488f2}.tag{position:absolute;top:-11px;left:50%;transform:translateX(-50%);background:#1488f2;color:#fff;font-size:10px;font-weight:800;padding:4px 10px;border-radius:999px;white-space:nowrap}
      .sz{font-weight:800;color:#0b3d6b;font-size:15px}.amt{font-size:28px;font-weight:800;color:#1e293b;margin-top:10px;white-space:nowrap}.amt small{font-size:13px;color:#64748b}
      .per{color:#64748b;font-size:12px}.save{display:inline-block;background:#e8f5ec;color:#2e7d4f;font-weight:700;font-size:11px;padding:4px 8px;border-radius:999px;margin:10px 0}
      .pc ul{list-style:none;padding:0;margin:0 0 12px;display:grid;gap:7px;font-size:12.5px}.pc li{display:flex;gap:7px}
      .pu{margin-top:auto;background:#f1f5f9;border-radius:8px;padding:8px 10px;font-size:11.5px;color:#475569}.pu b{color:#1e293b}
      .cta{margin-top:10px;text-align:center;font-weight:700;padding:9px;border-radius:8px;border:1.5px solid #0b3d6b;color:#0b3d6b;font-size:13px}
      .pc.feat .cta{background:#1488f2;border-color:#1488f2;color:#fff}
      .custom .amt{font-size:22px}
    </style>
    <div class="page pricing">
      <div class="ph"><img src="${homeLogo}" alt=""><span class="lang"><span class="${fa ? "on" : ""}">فا</span><span class="${fa ? "" : "on"}">EN</span></span></div>
      <div class="hero"><h1>${L("Simple pricing, sized to your company", "قیمت ساده، متناسب با اندازه سازمان شما")}</h1>
        <p>${L("Every feature in every plan. The price depends only on how many staff you evaluate, and how often.", "همه امکانات در همه طرح‌ها. قیمت فقط به تعداد پرسنل و دفعات ارزیابی بستگی دارد.")}</p>
        <span class="bdg">${L("Launch price −30% for the first year", "قیمت آغازین: ۳۰٪ تخفیف در سال اول")}</span><span class="bdg">${L("Paid once a year · tax added", "پرداخت سالی یک بار · مالیات اضافه می‌شود")}</span></div>
      <div class="freq"><div><span class="on">${L("Once a year", "سالی یک بار")}</span><span>${L("Every 6 months", "هر ۶ ماه")}</span><span>${L("Every 3 months", "هر ۳ ماه (فصلی)")}</span><span>${L("Every month", "ماهانه")}</span></div></div>
      <div class="cards">${tiers.map(card).join("")}
        <div class="pc"><div class="sz">${L("251 staff or more", "۲۵۱ نفر و بیشتر")}</div>
        <div class="amt">${money("2,550", 130000000)}</div><div class="per">${L("a year, before tax", "در سال، بدون مالیات")}</div>
        <span class="save">${L("−30% for the first year", "۳۰٪ تخفیف در سال اول")}</span>
        <ul><li>${check}${L("Every feature included", "همه امکانات")}</li><li>${check}${L("Unlimited sign-ins", "ورود نامحدود کاربران")}</li><li>${check}${L("Help with setup and import", "کمک در راه‌اندازی و ورود اطلاعات")}</li></ul>
        <div class="pu">${L("About", "حدود")} <b>${L("$5.10", "۲۶۰٬۰۰۰ تومان")}</b> ${L("per person a year", "برای هر نفر در سال")} ${L("at 500 staff", "در ۵۰۰ نفر")}</div>
        <div class="cta">${L("Get started", "شروع کنید")}</div></div></div>
    </div>`;
  }
}

const browser = await chromium.launch();
for (const lang of ["en", "fa"]) {
  const out = join(repo, "docs", "screens", lang);
  mkdirSync(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.5 });
  for (const [name, body] of Object.entries(make(lang))) {
    await page.setContent(`<!doctype html><html lang="${lang}" dir="${lang === "fa" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    // Only as tall as the page or the popup needs.
    await page.setViewportSize({ width: 1280, height: 400 });
    const h = await page.evaluate(() => Math.ceil(Math.max(Math.max(document.querySelector(".page").getBoundingClientRect().bottom, document.querySelector(".dock")?.getBoundingClientRect().bottom ?? 0) + 20,
      (document.querySelector(".modal")?.getBoundingClientRect().bottom ?? 0) + 40)));
    await page.setViewportSize({ width: 1280, height: h });
    await page.screenshot({ path: join(out, `${name}.png`) });
  }
  await page.close();
}
await browser.close();
console.log("written to docs/screens/en and docs/screens/fa");
