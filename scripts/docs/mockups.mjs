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
.shell{display:flex;min-height:100vh}
.side{width:210px;background:#3a3d42;color:#e2e8f0;flex-shrink:0;display:flex;flex-direction:column}
.side .brand{padding:16px 18px;border-bottom:1px solid rgba(255,255,255,.1);color:#fff;font-weight:700;font-size:15px}
.side .item{display:flex;align-items:center;gap:10px;padding:9px 18px}
.side .item.on{background:#1488f2;color:#fff;font-weight:600}
.main{flex:1;min-width:0;display:flex;flex-direction:column}
.top{background:#fff;border-bottom:1px solid #e2e8f0;padding:10px 22px;display:flex;justify-content:flex-end;align-items:center;gap:12px;color:#64748b}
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
.overlay{position:fixed;inset:0;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding-top:40px}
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
    ["reports", L("Reports", "گزارش‌ها")], ["factors", L("Factors", "شاخص‌ها")], ["users", L("Users", "کاربران")], ["settings", L("Efficiency split", "نسبت کارایی و اثربخشی")],
  ];
  const shell = (on, body, { menu = menuHR, brand = L("Sample Company", "شرکت نمونه"), who = user } = {}) => `
    <div class="shell"><nav class="side"><div class="brand">${brand}</div>
      ${menu.map(([k, t]) => `<div class="item${k === on ? " on" : ""}">${icon(k)}${t}</div>`).join("")}</nav>
    <div class="main"><div class="top"><span>${who}</span><span class="lang"><span class="${fa ? "on" : ""}">فا</span><span class="${fa ? "" : "on"}">EN</span></span></div>
    <div class="page">${body}</div></div></div>`;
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
  const SCALE = fa
    ? [["۱", "محقق نشده"], ["۲", "ضعیف"], ["۳", "قابل قبول"], ["۴", "خوب"], ["۵", "خیلی خوب"]]
    : [["1", "Not achieved"], ["2", "Weak"], ["3", "Acceptable"], ["4", "Good"], ["5", "Excellent"]];
  const scale = (pick) => `<div class="scale">${SCALE.map(([n, t], i) => `<div class="opt${i + 1 === pick ? " on" : ""}"><b>${n}</b><span>${t}</span></div>`).join("")}</div>`;

  const half = L("1405 first half", "نیم‌سال اول ۱۴۰۵");
  const screens = {
    "1-company": shell("platform", `<h1>${L("Companies", "شرکت‌ها")}</h1><div class="sub">&nbsp;</div><div class="card" style="height:300px"></div>` +
      modal(L("New company", "شرکت جدید"), `
        <div class="grid g2">${field(L("Company name", "نام شرکت"), L("Sample Company", "شرکت نمونه"), { req: true })}${field(L("Sign-in address", "نشانی ورود"), "sample", { req: true })}
        ${field(L("Evaluation mode", "حالت ارزیابی"), L("B: standard factors", "ب: شاخص‌های استاندارد"), { req: true, sel: true })}${field(L("Evaluation frequency", "دفعات ارزیابی"), L("Every 6 months", "هر ۶ ماه"), { req: true, sel: true })}
        ${field(L("Allowed active staff", "تعداد نیروی انسانی مجاز"), d(50), { req: true })}
        <div><label>${L("Languages", "زبان‌ها")} ${R}</label><div class="row" style="gap:18px">${check("فارسی", true)}${check("English", true)}</div></div></div>
        <div class="sec">${L("First user (HR)", "نخستین کاربر (منابع انسانی)")}</div>
        <div class="grid g3">${field(L("Name", "نام"), user, { req: true })}${field(L("Email", "ایمیل"), "hr@sample.example", { req: true })}${field(L("Password", "رمز عبور"), "••••••••", { req: true })}</div>`,
        L("Create company", "ایجاد شرکت")), { menu: [["platform", L("Companies", "شرکت‌ها")]], brand: L("System administration", "مدیریت سیستم"), who: L("Administrator", "مدیر سیستم") }),
    "2-settings": shell("settings", `<h1>${L("Efficiency / effectiveness split", "تعیین نسبت کارایی به اثربخشی")}</h1><div class="sub">&nbsp;</div><div class="card" style="max-width:760px">
      <div class="grid g2">${field(L("Company name", "نام شرکت"), L("Sample Company", "شرکت نمونه"), { locked: true })}
      <div><label>${L("Efficiency / effectiveness split", "نسبت کارایی / اثربخشی")} ${R}</label><div class="row"><div class="in w">${d(50)}</div>/<div class="in w">${d(50)}</div></div></div>
      ${field(L("Evaluation frequency", "دفعات ارزیابی"), L("Every 6 months", "هر ۶ ماه"), { locked: true })}
      <div><label>${L("Languages", "زبان‌ها")} ${R}</label><div class="row" style="gap:18px">${check("فارسی", true)}${check("English", true)}</div></div></div>
      <div class="row end" style="margin-top:16px"><span class="btn p">${L("Save", "ذخیره")}</span></div></div>`),
    "3-staff": shell("staff", staffList(people) + modal(L("Edit person", "ویرایش فرد"), `
      <div class="sec" style="margin-top:0">${L("Personal details", "اطلاعات شخصی")}</div>
      <div class="grid g4">${field(L("First name", "نام"), fa ? "سارا" : "Sara", { req: true })}${field(L("Last name", "نام خانوادگی"), fa ? "امینی" : "Amini", { req: true })}${field(L("Father's name", "نام پدر"), fa ? "کامران" : "Kamran")}${field(L("National ID", "کد ملی"), d("0012345679"))}
      ${field(L("ID card number", "شماره شناسنامه"), d("4521"))}${field(L("Date of birth", "تاریخ تولد"), fa ? "۱۳۷۰/۰۴/۱۲" : "1991-07-03")}${field(L("Marital status", "وضعیت تأهل"), L("Married", "متأهل"), { sel: true })}${field(L("Phone", "شماره تماس"), d("555-0134"))}
      ${field(L("Email", "ایمیل"), "sara.amini@sample.example", { req: true })}${field(L("Home address", "آدرس منزل"), L("12 Sample St., Sample City", "شهر نمونه، خیابان نمونه، پلاک ۱۲"), { cls: "" })}</div>
      <div class="sec">${L("Job", "شغل")}</div>
      <div class="grid g4">${field(L("Personnel no.", "شماره پرسنلی"), d("1003"), { req: true })}${field(L("Job title", "سمت"), people[2][2], { req: true })}${field(L("Department", "واحد"), people[2][3], { req: true, sel: true })}${field(L("Start date", "تاریخ شروع به کار"), fa ? "۱۴۰۱/۰۲/۱۵" : "2022-05-05", { req: true })}
      ${field(L("Education level", "مدرک تحصیلی"), L("Bachelor's", "کارشناسی"), { sel: true })}${field(L("Prior experience (years)", "سابقه کار مرتبط قبلی (سال)"), d(4))}${field(L("Field of study", "رشته تحصیلی"), L("Industrial engineering", "مهندسی صنایع"))}<div><label>&nbsp;</label><div class="row" style="gap:24px">${check(L("Full-time", "تمام‌وقت") + " " + R, true)}${check(L("Active", "فعال"), true)}</div></div></div>
      <div class="sec">${L("Scorers", "امتیازدهندگان")}</div>
      <div class="grid g3">${field(L("Supervisor", "سرپرست"), P(1), { req: true, sel: true })}${field(L("Second scorer", "امتیازدهنده دوم"), P(4), { locked: true })}${field(L("Third scorer", "امتیازدهنده سوم"), L("None", "ندارد"), { locked: true, ph: true })}</div>`,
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
    "5-factors-a": shell("factors", `<div class="row between"><div><h1>${L("Factors", "شاخص‌ها")}</h1><div class="sub">${L("Mode A: the organization's own factors", "حالت الف: شاخص‌های اختصاصی سازمان")}</div></div><span class="btn p">${L("Save", "ذخیره")}</span></div>
      ${[[L("Efficiency factors", "شاخص‌های کارایی"), EFF.slice(0, 4)], [L("Effectiveness factors", "شاخص‌های اثربخشی"), EFC]].map(([t, rows]) => `<div class="card"><div class="row between"><h2>${t}</h2><span class="btn">+ ${L("Add a factor", "افزودن شاخص")}</span></div>
      <table><tr><th>${L("Factor", "شاخص")} ${R}</th><th>${L("Description", "شرح")}</th><th style="width:90px">${L("Weight", "وزن")} ${R}</th><th style="width:30px"></th></tr>
      ${rows.map(([n, ds, w]) => `<tr><td><div class="in">${n}</div></td><td><div class="in">${ds}</div></td><td><div class="in w">${d(w)}</div></td><td>${bin}</td></tr>`).join("")}
      <tr><td><b>${L("Total", "جمع")}</b></td><td></td><td style="text-align:center"><b>${d(rows.reduce((a, r) => a + r[2], 0))}</b></td><td></td></tr></table></div>`).join("")}
      <div class="card"><label>${L("Efficiency / effectiveness split", "نسبت کارایی / اثربخشی")}</label><div class="row"><div class="in w locked">${d(50)}</div>/<div class="in w locked">${d(50)}</div></div></div>`),
    "5-factors-b": shell("factors", `<div class="row between"><div><h1>${L("Factors", "شاخص‌ها")}</h1><div class="sub">${L("Mode B: the standard factors", "حالت ب: شاخص‌های استاندارد")}</div></div><div class="row"><span class="btn">${L("Restore defaults", "بازگرداندن پیش‌فرض‌ها")}</span><span class="btn p">${L("Save", "ذخیره")}</span></div></div>
      <div class="grid g2" style="align-items:start"><div class="card"><h2>${L("The 12 efficiency factors", "۱۲ شاخص کارایی")}</h2><table><tr><th>${L("Factor", "شاخص")}</th><th style="width:80px">${L("Weight", "وزن")} ${R}</th></tr>
      ${EFF.map(([n, , w]) => `<tr><td><span class="row" style="gap:6px">${lock}${n}</span></td><td><div class="in w">${d(w)}</div></td></tr>`).join("")}
      <tr><td><b>${L("Total", "جمع")}</b></td><td style="text-align:center"><b>${d(60)}</b></td></tr></table></div>
      <div><div class="card"><h2>${L("The 4 effectiveness factors", "۴ شاخص اثربخشی")}</h2><table><tr><th>${L("Factor", "شاخص")}</th><th style="width:80px">${L("Weight", "وزن")} ${R}</th></tr>
      ${EFC.map(([n, , w]) => `<tr><td><span class="row" style="gap:6px">${lock}${n}</span></td><td><div class="in w">${d(w)}</div></td></tr>`).join("")}
      <tr><td><b>${L("Total", "جمع")}</b></td><td style="text-align:center"><b>${d(40)}</b></td></tr></table></div>
      <div class="card"><label>${L("Efficiency / effectiveness split", "نسبت کارایی / اثربخشی")}</label><div class="row"><div class="in w locked">${d(50)}</div>/<div class="in w locked">${d(50)}</div></div></div></div></div>`),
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
    .replace(/(<div class="card"[^>]*>(?:<div class="row between">)?<h2>[^<]*)<\/h2>/g, `$1${info}</h2>`)
    .replace(/(<div class="sec"[^>]*>[^<]*)<\/div>/g, `$1${info}</div>`)
    .replace(/(<div class="head"><b>[^<]*)<\/b>/g, `$1${info}</b>`);
  for (const k of Object.keys(screens)) if (k !== "7-pricing") screens[k] = withInfo(screens[k]);
  screens["0-help"] = screens["5-factors-b"].replace('<div class="page">', `<div class="page" style="position:relative">
    <div class="pop" style="top:72px;inset-inline-start:150px"><div class="head"><b>${L("Factors", "شاخص‌ها")}</b><span class="x">×</span></div>
    <p>${L("What people are scored on: the 12 standard efficiency factors and the 4 effectiveness factors. Their titles are fixed; give each a weight, or 0 to leave it out. The total of the weights is shown under each list.",
      "معیارهایی که افراد بر اساس آن امتیاز می‌گیرند: ۱۲ شاخص استاندارد کارایی و ۴ شاخص اثربخشی. عنوان‌ها ثابت است؛ به هر شاخص وزن بدهید یا برای کنار گذاشتن آن صفر بگذارید. جمع وزن‌ها زیر هر فهرست نمایش داده می‌شود.")}</p></div>`);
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
    const h = await page.evaluate(() => Math.ceil(Math.max(document.querySelector(".page").getBoundingClientRect().bottom + 20,
      (document.querySelector(".modal")?.getBoundingClientRect().bottom ?? 0) + 40)));
    await page.setViewportSize({ width: 1280, height: h });
    await page.screenshot({ path: join(out, `${name}.png`) });
  }
  await page.close();
}
await browser.close();
console.log("written to docs/screens/en and docs/screens/fa");
