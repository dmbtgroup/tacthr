# Use cases

Who uses the system and what for. Each use case has a card: who does it, the goal, what starts it, what
must be true first, the main steps, the alternatives and exceptions, the result, and the process and
page it belongs to ([Processes](PROCESSES.md), [Data entry](DATA-ENTRY.md)).

## Actors
| Actor | Who | Does |
|---|---|---|
| System administrator | The provider's administrator | Creates and suspends client companies, connects a company's AI, sets the prices |
| HR / CEO | The company's HR, or its CEO | Staff, scorers, users, factors and periods |
| CEO / board | The CEO or the board | The year's salary figures, the CEO score, probation salaries, salary approval | <!-- salary -->
| Scorer | The person's supervisor (always) and up to two more people, set for everyone or a department | Scores the people they are a scorer for |
| Manager / supervisor | Anyone with a team | Sees their team's results and reports |
| Employee | Any staff member with a sign-in | Sees their own results |
| Any user | Any of the above | Signs in and changes their password |
| Company's AI | The company's own AI assistant, connected by the system administrator | Scores everyone as a fourth scorer and suggests factors |
| System | The application itself | Checks, copies, calculates, averages and sends notifications and alerts |

## Use case diagrams
![Company and staff](usecases/uc_a_company_staff.svg)

![Factors and periodic evaluation](usecases/uc_b_evaluation.svg)

![Salary and bonus](usecases/uc_c_salary.svg) <!-- salary -->

![Results and reports](usecases/uc_d_results.svg)

![The company's AI and the platform](usecases/uc_e_ai.svg)

## Company and staff

### UC-01 · Create a client company
| | |
|---|---|
| Actor | System administrator; System |
| Goal | A new client company can start using the system |
| Trigger | A new client signs up |
| Preconditions | The short name isn't used by another company |
| Main steps | 1. The administrator chooses customer or demo company and enters the name, short name, evaluation mode (Standard, Custom or AI-built), evaluation frequency, allowed active staff, languages and the first user (name, email, password).<br>2. The system creates the company with the instruction's default factors (none in the AI-built mode) and the first user with the HR role.<br>3. The administrator sends HR their email and temporary password. |
| Alternatives and exceptions | Short name taken or not valid: the system asks for another. A company can later be suspended: nobody signs in, its data is kept. |
| Result | The company exists with its factors and an HR user |
| Process / page | Process 1 (Setting up a client company) · Data entry, section 1 (Companies) |

### UC-02 · Add or edit a person
| | |
|---|---|
| Actor | HR / CEO |
| Goal | Keep a person's staff record complete and correct |
| Trigger | Someone joins, or their details change |
| Preconditions | Signed in as HR or CEO |
| Main steps | 1. HR opens the staff page and adds a person, or chooses the pencil on a row.<br>2. HR enters or changes the details: names, personnel no., job title, department, supervisor, start date, full-time and the other staff fields.<br>3. The system checks the fields and saves. |
| Alternatives and exceptions | Personnel no. or national ID already used: refused. A supervisor that would make the person their own supervisor, directly or through others: refused. More active staff than the company's allowed number: refused; HR contacts the system administrator. |
| Result | The person is on the staff list; eligibility for evaluation follows from the start date and full-time |
| Process / page | Process 2 (Staff and user accounts) · Data entry, section 3 (Staff) |

### UC-03 · Import staff from Excel
| | |
|---|---|
| Actor | HR / CEO; System |
| Goal | Add or update many people at once |
| Trigger | First set-up, or a yearly update |
| Preconditions | An Excel sheet in the agreed import columns |
| Main steps | 1. HR uploads the sheet.<br>2. The system checks every row, adds new people and updates existing ones by personnel no., creates missing departments and links supervisors.<br>3. The system reports what was added and updated. |
| Alternatives and exceptions | A row in error stops the import and is shown with its reason; HR fixes the sheet and imports it again. An import that would take active staff beyond the allowed number is refused as a whole. |
| Result | The staff list matches the sheet |
| Process / page | Process 2 (Staff and user accounts) · Data entry, section 3 (Staff: Excel import) |

### UC-04 · Choose a person's supervisor
| | |
|---|---|
| Actor | HR / CEO |
| Goal | Decide who scores a person first |
| Trigger | A person is added, or their supervisor changes |
| Preconditions | The supervisor is an active staff member |
| Main steps | 1. HR opens the person's record.<br>2. HR chooses the supervisor, who is always the first scorer.<br>3. The record also shows the second and third scorers, if any; they are set only with **Scorer for everyone** (UC-05).<br>4. The system saves. |
| Alternatives and exceptions | Someone who would become their own supervisor, directly or through others: refused. With no second or third scorer, the supervisor alone scores. |
| Result | The person's first scorer is set, used from the next period opened |
| Process / page | Process 2 (Staff and user accounts) · Data entry, section 3 (Staff) |

### UC-05 · Set a scorer for everyone
| | |
|---|---|
| Actor | HR / CEO; System |
| Goal | Make one person the second (or third) scorer of everyone, or of a department, in one go |
| Trigger | HR wants the same extra scorer across the company or a department |
| Preconditions | The scorer is an active staff member |
| Main steps | 1. HR chooses **Scorer for everyone** on the staff page.<br>2. HR picks the scorer, then whether they are the second or third scorer, and all active staff or one department, and saves.<br>3. The system sets that scorer for everyone in scope except the scorer themselves. |
| Alternatives and exceptions | Someone in that scope already has a second (or third) scorer: on save the system shows the current scorer's name, second or third, and everyone or the department, and asks whether to replace them. **Replace** sets the new scorer for everyone in scope; closing the question changes nothing. |
| Result | The scorer is set on every profile in scope |
| Process / page | Process 2 (Staff and user accounts) · Data entry, section 3 (Staff: scorer for everyone) |

### UC-06 · Mark a person as left
| | |
|---|---|
| Actor | HR / CEO |
| Goal | Stop evaluating someone who has left, without losing their history |
| Trigger | A person leaves, or employment ends after poor performance (UC-15) |
| Preconditions | The person is active |
| Main steps | 1. HR edits the person and unticks **Active**.<br>2. The system keeps all their evaluations. |
| Alternatives and exceptions | — |
| Result | The person is no longer added to new periods; their history stays in the reports |
| Process / page | Process 2 (Staff and user accounts); Process 5 (Poor performance follow-up) · Data entry, section 3 (Staff) |

### UC-07 · Create a user account
| | |
|---|---|
| Actor | HR / CEO |
| Goal | Let someone sign in |
| Trigger | A scorer, manager or employee needs to use the system |
| Preconditions | For managers and employees, a staff record without an account |
| Main steps | 1. HR enters the name, email, role, staff record and a password.<br>2. The system creates the account.<br>3. HR sends the person their email and temporary password. |
| Alternatives and exceptions | Email already used in the company: refused. Nobody can remove their own access. |
| Result | The person can sign in with the rights of their role |
| Process / page | Process 2 (Staff and user accounts) · Data entry, section 4 (Users) |

### UC-08 · Sign in and change the password
| | |
|---|---|
| Actor | Any user |
| Goal | Use the system safely |
| Trigger | First sign-in, or whenever the user wants |
| Preconditions | An active account in an active company |
| Main steps | 1. The user opens **Sign in** and enters their email and password, with *Keep me signed in* if wanted.<br>2. With a temporary password, the user first chooses their own (10 characters or more).<br>3. The system opens the user's company; with accounts in several companies, the user chooses one, and can switch later from the company name at the top. The system administrator goes to the platform.<br>4. Later, on **My account**, the user can enter the current password and a new one. |
| Alternatives and exceptions | Wrong email or password: refused. 5 wrong passwords: the account waits 15 minutes. Forgotten password: HR sets a new temporary one. Suspended account or company: no sign-in. |
| Result | The user is signed in with their own password |
| Process / page | Process 2 (Staff and user accounts) · Data entry, section 4 (Users: My account) |

## Factors and periodic evaluation

### UC-09 · Set up the evaluation factors
| | |
|---|---|
| Actor | HR / CEO; System |
| Goal | Decide what people are scored on, and how much each counts |
| Trigger | Before the first period, and at the yearly review |
| Preconditions | The company's evaluation mode is set (Settings, or by the system administrator) |
| Main steps | 1. Custom (mode A): HR enters the efficiency factors and the effectiveness factors (from the job descriptions) and weights each 1-10.<br>2. Standard (mode B): the system loads the 12 standard efficiency factors and the 4 standard effectiveness factors; HR adjusts their weights.<br>3. AI-built (mode C): the factors come from the company's AI, accepted by HR (UC-25).<br>4. The efficiency / effectiveness split, set in Settings, is shown; it can't be changed here.<br>5. The system shows each group's total weight and checks every group. |
| Alternatives and exceptions | A weight of 0 leaves a factor out. A group with no factor weighted: refused. **Restore defaults** puts back the instruction's factors (not in the AI-built mode). In any mode the company's AI can suggest more factors (UC-25). Changing the mode in Settings asks for confirmation, then replaces the factors with the new mode's, in open periods too. |
| Result | Factors ready for the next period; open periods follow the change and their results are recalculated; closed periods keep their own copy |
| Process / page | Process 3 (Setting up the evaluation factors) · Data entry, section 5 (Factors) |

### UC-10 · Open a period
| | |
|---|---|
| Actor | HR / CEO; System |
| Goal | Start the evaluation of a period |
| Trigger | 20 days before the period ends (10 for monthly), the system notifies HR (UC-12) |
| Preconditions | The period ends within 20 days (10 for monthly), or has ended, and isn't open yet; factors are set |
| Main steps | 1. HR chooses the period and opens it.<br>2. The system copies the factors, adds everyone eligible (full-time, three months' service by the period's end) with their scorers, and sets the deadline 20 days after the period ends (10 for monthly evaluation). |
| Alternatives and exceptions | Someone without a supervisor has no scorer: HR sets one (UC-02, UC-04). |
| Result | Every scorer has the people they score waiting for them |
| Process / page | Process 4 (Periodic performance evaluation) · Data entry, section 6 (Evaluations) |

### UC-11 · Score a person
| | |
|---|---|
| Actor | Scorer |
| Goal | Give a person their scores for the period |
| Trigger | A period is open |
| Preconditions | The user is one of the person's scorers, and not the person themselves; before the deadline |
| Main steps | 1. The scorer opens the person's scoring form.<br>2. The scorer gives 1 to 5 on every efficiency and effectiveness factor, reading each option's description, and may add notes.<br>3. The system shows the efficiency, effectiveness and total scores as the scorer goes.<br>4. The scorer chooses **Complete**. |
| Alternatives and exceptions | **Save** keeps a draft to finish later. **Complete** needs every score. Each scorer scores separately. |
| Result | This scorer's scoring of the person is complete; HR is notified (UC-12) |
| Process / page | Process 4 (Periodic performance evaluation) · Data entry, section 6 (Evaluations: scoring form) |

### UC-12 · Send notifications
| | |
|---|---|
| Actor | System; received by HR / CEO and scorers |
| Goal | Keep HR informed and remind whoever still has something to do |
| Trigger | A period is about to end, a scoring is completed, or something is missing before the deadline |
| Preconditions | A period is open |
| Main steps | 1. 20 days before a period ends (10 for monthly), the system notifies HR that it is time to open it.<br>2. When a scorer completes a person's scoring, the system notifies HR: "*person*'s scoring has been completed by *scorer*".<br>3. The system notifies each scorer who hasn't completed when the period opens and again in the last 5 days before the deadline; in those days HR is told how many scorings are still missing.<br>4. When the scores are due and the supervisor's is missing, the system notifies the supervisor and HR. |
| Alternatives and exceptions | No reminders once a person's result has been calculated. |
| Result | HR sees progress without asking; scorers know what is left |
| Process / page | Process 4 (Periodic performance evaluation) |

### UC-13 · Average and calculate the results
| | |
|---|---|
| Actor | System |
| Goal | Turn the scorers' scores into the person's result |
| Trigger | All the person's scorers are done, or the deadline has passed |
| Preconditions | The supervisor's scoring is complete |
| Main steps | 1. For each factor, the system averages the scores of the scorers who completed.<br>2. It calculates each factor's points (weight × score ÷ 5), the efficiency and effectiveness scores as points out of the total weight with the percentage, and the total (specification, section 4.3).<br>3. It checks for poor performance (UC-15). |
| Alternatives and exceptions | If one or both of the other scorers didn't score, the supervisor's score alone is used. The company's AI counts like any other scorer when it has scored (UC-24); nobody waits for it. Without the supervisor's score, no result: the supervisor and HR are notified (UC-12). |
| Result | The person's result for the period; each scorer's own scores stay on record for HR |
| Process / page | Process 4 (Periodic performance evaluation) |

### UC-14 · Close the period
| | |
|---|---|
| Actor | HR / CEO |
| Goal | Make the period's results final |
| Trigger | Everyone's result is in |
| Preconditions | No result missing |
| Main steps | 1. HR checks the period's progress.<br>2. HR closes the period. |
| Alternatives and exceptions | Results still missing: HR follows them up first. HR or the CEO can reopen the period within one month of closing it; after that only the system administrator can reopen it. |
| Result | Results final; they feed the reports and the ranking |
| Process / page | Process 4 (Periodic performance evaluation) · Data entry, section 6 (Evaluations) |

### UC-15 · Follow up poor performance
| | |
|---|---|
| Actor | System; HR / CEO, with the supervisor, unit manager and CEO |
| Goal | Act on a person who performs poorly twice in a row |
| Trigger | A person's period result is under 50 % |
| Preconditions | The result has been calculated (UC-13) |
| Main steps | 1. The system records poor performance.<br>2. If the previous period was also under 50 %, the system alerts HR, the supervisor, the unit manager and the CEO.<br>3. HR holds a meeting on continuing the employment.<br>4. HR records the decision and marks the alert done. |
| Alternatives and exceptions | Decision to continue: an improvement plan is recorded. Decision to end the employment: the person is marked as left (UC-06). |
| Result | The decision is on record and the alert is closed |
| Process / page | Process 5 (Poor performance follow-up) |

## Results and reports

### UC-16 · See own results
| | |
|---|---|
| Actor | Employee |
| Goal | Know how they were evaluated |
| Trigger | A period is closed |
| Preconditions | Signed in, linked to their staff record |
| Main steps | 1. The employee opens their own page.<br>2. They see their results per period (efficiency, effectiveness, total) and their trend. |
| Alternatives and exceptions | Each scorer's own scores aren't shown, only the average. |
| Result | The employee sees their own results only |
| Process / page | Reports, section 3 (Person report) |

### UC-17 · See reports and ranking
| | |
|---|---|
| Actor | Manager / supervisor; HR / CEO |
| Goal | Compare people and departments over time |
| Trigger | Whenever needed |
| Preconditions | Signed in |
| Main steps | 1. The user opens the reports.<br>2. They see results by department, each person's trend over the periods, the ranking by period or year, and the scores per factor. |
| Alternatives and exceptions | Managers see only their own team; HR and the CEO see everyone. |
| Result | Results compared across people, departments and periods |
| Process / page | Reports, sections 1–3 (organization, department and person) |

<!-- salary -->
## Salary and bonus

### UC-18 · Set the year's figures
| | |
|---|---|
| Actor | CEO / board |
| Goal | Fix the figures every salary is calculated from |
| Trigger | The start of the Persian year (salaries due 31 Farvardin) |
| Preconditions | The labour office's minimum wage is known |
| Main steps | 1. The board enters the minimum wage, the maximum salary and the bonus base.<br>2. The system works out A = maximum − minimum. |
| Alternatives and exceptions | Maximum below the minimum: refused. Changing the figures later needs every salary approved again. |
| Result | The year's figures are set |
| Process / page | Process 6 (Yearly salary and bonus) · Data entry, section 7 (Salaries and bonus) |

### UC-19 · Open a salary year
| | |
|---|---|
| Actor | HR; System |
| Goal | Prepare everyone's salary for the year |
| Trigger | The year's figures are set |
| Preconditions | The year isn't already open |
| Main steps | 1. HR opens the salary year.<br>2. The system copies each person's salary factors from the year before, with one more year of experience. |
| Alternatives and exceptions | — |
| Result | A salary record for every active person |
| Process / page | Process 6 (Yearly salary and bonus) · Data entry, section 7 (Salaries and bonus) |

### UC-20 · Enter a person's salary factors
| | |
|---|---|
| Actor | HR; System |
| Goal | Have each person's salary calculated correctly |
| Trigger | A salary year is open |
| Preconditions | The person has a salary record |
| Main steps | 1. HR enters or updates education, experience, skill, job difficulty, job rank and sensitivity.<br>2. The system adds last year's average performance, calculates the salary (minimum wage + A × the sum of the seven percentages) and the bonus (base × performance coefficient), and flags a salary above the maximum. |
| Alternatives and exceptions | A score outside its level's range: refused. Performance under 50 %: no bonus. |
| Result | The person's salary and bonus are calculated |
| Process / page | Process 6 (Yearly salary and bonus) · Data entry, section 7 (Salaries and bonus: salary form) |

### UC-21 · Give the CEO score or probation salary
| | |
|---|---|
| Actor | CEO / board |
| Goal | Add the CEO's judgement to each salary |
| Trigger | The salaries are calculated |
| Preconditions | The person's salary factors are in |
| Main steps | 1. The CEO gives the CEO score, 0-20 %.<br>2. The system recalculates the salary. |
| Alternatives and exceptions | Someone on probation: the CEO sets the probation salary instead (not below the minimum wage, no bonus). |
| Result | The salary is complete and ready for approval |
| Process / page | Process 6 (Yearly salary and bonus) · Data entry, section 7 (Salaries and bonus) |

### UC-22 · Approve salaries and close the year
| | |
|---|---|
| Actor | CEO / board |
| Goal | Make the year's salaries and bonuses final |
| Trigger | The salaries are complete |
| Preconditions | Every salary has its factors and CEO score |
| Main steps | 1. The board reviews the salaries.<br>2. The board approves them one by one, or all complete ones at once.<br>3. The board closes the salary year. |
| Alternatives and exceptions | A salary isn't right: HR revises its factors (UC-20) and it comes back for approval. |
| Result | Salaries and bonuses final, ready to pay |
| Process / page | Process 6 (Yearly salary and bonus) · Data entry, section 7 (Salaries and bonus) |
<!-- /salary -->

## The company's AI and the platform

### UC-23 · Connect the company's AI
| | |
|---|---|
| Actor | System administrator; company's AI |
| Goal | Let the company's own AI score its staff and suggest factors |
| Trigger | The company asks for it |
| Preconditions | The company has no AI yet (one per company) |
| Main steps | 1. On the platform page the administrator opens the company and chooses **Add AI** with a name.<br>2. The system shows the MCP address and a code, once.<br>3. The administrator gives both to the company.<br>4. The company adds RASAD to its AI: as a connector with the address, entering the code on RASAD's sign-in page, or, for an AI built by its developers, sending the code as a Bearer token. |
| Alternatives and exceptions | The code leaks: **New code** stops the old code and every connection made with it. **Disconnect** stops the AI; scores it already gave stay. |
| Result | The company's AI can list the open periods, people and factors, score, and suggest factors |
| Process / page | Process 1 (Setting up a client company) · Data entry, section 1 (Companies: AI scorer) |

### UC-24 · The AI scores a person
| | |
|---|---|
| Actor | Company's AI; System |
| Goal | Add the AI's view to each person's result as a fourth scorer |
| Trigger | A period is open |
| Preconditions | The AI is connected and HR hasn't switched it off for the person |
| Main steps | 1. The AI lists the open periods, the people to score (name and personnel ID only) and the factors.<br>2. It sends a score from 1 to 5 for every factor of a person, each with a reason.<br>3. The system saves the scores as the fourth scorer's and recalculates the person's result. |
| Alternatives and exceptions | A missing factor, a score outside 1-5 or a missing reason: refused. Sending again replaces the AI's scores. HR switches the AI off for the company, a department or the person (UC-26): its scores in open periods are removed. |
| Result | The AI's scores count equally in the person's average; whoever sees the second and third scorers sees them, with the reasons |
| Process / page | Process 4 (Periodic performance evaluation) · Data entry, section 6 (Evaluations) |

### UC-25 · Review the factors the AI suggests
| | |
|---|---|
| Actor | Company's AI; HR / CEO; System |
| Goal | Let the AI propose what people are scored on, with HR deciding |
| Trigger | The AI sends suggestions; HR is notified |
| Preconditions | The AI is connected |
| Main steps | 1. The AI reads the evaluation mode and the company's factors, and suggests new ones: group, title, description, weight 1-10 and reason.<br>2. HR sees them at the top of the Factors page.<br>3. HR accepts each with a weight from 0 to 10, or rejects it.<br>4. The system adds accepted factors, marked AI, in open periods too, and recalculates their results. |
| Alternatives and exceptions | A factor that exists, is waiting or was rejected can't be suggested again. At most 40 wait at once. In the AI-built mode the AI suggests the whole set. Accepted factors can be reweighted or deleted later. |
| Result | The company's factors include the ones HR accepted |
| Process / page | Process 3 (Setting up the evaluation factors) · Data entry, section 5 (Factors: suggested by the AI) |

### UC-26 · Switch the AI scorer off or on
| | |
|---|---|
| Actor | HR / CEO; System |
| Goal | Decide whom the company's AI scores |
| Trigger | HR doesn't want the AI to score someone, a department or anyone |
| Preconditions | The company has an AI |
| Main steps | 1. HR unticks the company or departments in **Settings → AI scorer**, or **Scored by** in a person's record.<br>2. The system removes the AI's scores for them in open periods and recalculates their results. |
| Alternatives and exceptions | Ticking again lets the AI score them from then on. |
| Result | The AI scores only the people HR allows |
| Process / page | Process 4 (Periodic performance evaluation) · Data entry, sections 2 (Settings) and 3 (Staff) |

### UC-27 · Set the prices
| | |
|---|---|
| Actor | System administrator |
| Goal | Keep the public price list up to date |
| Trigger | The prices change |
| Preconditions | Signed in as system administrator |
| Main steps | 1. On the platform page, in **Pricing**, the administrator edits the staff ranges and, for each evaluation frequency, the yearly price in toman and in dollars.<br>2. The administrator sets the first-year discount (0 shows none).<br>3. The system shows the new prices on the pricing page and the home page at once. |
| Alternatives and exceptions | The last range has no upper limit. |
| Result | Visitors see the current prices |
| Process / page | Pricing chapter |
