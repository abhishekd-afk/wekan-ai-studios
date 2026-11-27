# Acceptance — demo-readiness refinement (2026-11-27)

**PASS** `npm run build` (TypeScript + Vite) · **PASS** `npm test` 24/24 domain tests · **PASS** `npm run test:browser` 11/11 Chrome journeys (screenshots in `review/after/`). There is no lint script in this project (NOT TESTED).

## Persona journeys (automated, real Chrome, fresh state each)
| Persona | Covered | Result |
| --- | --- | --- |
| A · Non-technical marketing agency | Shopify merchant → sources → profile → adaptive questions → recommendation → blueprint → evidence → economics (negative margin recovered) → scope + feasibility → interactive demo → branded presentation, present mode → client view without economics | PASS |
| B · Technical consultancy | Existing logistics requirement skips discovery → developer consultation answers feasibility → agreement → acceptance → delivery path, access → failed test → retest → failed deployment → retry → failed verification → re-verify → live | PASS |
| C · AI automation agency | CSV import (5 rows, invalid and duplicate handled) → Ledgerline → paperwork-specific questions → Document Processing recommended | PASS (browser-pane run; import also automated) |
| D · Agency salesperson | Waiting state with who acts → price objection → leave out a feature → feasibility re-reviewed → re-finalize → present revised → conditional approval → condition blocks agreement until met | PASS |
| E · Client manager | Degraded live solution → restoration playbook → resolved → evidence-based expansion as a separate opportunity; live solution preserved | PASS |
These are simulated persona runs scripted from objectives, not real customer validation. Independent reviewer agents were attempted in the previous round but stopped on a usage limit before reporting.

## Functional tests
| Test | Result |
| --- | --- |
| Provided credentials: invalid sign-in error; first-time setup; returning user skips it | PASS |
| Manual client addition independent of an opportunity; duplicate blocked; distinct demo data | PASS |
| Bulk import (valid, incomplete, invalid, duplicate; missing column message; no overwrite) | PASS (unit + browser) |
| Client selection opens the workspace, not onboarding | PASS |
| Adaptive discovery: different businesses → different questions and recommendations | PASS (unit) |
| Existing requirement skips discovery | PASS |
| Insufficient information / inaccessible website → reported, never claimed | PASS (unit) |
| No suitable opportunity / existing adequate solution → honest no-fit | PASS (unit: AI helpdesk demotes support) |
| Alternatives show trade-off labels | PASS |
| Template selected once at the blueprint, reused in delivery | PASS |
| Commercial evidence: sourced links, client facts separated, stance labels | PASS |
| Economics: $1,500/$4,000 → $2,500, 62.5%; $1,000 → −$500, −50%; zero price; target price; recurring contribution | PASS (unit) |
| Technical assessment outcome and return to the pending activity | PASS |
| Presentation gated on reviews; drafts labelled; edits, branding, order, present mode | PASS |
| Interactive demo and local demo link | PASS |
| Waiting for client: follow-ups saved; resumable | PASS |
| Conditional approval blocks agreement until met | PASS |
| Agreement from current scope/price; own template upload; export | PASS (template upload: manual) |
| Implementation blocked until acceptance | PASS |
| Tests, deployment and verification failures recover; config preserved | PASS |
| Refresh mid-journey resumes the same step | PASS |
| Mobile 390px: no horizontal scroll on key screens | PASS |
| Client-facing slides/evidence never contain agency economics | PASS (unit + browser) |

## Heuristic review (by inspection of rendered screens)
Visibility of status (panel, step dots, Saved, toasts) · real-world language · Back on every step and editable earlier steps · consistent action bar · error prevention (gated presentation, blocked implementation, disabled actions with reasons) · recognition (choices instead of free text) · Fill demo data · minimal screens · recovery paths on every failure · contextual help on every step. Major issues found and fixed during review: radio-role misuse on navigation choices, disabled-only feasibility CTA, unpersonalized previews, card overflow, affix misalignment.

## Not tested / limits
- Screen-reader pass and automated contrast audit: NOT TESTED.
- Independent persona agents this round: NOT RUN (previous attempt hit a usage limit).
- Discovery analysis, website reading, assistance, client access, tests, deployment and verification are labelled simulations. No live LLM, crawler, email, payment or NitroCloud calls.
