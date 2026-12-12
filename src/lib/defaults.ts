/**
 * Default factors for a new company, from specification v1.1. Mode B locks their titles; mode A starts
 * from copies the company can rename or remove. Each period keeps its own copy.
 */

/** HR-WI-01 table 1: the 12 efficiency factors of the current method (weights total 60). */
export const CURRENT_FACTORS: { name: string; description: string; weight: number }[] = [
  { name: "Order and discipline", description: "Following 5S; order, discipline and cleanliness of the workplace and equipment", weight: 3 },
  { name: "Time management", description: "Punctuality; valuing one's own and others' time; keeping to lunch and break times", weight: 3 },
  { name: "Following rules and regulations", description: "Knowing the organization's rules and keeping to management's decisions", weight: 7 },
  { name: "Behavioural balance", description: "Good manners and conduct; avoiding tension and side issues; controlling emotions and anger", weight: 5 },
  {
    name: "Loyalty and commitment to the organization",
    description: "Loyalty and long-term presence; commitment to goals; extra effort in crises; caring for the organization and colleagues",
    weight: 8,
  },
  { name: "Teamwork", description: "Taking part in teamwork; a spirit of interaction and cooperation", weight: 5 },
  { name: "Focus and accuracy", description: "Attention to detail; not forgetting; keeping one's own and others' focus at work", weight: 3 },
  {
    name: "Conscientiousness and follow-through",
    description: "Accepting and keeping to responsibility; needing no reminders; following through on one's own",
    weight: 9,
  },
  { name: "Speed of work (output)", description: "Workload in proportion to time spent; not procrastinating", weight: 7 },
  { name: "Creativity and suggestions", description: "Constructive, useful and innovative ideas and suggestions", weight: 1 },
  { name: "Satisfaction of clients and colleagues", description: "Treating others well and leaving them with a good feeling", weight: 3 },
  {
    name: "Learning and teaching others",
    description: "Eagerness to teach and guide colleagues; drive to grow and learn",
    weight: 6,
  },
];

/** Specification section 3-2: the 4 standard effectiveness factors (mode B). */
export const STANDARD_EFFECTIVENESS: { name: string; description: string; weight: number }[] = [
  { name: "Achieving results", description: "How far the person reaches the expected goals and outputs", weight: 10 },
  { name: "Meeting key expectations", description: "How far the key expectations defined for the role are met", weight: 10 },
  { name: "Impact", description: "How much the person's work affects processes, the team or broader goals", weight: 10 },
  { name: "Quality of results", description: "The accuracy, standard and quality of what is delivered", weight: 10 },
];

/**
 * The public demo company's own factors (mode A): made up, so the demo never shows the standard ones.
 * Weights are made up too.
 */
export const DEMO_FACTORS: { kind: "EFFICIENCY" | "EFFECTIVENESS"; name: string; description: string; weight: number }[] = [
  { kind: "EFFICIENCY", name: "Planning and organizing", description: "Plans the work ahead and does it in order", weight: 6 },
  { kind: "EFFICIENCY", name: "Communication", description: "Talks clearly and in good time with colleagues and clients", weight: 5 },
  { kind: "EFFICIENCY", name: "Initiative", description: "Moves work forward without reminders and makes suggestions", weight: 4 },
  { kind: "EFFICIENCY", name: "Problem solving", description: "Spots problems and finds practical solutions", weight: 6 },
  { kind: "EFFICIENCY", name: "Customer focus", description: "Puts the needs of internal and outside customers first", weight: 7 },
  { kind: "EFFICIENCY", name: "Reliability", description: "Keeps promises and commitments", weight: 8 },
  { kind: "EFFICIENCY", name: "Adaptability", description: "Copes with change and new tasks", weight: 4 },
  { kind: "EFFICIENCY", name: "Knowledge sharing", description: "Shares what they know with colleagues", weight: 3 },
  { kind: "EFFICIENCY", name: "Safety awareness", description: "Looks after their own and others' safety", weight: 2 },
  { kind: "EFFICIENCY", name: "Use of resources", description: "Uses time, materials and tools without waste", weight: 3 },
  { kind: "EFFICIENCY", name: "Professional conduct", description: "Respectful and professional with others", weight: 5 },
  { kind: "EFFICIENCY", name: "Self-development", description: "Makes time to learn and grow their skills", weight: 4 },
  { kind: "EFFECTIVENESS", name: "Goals met", description: "Reaches the goals set for the period", weight: 10 },
  { kind: "EFFECTIVENESS", name: "Quality of output", description: "Delivered work is accurate, with few errors", weight: 8 },
  { kind: "EFFECTIVENESS", name: "Timeliness", description: "Delivers work on time", weight: 6 },
  { kind: "EFFECTIVENESS", name: "Contribution to the team", description: "Helps the team and department succeed", weight: 6 },
];

/** Made-up factors the demo company's AI suggests, waiting for HR. */
export const DEMO_SUGGESTIONS: { kind: "EFFICIENCY" | "EFFECTIVENESS"; name: string; description: string; weight: number; reason: string }[] = [
  {
    kind: "EFFICIENCY",
    name: "Documenting work",
    description: "Writes down how tasks are done so others can carry them on",
    weight: 4,
    reason: "Several handovers last period were late because the steps weren't written down.",
  },
  {
    kind: "EFFICIENCY",
    name: "Working across departments",
    description: "Works smoothly with other departments on shared tasks",
    weight: 5,
    reason: "Most of this company's work passes between production and sales.",
  },
  {
    kind: "EFFECTIVENESS",
    name: "Process improvement",
    description: "Finds and puts in place better ways of working",
    weight: 5,
    reason: "Goals met and quality are scored, but lasting improvements aren't.",
  },
];

/** The built-in factors in French and Arabic: [title, description]. */
const TRANSLATED: Record<string, { fr: [string, string]; ar: [string, string] }> = {
  "Order and discipline": {
    fr: ["Ordre et discipline", "Respect des 5S ; ordre, discipline et propreté du poste de travail et du matériel"],
    ar: ["النظام والانضباط", "الالتزام بمنهجية 5S؛ النظام والانضباط ونظافة مكان العمل والأدوات"],
  },
  "Time management": {
    fr: ["Gestion du temps", "Ponctualité ; respect de son temps et de celui des autres ; respect des pauses et du déjeuner"],
    ar: ["إدارة الوقت", "الالتزام بالمواعيد؛ تقدير وقته ووقت الآخرين؛ احترام مدة الغداء والاستراحة"],
  },
  "Following rules and regulations": {
    fr: ["Respect des règles", "Connaître les règles de l'organisation et s'en tenir aux décisions de la direction"],
    ar: ["الالتزام بالقواعد والأنظمة", "معرفة أنظمة المؤسسة والتقيد بقرارات الإدارة"],
  },
  "Behavioural balance": {
    fr: ["Équilibre du comportement", "Courtoisie et bonne conduite ; éviter les tensions ; maîtriser ses émotions et sa colère"],
    ar: ["التوازن السلوكي", "حسن الخلق والسلوك؛ تجنب التوتر والجدل؛ ضبط الانفعالات والغضب"],
  },
  "Loyalty and commitment to the organization": {
    fr: ["Loyauté et engagement envers l'organisation", "Loyauté et présence durable ; engagement envers les objectifs ; effort supplémentaire en temps de crise ; souci de l'organisation et des collègues"],
    ar: ["الولاء والالتزام تجاه المؤسسة", "الولاء والبقاء طويل الأمد؛ الالتزام بالأهداف؛ بذل جهد إضافي في الأزمات؛ الحرص على المؤسسة والزملاء"],
  },
  "Teamwork": {
    fr: ["Travail d'équipe", "Participation au travail d'équipe ; esprit d'échange et de coopération"],
    ar: ["العمل الجماعي", "المشاركة في العمل الجماعي؛ روح التفاعل والتعاون"],
  },
  "Focus and accuracy": {
    fr: ["Concentration et précision", "Souci du détail ; ne rien oublier ; garder sa concentration et celle des autres au travail"],
    ar: ["التركيز والدقة", "الاهتمام بالتفاصيل؛ عدم النسيان؛ الحفاظ على تركيزه وتركيز الآخرين أثناء العمل"],
  },
  "Conscientiousness and follow-through": {
    fr: ["Conscience professionnelle et suivi", "Accepter ses responsabilités et s'y tenir ; ne pas avoir besoin de rappels ; assurer le suivi de soi-même"],
    ar: ["الشعور بالمسؤولية والمتابعة", "تحمل المسؤولية والالتزام بها؛ عدم الحاجة إلى تذكير؛ متابعة الأمور من تلقاء نفسه"],
  },
  "Speed of work (output)": {
    fr: ["Rapidité (rendement)", "Volume de travail proportionné au temps passé ; ne pas remettre à plus tard"],
    ar: ["سرعة الإنجاز (المردود)", "تناسب حجم العمل مع الوقت المستغرق؛ عدم المماطلة"],
  },
  "Creativity and suggestions": {
    fr: ["Créativité et suggestions", "Idées et suggestions constructives, utiles et innovantes"],
    ar: ["الإبداع والمقترحات", "تقديم أفكار ومقترحات بناءة ومفيدة ومبتكرة"],
  },
  "Satisfaction of clients and colleagues": {
    fr: ["Satisfaction des clients et des collègues", "Bien traiter les autres et leur laisser une bonne impression"],
    ar: ["رضا العملاء والزملاء", "حسن التعامل مع الآخرين وترك انطباع جيد لديهم"],
  },
  "Learning and teaching others": {
    fr: ["Apprendre et transmettre", "Envie de former et guider ses collègues ; volonté d'apprendre et de progresser"],
    ar: ["التعلم وتعليم الآخرين", "الحرص على تدريب الزملاء وتوجيههم؛ الدافع إلى النمو والتعلم"],
  },
  "Achieving results": {
    fr: ["Atteinte des résultats", "Dans quelle mesure la personne atteint les objectifs et livrables attendus"],
    ar: ["تحقيق النتائج", "مدى بلوغ الشخص الأهداف والمخرجات المتوقعة"],
  },
  "Meeting key expectations": {
    fr: ["Réponse aux attentes clés", "Dans quelle mesure les attentes clés définies pour le poste sont satisfaites"],
    ar: ["تلبية التوقعات الرئيسية", "مدى تلبية التوقعات الرئيسية المحددة للدور"],
  },
  "Impact": {
    fr: ["Impact", "L'effet du travail de la personne sur les processus, l'équipe ou les objectifs généraux"],
    ar: ["الأثر", "مدى تأثير عمل الشخص في العمليات أو الفريق أو الأهداف العامة"],
  },
  "Quality of results": {
    fr: ["Qualité des résultats", "La précision, le niveau et la qualité de ce qui est livré"],
    ar: ["جودة النتائج", "دقة ما يتم تسليمه ومستواه وجودته"],
  },
  "Planning and organizing": {
    fr: ["Planification et organisation", "Planifie le travail à l'avance et le fait dans l'ordre"],
    ar: ["التخطيط والتنظيم", "يخطط للعمل مسبقًا وينجزه بترتيب"],
  },
  "Communication": {
    fr: ["Communication", "Échange clairement et à temps avec ses collègues et les clients"],
    ar: ["التواصل", "يتواصل بوضوح وفي الوقت المناسب مع الزملاء والعملاء"],
  },
  "Initiative": {
    fr: ["Initiative", "Fait avancer le travail sans rappel et propose des idées"],
    ar: ["المبادرة", "يدفع العمل إلى الأمام دون تذكير ويقدم مقترحات"],
  },
  "Problem solving": {
    fr: ["Résolution de problèmes", "Repère les problèmes et trouve des solutions concrètes"],
    ar: ["حل المشكلات", "يكتشف المشكلات ويجد حلولًا عملية"],
  },
  "Customer focus": {
    fr: ["Orientation client", "Fait passer d'abord les besoins des clients internes et externes"],
    ar: ["التركيز على العملاء", "يضع احتياجات العملاء الداخليين والخارجيين في المقام الأول"],
  },
  "Reliability": {
    fr: ["Fiabilité", "Tient ses promesses et ses engagements"],
    ar: ["الموثوقية", "يفي بوعوده والتزاماته"],
  },
  "Adaptability": {
    fr: ["Adaptabilité", "S'adapte au changement et aux nouvelles tâches"],
    ar: ["القدرة على التكيف", "يتأقلم مع التغيير والمهام الجديدة"],
  },
  "Knowledge sharing": {
    fr: ["Partage des connaissances", "Partage ce qu'il sait avec ses collègues"],
    ar: ["تبادل المعرفة", "يشارك ما يعرفه مع زملائه"],
  },
  "Safety awareness": {
    fr: ["Sens de la sécurité", "Veille à sa sécurité et à celle des autres"],
    ar: ["الوعي بالسلامة", "يحرص على سلامته وسلامة الآخرين"],
  },
  "Use of resources": {
    fr: ["Utilisation des ressources", "Utilise le temps, les matériaux et les outils sans gaspillage"],
    ar: ["استخدام الموارد", "يستخدم الوقت والمواد والأدوات دون هدر"],
  },
  "Professional conduct": {
    fr: ["Conduite professionnelle", "Respectueux et professionnel envers les autres"],
    ar: ["السلوك المهني", "يتعامل مع الآخرين باحترام ومهنية"],
  },
  "Self-development": {
    fr: ["Développement personnel", "Prend le temps d'apprendre et de développer ses compétences"],
    ar: ["التطوير الذاتي", "يخصص وقتًا للتعلم وتنمية مهاراته"],
  },
  "Goals met": {
    fr: ["Objectifs atteints", "Atteint les objectifs fixés pour la période"],
    ar: ["تحقيق الأهداف", "يحقق الأهداف المحددة للفترة"],
  },
  "Quality of output": {
    fr: ["Qualité du travail livré", "Le travail livré est précis, avec peu d'erreurs"],
    ar: ["جودة المخرجات", "العمل المسلَّم دقيق وقليل الأخطاء"],
  },
  "Timeliness": {
    fr: ["Respect des délais", "Livre le travail à temps"],
    ar: ["الالتزام بالمواعيد", "يسلّم العمل في الوقت المحدد"],
  },
  "Contribution to the team": {
    fr: ["Contribution à l'équipe", "Aide l'équipe et le service à réussir"],
    ar: ["المساهمة في نجاح الفريق", "يساعد الفريق والقسم على النجاح"],
  },
  "Documenting work": {
    fr: ["Documentation du travail", "Note comment les tâches sont faites pour que d'autres puissent les reprendre"],
    ar: ["توثيق العمل", "يدوّن طريقة إنجاز المهام ليتمكن الآخرون من متابعتها"],
  },
  "Working across departments": {
    fr: ["Collaboration entre services", "Travaille sans accroc avec les autres services sur les tâches communes"],
    ar: ["التعاون بين الأقسام", "يتعاون بسلاسة مع الأقسام الأخرى في المهام المشتركة"],
  },
  "Process improvement": {
    fr: ["Amélioration des processus", "Trouve et met en place de meilleures façons de travailler"],
    ar: ["تحسين العمليات", "يجد طرق عمل أفضل ويطبقها"],
  },
};

/** The demo AI suggestions' reasons in French and Arabic. */
const TRANSLATED_REASONS: Record<string, { fr: string; ar: string }> = {
  "Several handovers last period were late because the steps weren't written down.": {
    fr: "Plusieurs passations ont pris du retard la période dernière parce que les étapes n'étaient pas écrites.",
    ar: "تأخرت عدة عمليات تسليم في الفترة الماضية لأن الخطوات لم تكن مكتوبة.",
  },
  "Most of this company's work passes between production and sales.": {
    fr: "L'essentiel du travail de cette entreprise passe entre la production et les ventes.",
    ar: "يمر معظم عمل هذه الشركة بين الإنتاج والمبيعات.",
  },
  "Goals met and quality are scored, but lasting improvements aren't.": {
    fr: "Les objectifs atteints et la qualité sont notés, mais pas les améliorations durables.",
    ar: "تُقيَّم الأهداف المحققة والجودة، لكن التحسينات الدائمة لا تُقيَّم.",
  },
};

/** Factors copied before English became the base language, with their English title and description. */
const EARLIER: Record<string, [string, string]> = {
  "نظم و انضباط": ["Order and discipline", "Following 5S; order, discipline and cleanliness of the workplace and equipment"],
  "مدیریت زمان": ["Time management", "Punctuality; valuing one's own and others' time; keeping to lunch and break times"],
  "رعایت قوانین و مقررات": ["Following rules and regulations", "Knowing the organization's rules and keeping to management's decisions"],
  "تعادل رفتاری": ["Behavioural balance", "Good manners and conduct; avoiding tension and side issues; controlling emotions and anger"],
  "همدلی و وفاداری به سازمان و تعهد سازمانی": ["Loyalty and commitment to the organization", "Loyalty and long-term presence; commitment to goals; extra effort in crises; caring for the organization and colleagues"],
  "همکاری گروهی": ["Teamwork", "Taking part in teamwork; a spirit of interaction and cooperation"],
  "تمرکز و دقت": ["Focus and accuracy", "Attention to detail; not forgetting; keeping one's own and others' focus at work"],
  "وظیفه‌شناسی، مسئولیت‌پذیری و پیگیری امور محوله": ["Conscientiousness and follow-through", "Accepting and keeping to responsibility; needing no reminders; following through on one's own"],
  "سرعت عمل (راندمان)": ["Speed of work (output)", "Workload in proportion to time spent; not procrastinating"],
  "خلاقیت و ابتکار و مشارکت در نظام پیشنهادات": ["Creativity and suggestions", "Constructive, useful and innovative ideas and suggestions"],
  "رضایت مراجعین و همکاران": ["Satisfaction of clients and colleagues", "Treating others well and leaving them with a good feeling"],
  "آموزش‌پذیری و آموزش به دیگران": ["Learning and teaching others", "Eagerness to teach and guide colleagues; drive to grow and learn"],
  "تحقق نتیجه": ["Achieving results", "How far the person reaches the expected goals and outputs"],
  "تحقق انتظارات کلیدی": ["Meeting key expectations", "How far the key expectations defined for the role are met"],
  "تأثیرگذاری": ["Impact", "How much the person's work affects processes, the team or broader goals"],
  "کیفیت نتیجه": ["Quality of results", "The accuracy, standard and quality of what is delivered"],
  "برنامه‌ریزی و سازماندهی": ["Planning and organizing", "Plans the work ahead and does it in order"],
  "ارتباطات": ["Communication", "Talks clearly and in good time with colleagues and clients"],
  "ابتکار عمل": ["Initiative", "Moves work forward without reminders and makes suggestions"],
  "حل مسئله": ["Problem solving", "Spots problems and finds practical solutions"],
  "مشتری‌مداری": ["Customer focus", "Puts the needs of internal and outside customers first"],
  "قابلیت اتکا": ["Reliability", "Keeps promises and commitments"],
  "انعطاف‌پذیری": ["Adaptability", "Copes with change and new tasks"],
  "انتقال دانش": ["Knowledge sharing", "Shares what they know with colleagues"],
  "توجه به ایمنی": ["Safety awareness", "Looks after their own and others' safety"],
  "استفاده بهینه از منابع": ["Use of resources", "Uses time, materials and tools without waste"],
  "رفتار حرفه‌ای": ["Professional conduct", "Respectful and professional with others"],
  "توسعه فردی": ["Self-development", "Makes time to learn and grow their skills"],
  "تحقق اهداف": ["Goals met", "Reaches the goals set for the period"],
  "کیفیت خروجی": ["Quality of output", "Delivered work is accurate, with few errors"],
  "به‌موقع بودن": ["Timeliness", "Delivers work on time"],
  "سهم در موفقیت تیم": ["Contribution to the team", "Helps the team and department succeed"],
  "مستندسازی کار": ["Documenting work", "Writes down how tasks are done so others can carry them on"],
  "همکاری میان واحدها": ["Working across departments", "Works smoothly with other departments on shared tasks"],
  "بهبود فرایندها": ["Process improvement", "Finds and puts in place better ways of working"],
};

/** A suggestion's reason in the screen's language: the demo ones are translated. */
export function reasonText(lang: string, reason: string) {
  return (lang === "fr" || lang === "ar" ? TRANSLATED_REASONS[reason]?.[lang] : undefined) ?? reason;
}

/** A factor's title and description in the screen's language: the built-in ones are translated. */
export function factorText(lang: string, f: { name: string; description?: string | null }) {
  const [name, description] = EARLIER[f.name] ?? [f.name, f.description ?? null];
  const tr = lang === "fr" || lang === "ar" ? TRANSLATED[name]?.[lang] : undefined;
  return tr ? { name: tr[0], description: tr[1] } : { name, description };
}
