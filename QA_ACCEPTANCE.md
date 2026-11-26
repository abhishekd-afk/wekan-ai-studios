# Acceptance results

Verified on 2026-11-26 against the dev server (`npm run dev`). Automated: `npm run build` ✓, `npm test` 15/15 ✓, `npm run test:browser` 13/13 ✓ (screenshots in `review/after/`).

Persona evaluations are **simulated**: five independent reviewer agents, each given only its persona's objective and the launcher URL (no navigation hints, no source access), drove a fresh headless Chrome. They are not real customer research.

## Persona simulations

| Persona | Objective | Result | Defects found → fixed |
| --- | --- | --- | --- |
| A · Non-technical marketing agency | Sign up, add Shopify retailer, find solution, understand pricing, present, negotiate, get implementation help | PASS (all parts unaided) | Tech-review gate assumed developers → developer review is now the default route for agencies without developers. Monthly economics were jargon → plain-language breakdown. The agreement could be prepared below target margin unnoticed → margin check before sending. An approved price could be changed silently → confirmation. "Agreement sent" was misleading → "Agreement ready". |
| B · Software consultancy | Logistics requirement → credible solution → feasibility → agreement → implement → deploy | PASS (incl. failed test, failed deploy, scope change after review, not-feasible) | Presenting with an outdated review → warning + confirm. "Feasible" with nothing checked → all checks required. Scope additions lowered margin silently → margin toast with link. Review conditions not in the agreement → added. Fixing a failed test took 3 extra clicks → fix setup inline in the test step. |
| C · Agency salesperson | Contacts, record a conversation, revise after objection, resume next step | PASS | Objection retyped → response notes reuse the latest logged call. Original version missing from revisions → kept. Phase-1 preview was wrong with nothing selected → fixed and Apply disabled. Banner re-offered phase 1 after revising → hidden. Add-contact draft lost on refresh → persisted. |
| D · Consultancy without developers | Opportunity, consultation, implementation help, revised economics | PASS (arithmetic reconciled: 42 h × $62.50 + $150 = $2,775 → after quote 8 h × $62.50 + $3,380 = $3,880) | Negative or empty effort hours accepted silently → validated. Demo notes ignored the client's industry → industry-matched. Effect of a partner quote unclear → explanation and target price. |
| E · Existing client manager | Review live solution, resolve issue, justified expansion; admin separation | PASS | Overrun left unexplained after the fix → guidance with actions. Reset was icon-only → labelled. Unknown link showed nothing → notice. Delivery copy wrong for a live project → fixed. |

## Acceptance checklist

| Item | Result |
| --- | --- |
| Signup, verification, org creation, invitation, sign-in/out feel conventional | PASS (browser) |
| Empty and existing workspaces are distinguishable | PASS |
| Adding a client does not force an opportunity | PASS (unit + browser) |
| Contacts, notes and communications persist | PASS (refresh verified) |
| Existing clients can start either commercial path | PASS |
| Recommendations are relevant and state facts vs assumptions | PASS |
| Template browsing leads to a proposal | PASS |
| Previews reflect the selected client (name, product type) | PASS |
| Pricing correct; reference $1,500 / $4,000 → $2,500 / 62.5% | PASS (unit + screenshot 12) |
| Negative margin offers recovery (target price, phase, reduce scope, break-even) | PASS |
| Feasibility resolves and resumes the pending agreement | PASS (self-review and consultation) |
| Approved proposals progress into a project | PASS |
| Rejection and revisions preserve client history | PASS |
| All three delivery paths | PASS for one-click (Harbor seed) and configure (Bloom, Swiftline). Custom path shares the configure code path (repo + tasks); not separately journey-tested |
| Failed tests and deployment recover | PASS |
| Successful deployment leads to maintenance | PASS |
| Follow-on proposals keep live solutions | PASS |
| Back, refresh and direct routes | PASS |
| Demo autofill and per-scenario reset | PASS |
| Immediate feedback on consequential buttons | PASS (toast, status or navigation everywhere tested) |
| One dominant action per state | PASS after the objection-state fix |
| Persona journeys complete without assistance | PASS (5/5 simulated) |

## Critical regressions

| Case | Result |
| --- | --- |
| Duplicate client (name variant, domain, double click) | PASS |
| Missing website / insufficient information | PASS (asks for detail; never claims to read unknown sites) |
| Unsupported integration | PASS (marked custom; invalidates the review) |
| No suitable template / opportunity | PASS (custom option; "no credible opportunity" with next steps) |
| Negative margin and invalid financial inputs | PASS |
| Scope changed after feasibility confirmed | PASS (review outdated; price changes don't invalidate it) |
| Pricing changed after acceptance | PASS (new version needed; deploy blocked) |
| Implementation before acceptance | PASS (projects exist only after acceptance; deploy gated on current acceptance) |
| Consultation pending / unavailable | PASS (action stays parked; self-review or ask again) |
| Missing authorization | PASS (test fails with a fix action) |
| Failed tests and deploy retry | PASS |
| Refresh during incomplete workflows | PASS (drafts, discovery, deploy progress) |
| Duplicate clicks | PASS (client, contact, call, assistance request, phase, acceptance → one record) |
| Maintenance issue and follow-on proposal | PASS |

## Not tested / known limits
- Visual comparison against Vercel and Linear was by inspection of rendered screenshots, not pixel review.
- Screen-reader and keyboard-only passes: NOT TESTED beyond labelled controls and focus styles.
- All external operations are simulations (see README "Boundaries").
