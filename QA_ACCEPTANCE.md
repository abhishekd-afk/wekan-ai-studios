# Acceptance — demo-readiness refinement (2026-11-27)

**PASS** `npm run build` (TypeScript + Vite) · **PASS** `npm test` 25/25 domain tests · **PASS** `npm run test:browser` 11/11 Chrome journeys (screenshots in `review/after/`). There is no lint script in this project (NOT TESTED).

## Persona journeys (automated, real Chrome, fresh state each)
| Persona | Covered | Result |
| --- | --- | --- |
| A · Non-technical marketing agency | Shopify merchant → sources → profile → adaptive questions → recommendation → blueprint → evidence → economics (negative margin recovered) → scope + feasibility → interactive demo → branded presentation, present mode → client view without economics | PASS |
| B · Technical consultancy | Existing logistics requirement skips discovery → developer consultation answers feasibility → agreement → acceptance → delivery path, access → failed test → retest → failed deployment → retry → failed verification → re-verify → live | PASS |
| C · AI automation agency | CSV import (5 rows, invalid and duplicate handled) → Ledgerline → paperwork-specific questions → Document Processing recommended | PASS (browser-pane run; import also automated) |
| D · Agency salesperson | Waiting state with who acts → price objection → leave out a feature → feasibility re-reviewed → re-finalize → present revised → conditional approval → condition blocks agreement until met | PASS |
| E · Client manager | Degraded live solution → restoration playbook → resolved → evidence-based expansion as a separate opportunity; live solution preserved | PASS |
These are simulated persona runs scripted from objectives, not real customer validation.

## Independent reviewer agents (fresh browsers, objectives only, no source access)
| Reviewer | Initial verdict | Consequential findings → fixed |
| --- | --- | --- |
| A + C (owner, automation agency) | A PARTIAL, C PARTIAL | Client deck showed internal discovery answers and agency-only guidance → evidence has client-facing wording, internal items never reach slides. Typed notes ignored for a sparse client → notes always become evidence. Delivery quote couldn't be accepted → quotes apply from any stage and report the new margin. Carrier classified as a shop ("serving retailers") → industry-first, frequency-based classification. Generic "sofa" copy, “Logistics's”, duplicate primary on empty Clients, feasibility primary that did nothing, unstable question count, redundant catalogue question → fixed. |
| B + D + E (consultancy, salesperson, client manager) | B PASS, D PASS, E PARTIAL | Health check passed with a mistyped address → verified against the expected address; resolving requires naming who confirmed. Over-budget cost had no action → explain-to-client and revise-estimate actions. Requirement path showed a “don't sell when” condition as an exclusion, cut text mid-word, put unscoped requirements in the agreement, and had no connector task → fixed (gaps offered as “Add to scope”, connector tasks added). Test fixes forced a trip back through setup → fix inline and retest. Go-live-date condition couldn't be carried into delivery → conditions are “before signing” or “part of the agreement”. Scope revision skipped pricing → returns to pricing when cost or price inputs changed. Signature fields were prefilled → now empty. |
Fixes were verified by the automated suite and new regression tests; the reviewers were not re-run after the fixes (NOT TESTED).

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
- Independent reviewers were not re-run after their findings were fixed.
- Discovery analysis, website reading, assistance, client access, tests, deployment and verification are labelled simulations. No live LLM, crawler, email, payment or NitroCloud calls.
