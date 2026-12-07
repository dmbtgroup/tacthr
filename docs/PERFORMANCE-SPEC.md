# Performance evaluation module: specification v1.1

<!-- status: sources, kept in the repository, left out of the PDF -->
English summary of *سند مشخصات فنی و محصولی جامع — ماژول ارزیابی عملکرد کارکنان (کارایی و اثربخشی)*,
version 1.1, by House Of Management Engineering (خانه مهندسی مدیریت). The original Persian document
([appended in full](performance-spec-v1.1-fa.pdf)) prevails wherever it and this summary differ. References: the workbook "فرم تعیین امتیاز عملکرد پرسنل.xlsx" and the HR-WI-01/00
performance evaluation instruction.
<!-- /status -->

## 1. Purpose
Evaluate staff on two dimensions, **efficiency** (کارایی) and **effectiveness** (اثربخشی). At the start of
evaluation the organization chooses a mode, according to how mature its processes are. In the software
the modes are called **Custom** (mode A), **Standard** (mode B) and **AI-built** (mode C):

- **Mode A (Custom): the organization's own factors.** It enters its own efficiency and effectiveness factors.
- **Mode B (Standard): the program's standard factors.** It uses the factors built into the software; no
  written job descriptions are needed.
- **Mode C (AI-built): factors from the company's AI.** Added after v1.1 (section 8): the company's own AI
  suggests the factors and HR accepts or rejects each one.

HR or the CEO chooses the mode in Settings, and the system administrator when creating the company.

## 2. Mode A (Custom): the organization's own factors
For organizations with their own factors and written job descriptions.

**Efficiency factors**
1. The user enters the factors: how many, and each one's title.
2. Each factor gets a weight from **1 to 10**, or **0** to switch it off. The total of the weights is shown
   under the list.

**Effectiveness factors**
1. The user enters the factors, usually taken from the job descriptions: how many, and each title.
2. Each gets a weight from **1 to 10** (or **0**); the total of the weights is shown under the list.

## 3. Mode B (Standard): the program's standard factors
For organizations without written job descriptions or predefined efficiency factors.

### 3.1 The 12 fixed efficiency factors
- Loaded by default.
- **Titles are locked**: the user can't rename or remove them.
- The user only sets each factor's weight: **1 to 9** as in the instruction, or **0** to leave the factor
  out of the calculation. The default weights total **60**. The total is always shown, and any total
  works, since each score is counted out of the total weight (section 4.3).

| # | Factor (locked) | Description (from the instruction) | Default weight |
|---|---|---|---|
| 1 | نظم و انضباط | Following 5S; order, discipline and cleanliness of the workplace and equipment | 3 |
| 2 | مدیریت زمان | Punctuality; valuing one's own and others' time; keeping to lunch and break times | 3 |
| 3 | رعایت قوانین و مقررات | Knowing the organization's rules and keeping to management's decisions | 7 |
| 4 | تعادل رفتاری | Good manners and conduct; avoiding tension and side issues; controlling emotions and anger | 5 |
| 5 | همدلی و وفاداری به سازمان و تعهد سازمانی | Loyalty and long-term presence; commitment to goals; extra effort in crises; putting the organization's resources and goals first; caring for the organization and colleagues | 8 |
| 6 | همکاری گروهی | Taking part in teamwork; a spirit of interaction and cooperation | 5 |
| 7 | تمرکز و دقت | Attention to detail; not forgetting; keeping one's own and others' focus at work | 3 |
| 8 | وظیفه‌شناسی، مسئولیت‌پذیری و پیگیری امور محوله | Accepting and keeping to responsibility; needing no reminders; following through on one's own | 9 |
| 9 | سرعت عمل (راندمان) | Workload in proportion to time spent; not procrastinating | 7 |
| 10 | خلاقیت و ابتکار و مشارکت در نظام پیشنهادات | Constructive, useful and innovative ideas and suggestions | 1 |
| 11 | رضایت مراجعین و همکاران | Treating others well and leaving them with a good feeling | 3 |
| 12 | آموزش‌پذیری و آموزش به دیگران | Eagerness to teach and guide colleagues; drive to grow and learn | 6 |
| | **Total** | | **60** |

### 3.2 Effectiveness in mode B: the 4 standard factors
The user can change the weights between them, including setting one to 0; the total of the weights is
shown:

1. **تحقق نتیجه (achieving results):** how far the person reaches the expected goals and outputs.
2. **تحقق انتظارات کلیدی (meeting key expectations):** how far the key expectations defined for the role are met.
3. **تأثیرگذاری (impact):** how much the person's work affects processes, the team or broader goals.
4. **کیفیت نتیجه (quality of results):** the accuracy, standard and quality of what is delivered.

## 4. Weighting, scoring and calculation
### 4.1 The split between efficiency and effectiveness
In both modes the system asks for each dimension's share of the final score:
- **Default: 50 % efficiency, 50 % effectiveness.**
- **Custom**, e.g. 75 / 25: where job descriptions aren't complete and effectiveness can't be measured
  precisely, the temporary split is 75 % efficiency and 25 % effectiveness.

### 4.2 The people evaluated and the 5-point scale
The system takes the people to evaluate and shows each one a scoring form on a **5-point scale, 1 to 5**
(the instruction says 0 to 5 for efficiency; the software standardizes on 1 to 5). Each option **must show
its description**:

| Score | Level | Guidance shown on the form |
|---|---|---|
| 5 | خیلی خوب محقق شده (excellent) | Beyond the standard; the factor fully achieved, with quality |
| 4 | خوب محقق شده (good) | Above expectations; the factor achieved well |
| 3 | متوسط / قابل قبول (acceptable) | The basic, expected standard met as usual |
| 2 | ضعیف / کمتر از انتظار (weak) | The factor partly achieved; needs real improvement |
| 1 | محقق نشده (not achieved) | Not achieved, or far below the minimum standard |

### 4.3 Calculating the scores
Each factor has a weight. The score chosen on the form, 1 to 5, says what share of that weight the person
earns: the score ÷ 5.

| Score | Level | Share of the weight |
|---|---|---|
| 5 | Excellent | 100 % |
| 4 | Good | 80 % |
| 3 | Acceptable | 60 % |
| 2 | Weak | 40 % |
| 1 | Not achieved | 20 % |

1. **Points on a factor** = weight × score ÷ 5. For example, a factor with weight 8 scored *good* (4) earns
   80 % of its weight: 8 × 4 ÷ 5 = **6.4 of 8**.
2. **Efficiency score** = the points on all the efficiency factors added up, out of the total of their
   weights. It is shown as points out of the total, with the percentage in brackets, e.g.
   **45 of 60 (75 %)**.
3. **Effectiveness score** = the same for the effectiveness factors, e.g. **32 of 40 (80 %)**.
4. **Total performance score** = efficiency % × efficiency share + effectiveness % × effectiveness share.
   With a 50 / 50 split: 75 × 50 % + 80 × 50 % = **77.5 %**. (With 75 / 25 it would be
   75 × 75 % + 80 × 25 % = 76.25 %.)
5. **More than one scorer:** each factor's score is first the average of the scorers' scores; for example
   4 and 3 give 3.5, which is 70 % of the weight. The calculation then goes on as above.
6. A factor weighted 0 is left out: it adds nothing to the points or to the total weight.

**Worked example: efficiency** (the 12 standard factors with their default weights)

| # | Factor | Weight | Score | Share of the weight | Points |
|---|---|---|---|---|---|
| 1 | Order and discipline | 3 | 4 (good) | 80 % | 2.4 |
| 2 | Time management | 3 | 4 (good) | 80 % | 2.4 |
| 3 | Following rules and regulations | 7 | 4 (good) | 80 % | 5.6 |
| 4 | Behavioural balance | 5 | 3 (acceptable) | 60 % | 3 |
| 5 | Loyalty and commitment to the organization | 8 | 4 (good) | 80 % | 6.4 |
| 6 | Teamwork | 5 | 4 (good) | 80 % | 4 |
| 7 | Focus and accuracy | 3 | 3 (acceptable) | 60 % | 1.8 |
| 8 | Conscientiousness and follow-through | 9 | 4 (good) | 80 % | 7.2 |
| 9 | Speed of work (output) | 7 | 3 (acceptable) | 60 % | 4.2 |
| 10 | Creativity and suggestions | 1 | 4 (good) | 80 % | 0.8 |
| 11 | Satisfaction of clients and colleagues | 3 | 4 (good) | 80 % | 2.4 |
| 12 | Learning and teaching others | 6 | 4 (good) | 80 % | 4.8 |
| | **Total** | **60** | | | **45 of 60 (75 %)** |

**Worked example: effectiveness** (the 4 standard factors, weights 12, 10, 10 and 8)

| # | Factor | Weight | Score | Share of the weight | Points |
|---|---|---|---|---|---|
| 1 | Achieving results | 12 | 4 (good) | 80 % | 9.6 |
| 2 | Meeting key expectations | 10 | 5 (excellent) | 100 % | 10 |
| 3 | Impact | 10 | 3 (acceptable) | 60 % | 6 |
| 4 | Quality of results | 8 | 4 (good) | 80 % | 6.4 |
| | **Total** | **40** | | | **32 of 40 (80 %)** |

**Result** (split 50 / 50): efficiency **45 of 60 (75 %)**, effectiveness **32 of 40 (80 %)**, total
75 × 50 % + 80 × 50 % = **77.5 %**.

## 5. The organization's rules
- **Who is evaluated:** full-time staff with at least **3 months'** service; the system must filter out
  or warn about people with less.
- **Evaluation frequency:** chosen per company: **once a year** (Farvardin to Esfand), **every 6 months**
  (the two halves of the year, as in the instruction, and the default), **every 3 months** (the four
  seasons) or **every month**. **20 days before** a period ends (10 for monthly evaluation), the system
  notifies HR to open it, and scoring can start. Each period is scored by **20 days after** it ends
  (**10 days** for monthly evaluation). Changing the frequency applies from the next period.
- **Eligibility:** three months' service by the end of the period.
- **Scorers:** each person has up to three scorers: the supervisor (always), set in the person's
  record, and up to two more, set by HR or the CEO for all active staff or for a department. Each scores separately; the person's result is the average of
  the scores given by the deadline, and the supervisor's score alone is enough. There is no approval
  step: HR is notified each time a scorer completes a person's scoring. A company that has connected its
  own AI has it as a **fourth scorer** (section 8.3).
- **Under 50 %:** a total under 50 % is recorded as **poor performance**. Twice in a row, the system
  raises an alert to review continued employment, for the HR committee, the supervisor or unit manager
  and the CEO.

## 6. The modes side by side
| | Mode A (Custom) | Mode B (Standard) | Mode C (AI-built) |
|---|---|---|---|
| Efficiency factors | Number and titles entered by the user | The 12 fixed factors (titles locked) | Suggested by the company's AI, accepted by HR |
| Effectiveness factors | Number and titles from the job descriptions | The 4 standard factors | Suggested by the company's AI, accepted by HR |
| Factors suggested by the AI | Can be added, once HR accepts them | Can be added beside the fixed factors, once HR accepts them | The whole set |
| Factor weights | 1–10 by the user; 0 allowed; total shown | Weights on the fixed factors (default total 60); 0 allowed; total shown | 0–10, given by HR on accepting; total shown |
| Efficiency / effectiveness split | 50 / 50 or the user's own | 50 / 50 or the user's own (e.g. 75 / 25 without job descriptions) | 50 / 50 or the user's own |
| Result | Efficiency and effectiveness as points out of their total weight (with %); total = efficiency % × efficiency share + effectiveness % × effectiveness share | The same | The same |

## 7. Process flow
**Mode A**
1. Enter the number and titles of the efficiency factors.
2. Weight each efficiency factor (1–10, or 0); the total is shown.
3. Enter the number and titles of the effectiveness factors (from the job descriptions).
4. Weight each effectiveness factor (1–10, or 0); the total is shown.
5. The efficiency / effectiveness split (50 / 50 or custom), set in Settings.
6. Enter the people and score each on the 5-point scale, with the level descriptions shown.
7. Output: efficiency and effectiveness scores as points out of the total weight (with the percentage),
   and the total performance score (section 4.3).

**Mode B**
1. Load the 12 fixed efficiency factors (titles locked).
2. Weight them (default total 60; 0 allowed).
3. Effectiveness with the 4 standard factors.
4. Weight the 4 effectiveness factors; the efficiency / effectiveness split is set in Settings.
5. Enter the eligible people (3 months' service or more) and score each 1 to 5, with the level descriptions shown.
6. Output: efficiency and effectiveness scores as points out of the total weight (with the percentage),
   and the total performance score (section 4.3).

**Mode C**
1. The company starts with no factors.
2. The company's AI suggests efficiency and effectiveness factors, each with a weight and a reason.
3. HR accepts each suggestion with a weight from 0 to 10, or rejects it; the efficiency / effectiveness
   split is set in Settings.
4. Score the eligible people 1 to 5, as in the other modes.
5. Output: as in the other modes (section 4.3).

## 8. Additions after v1.1
### 8.1 Mode C: AI-built factors
The company's own AI, once connected by the system administrator, suggests the whole set of factors:
each with its group (efficiency or effectiveness), title, description, a weight from 1 to 10 and the
reason. Nothing is used until HR accepts it. Mode C can be chosen only once the company's AI is
connected. Changing to it removes the current factors, in open periods too, with their scores; closed
periods keep theirs.

### 8.2 Factors suggested by the AI in modes A and B
In modes A and B the company's AI can suggest factors to add. HR sees them at the top of the Factors
page with the AI's reason, and is notified when new ones arrive. HR accepts each with a weight from 0 to
10, or rejects it. An accepted factor is marked **AI** and can be reweighted or deleted later; in mode B it
sits beside the 12 + 4 fixed factors, whose titles stay locked. The AI can't suggest a factor that
exists, is waiting, or was rejected.

### 8.3 The company's AI as a fourth scorer
A company's own AI can score every person as a **fourth scorer**, beside the supervisor and the two other
scorers. It knows each person only by name and personnel ID, scores every factor 1 to 5 with a reason,
and counts equally in the average (section 4.3, point 5). Nobody waits for it: a person's result doesn't
need its score. HR can switch it off for the whole company, a department or a person; its scores for them
in open periods are then removed. Whoever sees the second and third scorers sees the AI's scores and
reasons too. The setup is described in the AI scorer guide.

### 8.4 Changes to the factors and reopening periods
- Every change to the factors (weights, new, deleted or accepted factors, another mode) reaches the open
  periods, and their results are recalculated. A completed score sheet that misses a newly weighted
  factor goes back to its scorer. Closed periods keep their own copy.
- HR or the CEO can reopen a closed period within **one month** of closing it; after that only the system
  administrator can.

<!-- status: kept in the repository, left out of the PDF -->
## Differences from the app today (internal)
The app follows v1.1 for the performance part, with the additions in section 8.
<!-- /status -->
