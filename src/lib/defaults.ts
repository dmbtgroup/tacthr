/**
 * Default factors for a new company, from specification v1.1. Mode B locks their titles; mode A starts
 * from copies the company can rename or remove. Each period keeps its own copy.
 */

/** HR-WI-01 table 1: the 12 efficiency factors of the current method (weights total 60). */
export const CURRENT_FACTORS: { name: string; description: string; weight: number }[] = [
  { name: "نظم و انضباط", description: "رعایت 5S، رعایت نظم و انضباط و پاکیزگی محیط کار و وسایل مورد استفاده", weight: 3 },
  { name: "مدیریت زمان", description: "وقت‌شناسی، ارزش نهادن به وقت خود و دیگران، رعایت مدت زمان ناهار و استراحت", weight: 3 },
  { name: "رعایت قوانین و مقررات", description: "آگاهی از مقررات و قوانین سازمان، الزام به مصوبات مدیریت", weight: 7 },
  { name: "تعادل رفتاری", description: "حسن خلق و رفتار پسندیده، دوری از تنش و حاشیه، کنترل احساسات و خشم", weight: 5 },
  {
    name: "همدلی و وفاداری به سازمان و تعهد سازمانی",
    description: "وفاداری و پایبندی به حضور بلندمدت در سازمان، تعهد به اهداف سازمان، تلاش ویژه جهت گذراندن بحران‌های سازمان",
    weight: 8,
  },
  { name: "همکاری گروهی", description: "مشارکت در کارهای تیمی، دارا بودن روحیه تعامل و همکاری با دیگران", weight: 5 },
  { name: "تمرکز و دقت", description: "توجه به جزئیات، عدم فراموشی، حفظ توجه و تمرکز خود و دیگران در حین کار", weight: 3 },
  {
    name: "وظیفه‌شناسی، مسئولیت‌پذیری و پیگیری امور محوله",
    description: "قبول مسئولیت و پایبندی به آن، عدم نیاز به یادآوری، پیگیر و خودکار بودن",
    weight: 9,
  },
  { name: "سرعت عمل (راندمان)", description: "تناسب حجم کار با زمان صرف‌شده، خودداری از طفره رفتن", weight: 7 },
  { name: "خلاقیت و ابتکار و مشارکت در نظام پیشنهادات", description: "ارائه نظرات و پیشنهادات سازنده و مفید و نوآورانه", weight: 1 },
  { name: "رضایت مراجعین و همکاران", description: "برخورد مناسب و برانگیختن احساس خوب در افراد مقابل", weight: 3 },
  {
    name: "آموزش‌پذیری و آموزش به دیگران",
    description: "اشتیاق برای آموزش و راهنمایی همکاران و انگیزه جهت رشد و یادگیری",
    weight: 6,
  },
];

/** Specification section 3-2: the 4 standard effectiveness factors (mode B). */
export const STANDARD_EFFECTIVENESS: { name: string; description: string; weight: number }[] = [
  { name: "تحقق نتیجه", description: "میزان دستیابی فرد به اهداف و خروجی‌های مورد انتظار", weight: 10 },
  { name: "تحقق انتظارات کلیدی", description: "میزان برآورده‌سازی انتظارات کلیدی تعریف‌شده برای نقش", weight: 10 },
  { name: "تأثیرگذاری", description: "میزان اثرگذاری عملکرد فرد بر فرآیندها، تیم یا اهداف کلان", weight: 10 },
  { name: "کیفیت نتیجه", description: "سطح دقت، استاندارد و کیفیت خروجی‌های تحویل‌شده", weight: 10 },
];

/** The standard factors in English, shown on English screens for the locked titles of mode B. */
const ENGLISH: Record<string, [string, string]> = {
  "نظم و انضباط": ["Order and discipline", "Following 5S; order, discipline and cleanliness of the workplace and equipment"],
  "مدیریت زمان": ["Time management", "Punctuality; valuing one's own and others' time; keeping to lunch and break times"],
  "رعایت قوانین و مقررات": ["Following rules and regulations", "Knowing the organization's rules and keeping to management's decisions"],
  "تعادل رفتاری": ["Behavioural balance", "Good manners and conduct; avoiding tension and side issues; controlling emotions and anger"],
  "همدلی و وفاداری به سازمان و تعهد سازمانی": [
    "Loyalty and commitment to the organization",
    "Loyalty and long-term presence; commitment to goals; extra effort in crises; caring for the organization and colleagues",
  ],
  "همکاری گروهی": ["Teamwork", "Taking part in teamwork; a spirit of interaction and cooperation"],
  "تمرکز و دقت": ["Focus and accuracy", "Attention to detail; not forgetting; keeping one's own and others' focus at work"],
  "وظیفه‌شناسی، مسئولیت‌پذیری و پیگیری امور محوله": [
    "Conscientiousness and follow-through",
    "Accepting and keeping to responsibility; needing no reminders; following through on one's own",
  ],
  "سرعت عمل (راندمان)": ["Speed of work (output)", "Workload in proportion to time spent; not procrastinating"],
  "خلاقیت و ابتکار و مشارکت در نظام پیشنهادات": ["Creativity and suggestions", "Constructive, useful and innovative ideas and suggestions"],
  "رضایت مراجعین و همکاران": ["Satisfaction of clients and colleagues", "Treating others well and leaving them with a good feeling"],
  "آموزش‌پذیری و آموزش به دیگران": ["Learning and teaching others", "Eagerness to teach and guide colleagues; drive to grow and learn"],
  "تحقق نتیجه": ["Achieving results", "How far the person reaches the expected goals and outputs"],
  "تحقق انتظارات کلیدی": ["Meeting key expectations", "How far the key expectations defined for the role are met"],
  "تأثیرگذاری": ["Impact", "How much the person's work affects processes, the team or broader goals"],
  "کیفیت نتیجه": ["Quality of results", "The accuracy, standard and quality of what is delivered"],
};

/** A factor's title and description in the screen's language: the standard ones have English too. */
export function factorText(lang: string, f: { name: string; description?: string | null }) {
  const en = lang === "en" ? ENGLISH[f.name] : undefined;
  return { name: en ? en[0] : f.name, description: en ? en[1] : (f.description ?? null) };
}
