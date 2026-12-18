/**
 * The help behind each (i), from the data-entry and reports chapters of the documentation. English keys;
 * the Persian is in i18n/fa.ts.
 */
export const HELP = {
  settings: { title: "Settings", text: "The company's settings." },
  split: {
    title: "Efficiency / effectiveness split",
    text: "How much efficiency and effectiveness count in the total score; together they make 100. Use 75 / 25 while job descriptions are incomplete.",
  },
  reportSettings: {
    title: "Reports",
    text: "The company logo appears at the top of every report PDF, and the HR manager chosen here signs them. PNG, JPEG or WebP, up to 300 KB.",
  },
  company: { title: "Company", text: "The company name and the evaluation frequency are set by the system administrator. Changing the evaluation mode replaces the factors with that mode's factors, in open periods too; closed periods keep theirs." },
  staff: {
    title: "Staff",
    text: "The company's staff. Add people one by one or import them from Excel. Active staff can't exceed the number the company's plan allows.",
  },
  editPerson: { title: "Edit person", text: "One person's record. Fields with a star are required." },
  personal: { title: "Personal details", text: "Only HR and the CEO see the national ID, date of birth, phone and home address." },
  job: {
    title: "Job",
    text: "The start date and full-time decide whether the person is evaluated: full-time, with three months' service by the end of the period.",
  },
  scorers: {
    title: "Scorers",
    text: "The supervisor always scores the person. The second and third scorers are set with Scorer for everyone and are only shown here.",
  },
  scorerAll: {
    title: "Scorer for everyone",
    text: "Makes one person the second or third scorer of all active staff, or of one department. Nobody scores themselves.",
  },
  replace: {
    title: "Some people already have a scorer",
    text: "These people already have a scorer in that place. Replace gives them the new scorer; close the window to keep the current ones.",
  },
  department: { title: "New department", text: "Departments group staff for reports and for setting scorers." },
  users: {
    title: "Users",
    text: "People who can sign in. The role decides what each user can do; managers and employees are linked to their staff record.",
  },
  newUser: { title: "New user", text: "The email is the sign-in name. Send the person their password; they choose their own at the first sign-in." },
  account: { title: "My account", text: "Change your password; use 10 characters or more." },
  factorsOwn: {
    title: "Factors",
    text: "What people are scored on. Enter your own factors and weight each from 1 to 10; 0 switches a factor off. The total of the weights is shown under each list.",
  },
  factorsStandard: {
    title: "Factors",
    text: "What people are scored on: the 12 standard efficiency factors and the 4 effectiveness factors. Their titles are fixed; give each a weight, or 0 to leave it out. The total of the weights is shown under each list.",
  },
  factorsAi: {
    title: "Factors",
    text: "What people are scored on, built by the company's AI. Its suggestions appear at the top; accept one with a weight from 0 to 10, or reject it. Accepted factors can be reweighted or deleted.",
  },
  aiSuggestions: {
    title: "Suggested by the AI",
    text: "Factors the company's AI suggests adding, with its reason. Accepting one adds it with the weight you enter, in open periods too, so completed score sheets open again for it.",
  },
  efficiencyFactors: { title: "Efficiency factors", text: "How the person works: discipline, time, cooperation and the like." },
  effectivenessFactors: { title: "Effectiveness factors", text: "What the person achieves, taken from the job descriptions." },
  evaluations: {
    title: "Evaluations",
    text: "The evaluation periods. You are notified 20 days before each period ends; open it then to start the scoring.",
  },
  openPeriod: {
    title: "Open a period",
    text: "Choose the period to open. Eligible staff are added with their scorers, and scoring is due 20 days after the period ends.",
  },
  scoreEfficiency: {
    title: "Efficiency",
    text: "Score each factor from 1 to 5; each option shows what it means. Points = weight × score ÷ 5, and the total shows points out of the total weight.",
  },
  scoreEffectiveness: {
    title: "Effectiveness",
    text: "Scored the same way as efficiency. Save keeps a draft; Complete sends your scores and notifies HR.",
  },
  newCompany: {
    title: "New company",
    text: "Creates a client company and its first HR user. The evaluation mode, evaluation frequency and allowed active staff follow the company's plan.",
  },
  prices: {
    title: "Pricing",
    text: "The yearly prices on the pricing page: one row per staff range, with a price in dollars for each evaluation frequency. Leave “Staff to” empty for the last range. The first-year discount is shown with the prices; 0 shows none.",
  },
  aiScorer: {
    title: "AI scorer",
    text: "The company's AI scores everyone as a fourth scorer, from each person's name and personnel ID only. Add it to get its address and code: the company adds RASAD as a connector in its AI with the address, and enters the code when asked; an AI built by its own developers uses the code as its key. New code stops the old one; Disconnect stops the AI.",
  },
  aiSwitches: {
    title: "AI scorer",
    text: "The company's AI scores everyone as a fourth scorer. Untick the company, a department, or a person (in their staff record) to stop it; its scores for them in open periods are removed.",
  },
  backups: {
    title: "Backups",
    text: "Download a backup of the whole platform, or of one company from its row, as a zip file opened with the backup password. With a mail server filled in, the platform's backup goes to the backup email on the schedule, and a company with its own backup email (in its edit form) gets its own. Restore puts one company back as it was in a backup.",
  },
  companyManagers: {
    title: "Company managers (HR)",
    text: "The company's HR users, the first one created at the top. Correct a name or sign-in email, or type a new password for someone who forgot theirs and send it to them.",
  },
  firstUser: { title: "First user (HR)", text: "This person gets the HR role and receives their email and password; they choose their own password at the first sign-in." },
  reports: {
    title: "Reports",
    text: "Results for the organization, a department or a person. Choose the period at the top; Download PDF saves what you see.",
  },
  notifications: {
    title: "Notifications",
    text: "What needs your attention: periods to open, scoring to complete, completed scoring and results under 50 %.",
  },
  orgTrend: {
    title: "Organization average over the periods",
    text: "How the average total score of everyone evaluated has changed. The dashed line is 50 %.",
  },
  deptCompare: { title: "Departments compared", text: "Each department's average total score; the dashed line is the organization average." },
  distribution: { title: "People by total score", text: "How many people are in each score band in this period." },
  factorAvg: {
    title: "Average per factor",
    text: "Which factors the organization is strongest and weakest in, as the share of the weight earned.",
  },
  deptTrend: {
    title: "Department and organization over the periods",
    text: "Whether the department is above or below the organization, and how that has changed.",
  },
  deptPeople: {
    title: "People in the department",
    text: "Everyone in the department, from the highest total score down. The dashed line is the department average; gray bars are under 50 %.",
  },
  deptFactors: {
    title: "Factors: department and organization",
    text: "Where the department does better or worse than the organization, factor by factor.",
  },
  deptDistribution: { title: "People by total score", text: "How many of the department's people are in each score band." },
  deptRadarEfficiency: {
    title: "Efficiency factors",
    text: "The department's profile across the efficiency factors, against the organization's outline.",
  },
  deptRadarEffectiveness: {
    title: "Effectiveness factors",
    text: "The department's profile across the effectiveness factors, against the organization's outline.",
  },
  personTrend: {
    title: "Person, department and organization over the periods",
    text: "How the person's total score compares with their department and the organization over time.",
  },
  personTable: {
    title: "Results per period",
    text: "The person's efficiency and effectiveness as points out of the total weight, and the total, for every period.",
  },
  personRadarEfficiency: {
    title: "Efficiency factors",
    text: "The person's profile across the efficiency factors. The further out on a spoke, the higher the share of that factor's weight; the outlines are the department and the organization.",
  },
  personRadarEffectiveness: {
    title: "Effectiveness factors",
    text: "The person's profile across the effectiveness factors, compared with the department and the organization.",
  },
  personFactors: {
    title: "Factors: person, department and organization",
    text: "The person's score on each factor. The orange mark is the department's average, the purple line the organization's; the figure beside the score is the difference from the organization.",
  },
} as const;

export type HelpKey = keyof typeof HELP;
