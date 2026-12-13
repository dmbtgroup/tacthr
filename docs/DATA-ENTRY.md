# Data entry, page by page

Every field entered on each page: the label in English and Persian, whether it's required, what it
accepts, and notes. ✓ = required. Dates are entered as Jalali (`1404/06/05`) on Persian screens and
Gregorian on English ones; Persian or Latin digits both work. Money is in whole rials. Each table comes
after a picture of its page with made-up sample data; fields with a star are required.

The process each page belongs to is described in [Processes](PROCESSES.md).

**Menu.** The pages are reached from a menu at the bottom of the screen, in the style of the macOS Dock:
one icon and label per page, the current page highlighted in blue. The bar at the top has the company
name, the bell, the signed-in user, the language and sign out.

**Notifications.** The bell at the top shows how many notifications are unread; it opens the list of
notifications, newest first. Opening one marks it read and goes to the page it is about, e.g. the
scoring form of the person to score. Notifications are shown in the app only.

**Help on every page.** Each page title and section heading has an ⓘ beside it. Tapping it opens a small
window with a short explanation and a × to close it. The help texts are listed under each page below.

![Help window](screens/en/0-help.png)

---

## 1. Companies (system administrator)
**New company** and **Edit company**. Process 1.

![New company](screens/en/1-company.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Company type | نوع شرکت | ✓ | Customer company / demo company (made-up data) | Only demo companies take demo data and can have it reloaded |
| Company name | نام شرکت | ✓ | Text | Shown in the menu and in Choose your company |
| Short name (in English, no spaces) | اسم کوتاه (به انگلیسی و بدون فاصله) | ✓ | Small Latin letters, digits and dashes, up to 40, unique | Identifies the company on the platform |
| Evaluation mode | حالت ارزیابی | ✓ | Standard (استاندارد) / Custom (سفارشی) / AI-built (هوش مصنوعی) | See specification v1.1 and its section 8. Changing it on an existing company asks for confirmation and replaces the factors, in open periods too |
| Evaluation frequency | دفعات ارزیابی | ✓ | Once a year / every 6 months / every 3 months (seasonal) / every month; default every 6 months | Sets the evaluation periods: the year (Farvardin–Esfand), the two halves, the four seasons, or each month |
| Allowed active staff | تعداد نیروی انسانی مجاز | ✓ | Whole number, 1 or more | The most active staff the company's plan allows (pricing chapter) |
| Languages | زبان‌ها | ✓ | فارسی, English (at least one) | Both by default |
| First user (HR): name | نام | ✓ (new) | Text | Gets the HR role |
| First user: email | ایمیل | ✓ (new) | Email | Sign-in name |
| First user: password | رمز عبور | ✓ (new) | 8 characters or more | Temporary: replaced at the first sign-in |
| Active | فعال | | Yes / no (edit only) | Unticked = suspended: nobody can sign in, data kept |

**Help (ⓘ):**
- **Go to company:** On the company list, opens the company with HR's rights; a dark bar shows which company is open and leads back to the platform.
- **New company:** Creates a client company and its first HR user. The evaluation mode, evaluation frequency and allowed active staff follow the company's plan.
- **First user (HR):** This person gets the HR role and receives their email and password; they choose their own password at the first sign-in.

### AI scorer (in Edit company)
One AI per company. Process 1.

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Name | نام | ✓ | Text, e.g. Company AI | Shown to HR and on the scoring pages |

**Add AI** shows the **Address (URL)** and the **Code**, once, each with a copy button; give both to the
company. Once added, the section shows when the AI was last used, with **New code** (the old code and
every connection made with it stop working) and **Disconnect** (the AI can no longer score this company;
scores it already gave stay). How the company connects its AI is in the AI scorer guide.

### Company managers (HR) (in Edit company)
The company's HR users, the first one created at the top.

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Name | نام | ✓ | Text | |
| Email | ایمیل | ✓ | Email | Sign-in name |
| New password | رمز عبور جدید | | 8 characters or more | Empty keeps the current one; a new one is temporary |

### Pricing
The **Pricing** section of the platform page: one row per staff range, with **New range**, the pencil and
the red bin. The pricing page and the home page show the changes at once.

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Staff from | تعداد پرسنل از | ✓ | Whole number, 1 or more | Ranges can't overlap |
| Staff to | تا | | Whole number, not below *Staff from* | Empty for the last range (*or more*) |
| Yearly price (toman), per frequency | قیمت سالانه (تومان) | ✓ | Whole number above 0 | Once a year, every 6 months, every 3 months, every month |
| Yearly price (dollars), per frequency | قیمت سالانه (دلار) | ✓ | Whole number above 0 | The same four frequencies |
| First-year discount (%) | تخفیف سال اول (٪) | ✓ | Whole number 0-100 | 0 shows no discount |

**Help (ⓘ):**
- **AI scorer:** The company's AI scores everyone as a fourth scorer, from each person's name and personnel ID only. Add it to get its address and code: the company adds RASAD as a connector in its AI with the address, and enters the code when asked; an AI built by its own developers uses the code as its key. New code stops the old one; Disconnect stops the AI.
- **Company managers (HR):** The company's HR users, the first one created at the top. Correct a name or sign-in email, or type a new password for someone who forgot theirs and send it to them.
- **Pricing:** The yearly prices on the pricing page: one row per staff range, with a price in toman and in dollars for each evaluation frequency. Leave “Staff to” empty for the last range. The first-year discount is shown with the prices; 0 shows none.

## 2. Settings (HR / CEO)
The **efficiency / effectiveness split**, the **reports** (logo and signer), the **AI scorer** (when the
company has one) and the company's details.

![Settings](screens/en/2-settings.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Efficiency / effectiveness split | نسبت کارایی / اثربخشی | ✓ | Default 50 / 50; any split totalling 100 (e.g. 75 / 25) | 75 / 25 while job descriptions are incomplete |
| Company logo | لوگوی شرکت | | PNG, JPEG or WebP, up to 300 KB | At the top of every report PDF; **Remove the logo** takes it away |
| HR manager who signs reports | مدیر منابع انسانی امضاکننده گزارش‌ها | | One of the company's HR users | Signs the report PDFs |
| *AI* scores the company's staff | *AI* به پرسنل شرکت امتیاز می‌دهد | | Yes / no (default yes) | Only when the company has an AI. Unticked: the AI scores nobody |
| Departments scored by the AI | واحدهایی که هوش مصنوعی امتیاز می‌دهد | | A tick per department (default all) | Unticking removes the AI's scores for that department in open periods |
| Company name | نام شرکت | | Shown only | Set by the system administrator; not editable here |
| Evaluation mode | حالت ارزیابی | ✓ | Standard / Custom / AI-built | Also set by the system administrator. Saving another mode first asks for confirmation (**Change and save**), then replaces the factors with that mode's factors, in open periods too; closed periods keep theirs. AI-built starts with no factors and can be chosen only once the company's AI is connected |
| Evaluation frequency | دفعات ارزیابی | | Shown only | Set by the system administrator; to change it, contact the administrator |
| Languages | زبان‌ها | ✓ | فارسی, English | |

**Help (ⓘ):**
- **Settings:** The company's settings.
- **Efficiency / effectiveness split:** How much efficiency and effectiveness count in the total score; together they make 100. Use 75 / 25 while job descriptions are incomplete.
- **Reports:** The company logo appears at the top of every report PDF, and the HR manager chosen here signs them. PNG, JPEG or WebP, up to 300 KB.
- **AI scorer:** The company's AI scores everyone as a fourth scorer. Untick the company, a department, or a person (in their staff record) to stop it; its scores for them in open periods are removed.
- **Company:** The company name and the evaluation frequency are set by the system administrator. Changing the evaluation mode replaces the factors with that mode's factors, in open periods too; closed periods keep theirs.

## 3. Staff (HR / CEO)
**New person** and the pencil on a row. Process 2.

![Staff: edit person](screens/en/3-staff.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| First name | نام | ✓ | Text | |
| Last name | نام خانوادگی | ✓ | Text | |
| Father's name | نام پدر | | Text | |
| National ID | کد ملی | | 10 digits, unique | Sure identification |
| ID card number | شماره شناسنامه | | Digits | |
| Date of birth | تاریخ تولد | | Date | |
| Marital status | وضعیت تأهل | | Single / married | |
| Phone | شماره تماس | | Mobile number | |
| Email | ایمیل | ✓ | Email | For sign-in invitations and reminders |
| Home address | آدرس منزل | | Text | |
| Personnel no. | شماره پرسنلی | ✓ | Text or digits, unique in the company | Matches people on Excel import |
| Job title | سمت | ✓ | Text | |
| Department | واحد | ✓ | From the department list | |
| Supervisor | سرپرست | ✓ to be scored | From the active staff | The first scorer, always; nobody can be their own supervisor, directly or through others |
| Second scorer | امتیازدهنده دوم | | Shown only | Set with **Scorer for everyone** (below); scores the person separately |
| Third scorer | امتیازدهنده سوم | | Shown only | Set with **Scorer for everyone** (below); scores the person separately |
| Scored by *AI* | امتیازدهی: *AI* | | Yes / no (default yes) | Only when the company has an AI: the fourth scorer. Unticked: its scores for the person in open periods are removed |
| Start date | تاریخ شروع به کار | ✓ | Date | Decides eligibility (3 months by the end of the evaluation period) |
| Full-time | تمام‌وقت | ✓ | Yes / no (default yes) | Only full-time staff are evaluated |
| Education level | مدرک تحصیلی | | Diploma or less / associate / bachelor's / master's / doctorate | |
| Field of study | رشته تحصیلی | | Text | Helps judge relevant education |
| Prior relevant experience | سابقه کار مرتبط قبلی | | Whole years, 0 or more | Experience before the start date |
| Active | فعال | | Yes / no (edit only) | Untick when someone leaves; history stays |

Active staff can't exceed the company's allowed active staff: adding, importing or reactivating someone
beyond it is refused, with a message to contact the system administrator. The staff page shows how many
are active out of the number allowed, e.g. 38 of 50.

National ID, date of birth, phone and home address are personal data: only HR and the CEO see them.

**Help (ⓘ):**
- **Staff:** The company's staff. Add people one by one or import them from Excel. Active staff can't exceed the number the company's plan allows.
- **Edit person:** One person's record. Fields with a star are required.
- **Personal details:** Only HR and the CEO see the national ID, date of birth, phone and home address.
- **Job:** The start date and full-time decide whether the person is evaluated: full-time, with three months' service by the end of the period.
- **Scorers:** The supervisor always scores the person. The second and third scorers are set with Scorer for everyone and are only shown here.

### Second or third scorer for everyone
**Scorer for everyone** on the staff page. Process 2.

![Scorer for everyone](screens/en/3-scorer-all.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Scorer | امتیازدهنده | ✓ | From the active staff | Chosen first; not set for themselves |
| As which scorer | ایشان چه امتیازدهنده‌ای باشند؟ | ✓ | Second scorer / third scorer | |
| Apply their scoring to | امتیاز ایشان برای چه کسانی اعمال شود؟ | ✓ | All active staff / one department | |
| Department | واحد | ✓ for one department | From the departments | |

On **Save**, if anyone in that scope already has a second (or third) scorer, the system shows them: the
current scorer's name, second or third, and everyone or the department. It then asks whether to replace
them. **Replace** sets the new scorer for everyone in scope; closing the question changes nothing.

![Already set: replace?](screens/en/3-scorer-replace.png)

**Help (ⓘ):**
- **Scorer for everyone:** Makes one person the second or third scorer of all active staff, or of one department. Nobody scores themselves.
- **Their scoring:** Choose whether they are the second or third scorer, and for whom.
- **Some people already have a second scorer:** These people already have a scorer in that place. Replace gives them the new scorer; close the window to keep the current ones.

### Excel import
One person per row under a heading row. Columns, in order: personnel no. ✓, first name ✓, last name ✓,
job title ✓, department ✓ (except the person at the top), supervisor's personnel no. ✓ (except the person at
the top), start date ✓, full-time (yes / no; empty = yes), then the other staff fields in the order of the
table above (email ✓). Existing people with the same personnel no. are updated, not added again; new
departments are created; a supervisor can be a row further down. **Download the template** gives an empty
sheet with these headings, the required ones in yellow. The import is refused, naming the row, if the
supervisor's personnel no. is missing, is the person's own, or matches no one in the sheet or the company.

### Departments
![New department](screens/en/3-department.png)

| Field | Persian label | Req. | Format | Notes |
|---|---|---|---|---|
| Name | نام | ✓ | Text, unique in the company | |

**Help (ⓘ):**
- **New department:** Departments group staff for reports and for setting scorers.

## 4. Users (HR / CEO)
**New user** and the pencil on a row. Process 2.

![New user](screens/en/4-users.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Name | نام | ✓ | Text | |
| Email | ایمیل | ✓ | Email, unique in the company | Sign-in name |
| Role | نقش | ✓ | Employee / manager-supervisor / HR / CEO-board | See the rights below |
| Staff record | پرونده پرسنلی | ✓ for manager and employee | One of the active staff, one account per person | Links the account to the person scored or scoring |
| Password | رمز عبور | ✓ (new) | 8 characters or more | Temporary: replaced at the first sign-in. Left empty on edit to keep it |
| Active | فعال | | Yes / no (edit only) | Nobody can remove their own access |

| Role | Can |
|---|---|
| Employee (کارمند) | See their own results |
| Manager / supervisor (مدیر / سرپرست) | Score the people they are a scorer for; notified of scores still missing; see their team's reports |
| HR (منابع انسانی) | Staff and their scorers, users, factors, periods and settings; notified each time a scorer completes a person's scoring, and of whatever needs following up; not the board's decisions |
| CEO / board (مدیرعامل / هیئت‌مدیره) | Everything HR can do |

**My account**: current password ✓, new password ✓ (10+).

**Signing in** (everyone, at `/signin`): email ✓, password ✓, *Keep me signed in*.
- The account decides where it opens: one company opens straight away; the same email and password in several
  companies shows **Choose your company**; the system administrator goes to the platform. Inside the app, the
  company name at the top switches between the person's companies.
- *Keep me signed in* keeps the session for 30 days on that browser; otherwise it ends when the browser closes.
- After 5 wrong passwords, the account waits 15 minutes.
- A password set by HR or the system administrator is temporary: at the first sign-in the person chooses their
  own (10 characters or more) before any page opens.
- *Forgot password?*: HR sets a new temporary password.

![Sign in](screens/en/4-signin.png)
![Choose your company](screens/en/4-choose.png)


![My account](screens/en/4-account.png)

**Help (ⓘ):**
- **Users:** People who can sign in. The role decides what each user can do; managers and employees are linked to their staff record.
- **New user:** The email is the sign-in name. Send the person their password; they choose their own at the first sign-in.
- **My account:** Change your password; use 10 characters or more.

## 5. Factors (HR / CEO)
Process 3. Fields depend on the evaluation mode, shown under the page title.

### Custom (mode A): the organization's own factors
![Factors, Custom](screens/en/5-factors-a.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Efficiency factor | شاخص کارایی | ✓ | Text; as many as needed | |
| Its weight | وزن | ✓ | Whole number 1-10, or 0 to switch it off | The total is shown under the list |
| Effectiveness factor | شاخص اثربخشی | ✓ | Text, from the job descriptions; as many as needed | |
| Its weight | وزن | ✓ | Whole number 1-10, or 0 | The total is shown under the list |
| Description | شرح | | Text | Shown under the factor on the scoring form |

**Help (ⓘ):**
- **Factors:** What people are scored on. Enter your own factors and weight each from 1 to 10; 0 switches a factor off. The total of the weights is shown under each list.
- **Efficiency factors:** How the person works: discipline, time, cooperation and the like.
- **Effectiveness factors:** What the person achieves, taken from the job descriptions.

### Standard (mode B): the standard factors
![Factors, Standard](screens/en/5-factors-b.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Weight of each of the 12 efficiency factors | وزن | ✓ | Whole number 1-9, or 0 to leave it out | Titles locked; default weights total 60; the total is shown |
| Weight of each of the 4 effectiveness factors | وزن | ✓ | Whole number, or 0 to leave it out | Achieving results, key expectations, impact, quality of results; the total is shown |
| Weight of a factor added from the AI | وزن | ✓ | Whole number 0-10 | Marked **AI**, below the standard factors; the red bin deletes it |

**Help (ⓘ):**
- **Factors:** What people are scored on: the 12 standard efficiency factors and the 4 effectiveness factors. Their titles are fixed; give each a weight, or 0 to leave it out. The total of the weights is shown under each list.

### AI-built (mode C): factors from the company's AI
![Factors, AI-built](screens/en/5-factors-ai.png)

The company starts with no factors; they are added by accepting the AI's suggestions (below). There is
no **Add** and no **Restore defaults**. Each accepted factor, marked **AI**, has the pencil (title, weight
0-10, description) and the red bin.

**Help (ⓘ):**
- **Factors:** What people are scored on, built by the company's AI. Its suggestions appear at the top; accept one with a weight from 0 to 10, or reject it. Accepted factors can be reweighted or deleted.

### Suggested by the AI (every mode)
![Suggested by the AI](screens/en/5-suggestions.png)

Shown at the top of the page when the company's AI has suggestions waiting; HR is notified when new ones
arrive. Each shows the factor, its group and description, and the AI's reason.

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Weight | وزن | ✓ to accept | Whole number 0-10 | Starts at the AI's weight |
| Accept | پذیرش | | Button | Adds the factor, marked **AI**, in open periods too; completed score sheets open again for it |
| Reject | رد | | Red bin | The AI can't suggest it again |

**Help (ⓘ):**
- **Suggested by the AI:** Factors the company's AI suggests adding, with its reason. Accepting one adds it with the weight you enter, in open periods too, so completed score sheets open again for it.

### In every mode
The efficiency / effectiveness split is shown under the factors but can't be changed here; it is set in
section 2.

**Applies to** (effectiveness factors only, Custom and AI factors; specification, section 8.5): **Whole
company**, **Departments** or **Job titles**, ticking one or more. The factors table shows "For: …" under a
limited factor. In Standard mode the pencil on an effectiveness factor added from the AI sets only this.
The total under the weight boxes follows what is typed.

**Every table** has a PDF and an Excel icon that download it as shown.

**Restore defaults** (Custom and Standard) puts back the instruction's factors and weights. Open periods
take them too; closed periods keep their own copy. Every change to the factors also reaches open
periods, and their totals and results are recalculated.

## 6. Evaluations
### Open a period (HR / CEO)
![Open a period](screens/en/6-open.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Period | دوره ارزیابی | ✓ | A period, at the company's evaluation frequency, that ends within 20 days (10 for monthly) or has ended, and isn't open | The system sets the deadline (end + 20 days; 10 for monthly), copies the factors and adds eligible staff |

**Help (ⓘ):**
- **Evaluations:** The evaluation periods. You are notified 20 days before each period ends; open it then to start the scoring.
- **Open a period:** Choose the period to open. Eligible staff are added with their scorers, and scoring is due 20 days after the period ends.

### Close and reopen a period (HR / CEO)
**Close period** on the period's page makes its results final, and the period then appears in the reports.
Only the system administrator can **Reopen** a closed period. While a period is open no other can be opened,
and each period can be opened only once. An open period opened by mistake can be deleted (red bin); a
closed one can't (specification, section 8.6).

### Scoring form (each of the person's scorers, separately). Process 4.
![Scoring form](screens/en/6-scoring.png)

| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Score per efficiency factor | امتیاز | ✓ to send | 1-5, each option with its description | 5 excellent, 4 good, 3 acceptable, 2 weak, 1 not achieved |
| Score per effectiveness factor | امتیاز | ✓ to send | 1-5, each option with its description | |
| Notes | توضیحات | | Text | |

Shown as you score: each factor's points (weight × score ÷ 5), the efficiency and effectiveness scores as
points out of the total weight with the percentage in brackets, e.g. 45 of 60 (75 %), and the total score
(specification, section 4.3). **Save**
keeps a draft; **Complete** needs every score and notifies HR. No approval follows. The person's
result is the average of the scorers who completed their scoring by the deadline, factor by factor; the
supervisor's score alone is enough. When the company's AI has scored the person, it is listed among the
scorers as the fourth, with its score and reason per factor, and counts in the average like the others.

**Help (ⓘ):**
- **Efficiency:** Score each factor from 1 to 5; each option shows what it means. Points = weight × score ÷ 5, and the total shows points out of the total weight.
- **Effectiveness:** Scored the same way as efficiency. Save keeps a draft; Complete sends your scores and notifies HR.

<!-- salary -->
## 7. Salaries and bonus
### Open a salary year / year figures (HR / CEO). Process 6.
| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Year | سال | ✓ | Jalali year, e.g. 1405; not already open | Due 31 Farvardin |
| Minimum wage | حداقل دستمزد (اداره کار، ریال) | ✓ | Rials, more than 0 | |
| Maximum salary | سقف حقوق (ریال) | ✓ | Rials, not below the minimum wage | A = maximum − minimum |
| Bonus base | مبنای پاداش (ریال) | | Rials, default 0 | Bonus = base × performance coefficient |

Opening a year copies everyone's factors from the year before, with one more year of experience.
Changing the figures later needs the board's approval again for every salary.

### Salary form, one per person (HR / CEO)
| Field | Persian label | Req. | Format / allowed values | Notes |
|---|---|---|---|---|
| Education level | سطح تحصیلات | ✓ | Diploma or less / associate / bachelor's / master's / doctorate | |
| Education score | امتیاز تحصیلات | ✓ | % inside the level's range: 0-1, 0-3, 2-7, 3-10, 4-10 | |
| Relevant experience | سابقه کار مرتبط | ✓ | Whole years, 0 or more | 1 % a year, at most 20 % |
| Skill level | سطح مهارت | ✓ | 0-9 | 0, 1, 3, 5, 6, 8, 9, 11, 13, 15 % |
| Physical strain | فشار جسمی | ✓ | 0-5 | Job difficulty = sum of the four ÷ 2 % |
| Work environment | شرایط محیطی | ✓ | 0-5 | |
| Mental pressure | فشار ذهنی و روانی | ✓ | 0-5 | |
| Risk and safety | ریسک و ایمنی | ✓ | 0-5 | |
| Job rank | رتبه شغلی | ✓ | Employee / expert / senior expert / supervisor / manager | |
| Rank score | امتیاز رتبه | ✓ | % inside the rank's range: 0-2, 1-4, 3-8, 6-12, 10-15 | Job grade = rank score + sensitivity |
| Job sensitivity | حساسیت شغلی | ✓ | None to very high = 0-5 % | |
| CEO / board score | امتیاز مدیرعامل / هیئت‌مدیره | | 0-20 % | CEO / board only; empty = 0 |
| On probation | دوره آزمایشی | | Yes / no | CEO / board only |
| Probation salary | حقوق دوره آزمایشی (ریال) | ✓ on probation | Rials, not below the minimum wage | Replaces the calculation; no bonus |
| Notes | توضیحات | | Text | |

Calculated, not entered: last year's performance (average of the completed periods; nothing under 60),
the total share of A, the salary, the above-maximum warning and the bonus.
<!-- /salary -->
