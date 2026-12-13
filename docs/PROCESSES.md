# Processes (BPMN)

The procedures for staff performance evaluation, drawn in BPMN 2.0. Each `.bpmn` file in
[`bpmn/`](bpmn/) opens in Camunda Modeler, bpmn.io or any BPMN 2.0 tool; the `.png` and `.svg` beside it
are pictures of the same diagram. Lanes show who does each step; gear boxes are steps the system does by
itself, hand boxes are steps done outside the system.

<!-- status: sources, kept in the repository, left out of the PDF -->
They follow the HR instructions (HR-WI-01, WI1202) and, for the factors,
specification v1.1 (the [specification summary](PERFORMANCE-SPEC.md)).
<!-- /status -->

<!-- status: kept in the repository, left out of the PDF -->
The diagrams are written by `scripts/docs/bpmn.py` and drawn by `scripts/docs/render.mjs`; change the
script, not the files. Persian versions are in [`bpmn/fa/`](bpmn/fa/) and [`fa/`](fa/); everything is
collected, in English and Persian, in [`procedures-specification-en.pdf`](procedures-specification-en.pdf) and
[`procedures-specification-fa.pdf`](procedures-specification-fa.pdf)
(built by `scripts/docs/pdf.mjs`).
<!-- /status -->

| # | Process | Who | File |
|---|---|---|---|
| 1 | Setting up a client company | System administrator, HR, the company's AI | `p1_company_setup.bpmn` |
| 2 | Staff and user accounts | HR / CEO, staff | `p2_staff_and_users.bpmn` |
| 3 | Setting up the evaluation factors | HR / CEO, the company's AI | `p3_factor_setup.bpmn` |
| 4 | Periodic performance evaluation | HR, scorers (the supervisor, up to two more and the company's AI) | `p4_half_year_evaluation.bpmn` |
| 5 | Poor performance follow-up | HR, supervisor, unit manager, CEO | `p5_poor_performance.bpmn` |
| 6 | Yearly salary and bonus | CEO / board, HR | `p6_salary_and_bonus.bpmn` | <!-- salary -->

The fields entered at each step are listed in [Data entry, page by page](DATA-ENTRY.md).

## 1. Setting up a client company
![Process 1](bpmn/p1_company_setup.png)

1. The system administrator creates the company: name, short name, evaluation mode, evaluation
   frequency, languages and
   the first user, who gets the HR role.
2. The system creates the company with the instruction's default factors (none in the AI-built mode) and
   the HR sign-in.
3. The administrator sends HR their email and temporary password.
4. HR signs in, chooses their own password and checks the efficiency / effectiveness split and languages.
5. If the company wants its own AI to score and suggest factors, the administrator adds the AI to the
   company and gives the company its MCP address and code, shown once. The company adds RASAD to its AI
   with them (see the AI scorer guide). The administrator can issue a new code or disconnect the AI at any
   time.

## 2. Staff and user accounts
![Process 2](bpmn/p2_staff_and_users.png)

1. HR adds people one by one, or imports an Excel sheet in the agreed import columns.
2. On import, the system checks every row, adds new people and updates existing ones by personnel
   number, creates missing departments and links supervisors. A row in error stops the import, to be
   fixed and imported again.
3. Each person has up to three scorers: their supervisor (always), set in the person's record, and up to
   two more. Each scores the person separately in every period. The second and third scorers are set
   only with **Scorer for everyone**, and are shown, not edited, in the person's record: HR chooses the
   person and whether it applies to all active staff or one department; the system sets it for each of them except the scorer themselves.
   If anyone in that scope already has a second (or third) scorer, the system shows who: the current
   scorer, second or third, and everyone or the department, and asks whether to replace them. If HR
   doesn't replace, nothing changes.
4. People who need to sign in get a user account: managers and employees are linked to their staff
   record. HR sends them their email and temporary password; they choose their own password when they
   first sign in, and the system opens their company.
5. People who leave are marked inactive, never deleted, so their history stays.

## 3. Setting up the evaluation factors
![Process 3](bpmn/p3_factor_setup.png)

Following specification v1.1, with the AI-built mode added after it. HR or the CEO chooses the mode in
Settings; changing it asks for confirmation first.
- **Custom (mode A, the organization's own factors):** HR enters the efficiency factors and the
  effectiveness factors (from the job descriptions), weighting each from 1 to 10, or 0 to switch it off.
- **Standard (mode B):** the system loads the 12 standard efficiency factors with locked titles; HR
  adjusts their weights (1 to 9, or 0). Effectiveness uses the 4 standard factors (achieving results, key
  expectations, impact, quality of results), weighted.
- **AI-built (mode C):** the company starts with no factors; the company's AI suggests the whole set.
- **Suggestions from the company's AI, in every mode:** the AI suggests factors, each with a group, a
  weight and its reason, and HR is notified. HR accepts each with a weight from 0 to 10, or rejects it. The
  system adds accepted factors, marked AI. In the Standard mode they sit beside the locked factors.
- In every mode the system shows the total of each group's weights, and the efficiency / effectiveness
  split. The split is set in Settings (default 50 / 50, e.g. 75 / 25) and is only shown here.

The factors are reviewed every year. Open periods follow every change to the factors, including a new
mode and accepted suggestions, and their results are recalculated; a closed period keeps its own copy. A
completed score sheet that misses a newly weighted factor goes back to its scorer.

## 4. Periodic performance evaluation
![Process 4](bpmn/p4_half_year_evaluation.png)

1. 20 days before an evaluation period ends (10 for monthly evaluation), the system notifies HR that it
   is time to open it, at the company's evaluation frequency: every year, 6 months, 3 months or month.
   HR opens it.
2. The system copies the factors, adds everyone eligible (full-time, three months' service by the
   period's end) and sets the deadline 20 days after the period ends (10 days for monthly evaluation).
3. Each of the person's scorers (from their profile: the supervisor and up to two more) scores them
   separately, from 1 to 5 on every factor (and effectiveness), and completes the scoring once every
   score is in.
   If the company has connected its AI, the AI scores everyone it is allowed to as a **fourth scorer**:
   every factor 1 to 5 with a reason, knowing each person only by name and personnel ID. HR can switch it
   off for the company, a department or a person; its scores for them in open periods are then removed.
4. Each time a scorer completes a person's scoring, the system notifies HR: "*person*'s scoring has been
   completed by *scorer*". No approval is needed.
5. The system notifies each scorer who hasn't completed when the period opens and again in the last 5
   days before the deadline; in those days HR is told how many scorings are still missing, and follows
   them up. When all the person's scorers are done, or the deadline has passed, the system averages the scores
   that were given: each factor's score is the average of the scorers who scored it, the AI counting
   like any other scorer. Nobody waits for the AI. If one or two of
   the other scorers didn't score, the supervisor's score alone is enough. Without the supervisor's
   score, the system notifies the supervisor and HR, and HR follows it up.
6. The system then calculates the results and checks for two periods in a row under 50 % (process 5).
7. When everyone's result is in, HR closes the period. Only then do its results feed the
   reports and the ranking.
8. Only the system administrator can reopen a closed period, e.g. to correct a score. A closed period
   can't be deleted, and no other period can be opened while one is open.

Nobody scores themselves. Only the average is the person's result; each scorer's own scores stay on
record for HR.

## 5. Poor performance follow-up
![Process 5](bpmn/p5_poor_performance.png)

1. When a person's period result is under 50 %, the system records poor performance.
2. If the previous period was also under 50 %, the system alerts HR, the supervisor, the unit
   manager and the CEO.
3. HR meets the supervisor, the unit manager and the CEO about continuing the employment.
4. HR records the decision: an improvement plan, or the end of employment (the person is marked
   inactive; their history stays). HR then marks the alert done.

<!-- salary -->
## 6. Yearly salary and bonus
![Process 6](bpmn/p6_salary_and_bonus.png)

1. At the start of the Persian year the board sets the minimum wage (labour office), the maximum
   salary and the bonus base; A = maximum − minimum. Salaries are due by 31 Farvardin.
2. HR opens the salary year; the system copies last year's factors for everyone, with one more year of
   experience.
3. HR enters or updates each person's education, experience, skill, job difficulty, job rank and
   sensitivity.
4. The system adds last year's average performance (completed periods), calculates the salary
   (minimum wage + A × the sum of the seven percentages) and the bonus (base × performance coefficient;
   nothing under 50 %), and flags salaries above the maximum.
5. The CEO / board gives the CEO score (0-20 %), or for someone on probation sets the probation salary
   (not below the minimum wage, no bonus).
6. If a salary isn't right, HR revises the factors; otherwise the board approves (one by one or all
   complete) and closes the salary year.
<!-- /salary -->
