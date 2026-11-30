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
  company: { title: "Company", text: "The company name and the evaluation frequency are set by the system administrator." },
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
  newUser: { title: "New user", text: "The email is the sign-in name. Send the person the sign-in address and password." },
  account: { title: "My account", text: "Change your password; use 8 characters or more." },
  factorsOwn: {
    title: "Factors",
    text: "What people are scored on. Enter your own factors and weight each from 1 to 10; 0 switches a factor off. The total of the weights is shown under each list.",
  },
  factorsStandard: {
    title: "Factors",
    text: "What people are scored on: the 12 standard efficiency factors and the 4 effectiveness factors. Their titles are fixed; give each a weight, or 0 to leave it out. The total of the weights is shown under each list.",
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
    text: "Creates a client company and its first HR user. The sign-in address is the company's own sign-in page. The evaluation mode, evaluation frequency and allowed active staff follow the company's plan.",
  },
  firstUser: { title: "First user (HR)", text: "This person gets the HR role and receives the sign-in address and password." },
  reports: {
    title: "Reports",
    text: "Results for the organization, a department or a person. Choose the period at the top; Download PDF saves what you see.",
  },
  notifications: {
    title: "Notifications",
    text: "What needs your attention: periods to open, scoring to complete, completed scoring and results under 50 %.",
  },
} as const;

export type HelpKey = keyof typeof HELP;
