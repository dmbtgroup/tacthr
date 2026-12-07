# The company's AI as a scorer

A company's own AI can score every person as a **fourth scorer**, beside the supervisor and the two other
scorers. It counts equally in each factor's average; nobody waits for it.

## Setting it up
1. **System administrator:** on the platform page, open the company (pencil), and under **AI scorer** choose
   **Add AI**. RASAD shows an **address (URL)** and a **code**, once. Give both to the company's IT team.
2. **Company:** add RASAD to the AI.
   - *AI with connectors (Claude, ChatGPT and others):* add a custom connector with the address. When the
     RASAD page opens, enter the code.
   - *AI built by the company's developers:* call the address as an MCP server, sending the code as
     `Authorization: Bearer <code>`.

Never type the code into a chat with the AI. If it leaks, the system administrator chooses **New code**:
the old code and every connection made with it stop working. **Disconnect** stops the AI; scores it already
gave stay.

## What the AI can do
| Tool | What it does |
|---|---|
| `list_periods` | The company's open periods |
| `list_people` | The people to score in a period: personnel ID and name only, and whether the AI has scored them |
| `list_factors` | The factors that count in a period, with their weights |
| `submit_scores` | Scores for one person: every factor, 1 to 5, each with a reason; sending again replaces them |
| `list_company_factors` | The evaluation mode, the company's factors, and its suggestions waiting for HR or turned down |
| `suggest_factors` | New factors with a group, weight (1 to 10) and reason; each waits for HR |

It sees nothing else: no personal details, other scorers' scores, results, reports or salaries; no closed
periods and no other company.

## Factors suggested by the AI
The evaluation mode (**Settings → Evaluation mode**) is Standard, Custom or **AI-built**:
- **Standard / Custom**: the AI can suggest factors to add to the company's.
- **AI-built**: the company starts with no factors and the AI suggests the whole set. It can be chosen once
  the company's AI is connected.

Suggestions appear at the top of **Factors**, and HR is notified. HR accepts each with a weight from 0 to 10, or
rejects it. An accepted factor is added in open periods too, so completed score sheets open again for it; HR
can reweight or delete it later. Closed periods keep their factors.

## HR's switches
HR can stop the AI for the whole company or for departments (**Settings → AI scorer**), or for one person
(their staff record). Its scores for them in open periods are removed.

## Who sees the AI's scores
Whoever sees the second and third scorers: the AI is listed among the scorers, and its scores and reasons
appear with the others.
