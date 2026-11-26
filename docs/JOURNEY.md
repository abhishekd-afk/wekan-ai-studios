# Client journey (source of truth for UX structure)

Navigation: **Overview · Clients · Projects · Templates** (settings and sign-out live in the account menu). Selecting a client expands the sidebar into that client's journey map for one opportunity; other opportunities are a picker above it. Code: `src/lib/journey.ts` (stages, states, fingerprints, actions) and `src/app/journey/*` (screens).

| # | Stage | Steps (one purpose, one primary action each) | Completion |
| --- | --- | --- | --- |
| 1 | Discovery | Their business · Current systems · Business problems · Opportunities (1 recommended + ≤2 alternatives + custom) · Validate with client (≤3 questions) · Review discovery | "Confirm discovery" → "Discovery complete!" |
| 2 | Solution & presentation | Recommended solution · Template (explicit choice, compare, custom) · Solution preview (illustrative) · Business value · Client presentation (slide editor, present mode, client view/PDF) · Project economics · Client pricing · Final review | "Finalize the solution" → "Your solution is ready!" |
| 3 | Technical scope | Functionality · Integrations · Architecture (diagram → details) · Data & security · Effort & deliverables · Feasibility & sign-off (self-review or developer) | "Confirm technical scope" → "Scope locked in!" |
| 4 | Agreement & approval | Share proposal · Client feedback (yes / yes-if / changes / no / no answer yet) · Requested changes (only when asked) · Prepare agreement (create → mark as sent) · Client approval (record signature) | "Deal won!" → project created |
| 5 | Build | Setup & access · Build tasks | "Built!" |
| 6 | Launch | Test · Client sign-off · Deploy & go live (deploy → check → go live) | "You're live!" |
| 7 | Maintain & grow | Health & usage · Issues (playbook) · Feedback & growth (evidence-based expansion = new opportunity) | ongoing |

## States
Completed · In progress · Needs attention · Waiting for client · Upcoming · Skipped (discovery, when started from a requirement/template) · Closed (declined).

- A stage is *completed* only when explicitly confirmed. Confirmation stores a fingerprint of what was confirmed (discovery data; commercial terms + template + value + slides; scope + review). If that changes later, the stage becomes **Needs attention** and must be reconfirmed — e.g. adding a feature in Technical scope reopens the Solution package because price/effort changed. Agreement can't be shared while either is unconfirmed.
- Draft / generated (Prepared for you) → reviewed (step ticked) → confirmed (stage) → shared → waiting for client → client decision → signed (recorded acceptance). These are separate records; clicking a button never implies client approval.
- Each opportunity has its own journey; multiple opportunities per client progress independently. Expansions start a new opportunity linked to the live project, which is never modified.
- Every step persists in localStorage; refresh, back/forward and direct links resume exactly where the user was. Visiting a stage without a step resumes at the first unreviewed step.

## Help
Every step's action bar has one contextual help link ("Not sure this is the right opportunity?", "Want an expert to review this price?", "Discuss this with a developer"…). It opens an on-demand sheet with three distinct options: ask a quick question (rule-based, grounded in the opportunity; suggested changes require Apply + confirm), developer consultation, implementation help (simulated; quotes can be applied to costs). No persistent chat column.
