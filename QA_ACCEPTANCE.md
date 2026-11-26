# Acceptance and review

The suite drives the local app in installed Chrome through Playwright. Sales follows one proposal from discovery through delivery. Logistics, custom delivery, the one-click fixture, live maintenance, administration and discovery edge cases start in fresh browser contexts. These results apply to the local prototype.

## Functional acceptance

| ID | Result | Browser evidence |
| --- | --- | --- |
| T01 | PASS | The launcher opens signup, an empty workspace, an existing workspace, a live client and Admin. |
| T02 | PASS | Valid demo signup opens organization setup. |
| T03 | PASS | The new owner signs out and back into the created workspace. |
| T04 | PASS | Double submission opens the created workspace once. |
| T05 | PASS | The empty workspace offers **Add your first client** with no existing client rows. |
| T06 | PASS | Demo autofill populates visible inputs and leaves submission to the user. |
| T07 | PASS | The existing Bloom & Co. record opens its discovery state. |
| T08 | PASS | Bloom & Co. returns a guided product discovery recommendation from supplied context. |
| T09 | PASS | Swiftline's known requirement opens shipment tracking in Prepare. |
| T10 | PASS | Partial validation leaves exploratory assumptions visible in Prepare. |
| T11 | PASS | Each of the four template filters returns matching offers. |
| T12 | PASS | Shopify template details disclose catalogue assets and merchant permissions. |
| T13 | PASS | The Shopify offer opens preparation for the selected new client. |
| T14 | PASS | Bloom & Co. gets a product shortlist and its associated walkthrough. Swiftline, Cedar & Finch and the CRM offer show their own examples. |
| T15 | PASS | Architecture shows the selected catalogue and comparison components. |
| T16 | PASS | Editable price, direct costs, target margin, presales and maintenance recalculate. |
| T17 | PASS | A $1,000 quote explains the $500 loss and shows a $1,500 break-even and a smaller phase option. |
| T18 | PASS | The opaque client dialog and downloaded presentation exclude private cost, margin and presales fields. Chrome generates a print PDF. |
| T19 | PASS | Approval proceeds to agreement, discussion saves an objection and rejection closes the proposal. |
| T20 | PASS | The objection control appears after **Needs further discussion** and price prompts a smaller phase. |
| T21 | PASS | The applied phase updates scope and fee, and the approved architecture no longer includes the removed widget. |
| T22 | PASS | The agreement names Northstar Digital and Bloom & Co. and shows the phased scope and $2,500 fee. |
| T23 | PASS | Build remains locked until confirmed external acceptance is recorded. |
| T24 | PASS | Changing the fee to $2,700 locks Build again and retains the accepted $2,500 version. |
| T25 | PASS | A developer consultation saves reviewed stage and project context. |
| T26 | PASS | Implementation assistance saves a distinct request, shows unconfirmed availability and returns to the stage. |
| T27 | PASS | Lumen Dental's one-click simulation requires approved FAQ configuration and release checks. |
| T28 | PASS | Swiftline cannot open release checks with an unfinished Build checklist. |
| T29 | PASS | Cedar & Finch reaches verified demo release with documentation, a validated repository URL and completed tasks. |
| T30 | PASS | Missing access and functional failure each show remediation and can be retested. |
| T31 | PASS | A simulated deploy failure is recoverable and a separate verification gates Live. |
| T32 | PASS | Retry after refresh retains the carrier configuration. |
| T33 | PASS | Harbor's health and budget gap are visible. An unrelated note fails, and the owner-approved remediation allows resolution. |
| T34 | PASS | An evidenced extension opens Prepare and preserves the released scope and accepted terms. |
| T35 | PASS | Browser Back and Forward restore template and client routes, and valid direct routes open their project stages. |
| T36 | PASS | Refresh retains deployment failure, deferred discovery and the follow-on proposal. |
| T37 | PASS | Confirmed reset clears the named fixture and pending signup. Other scenario progress is preserved. |
| T38 | PASS | An invited member lacks Admin access and cannot open another scenario's client in the admin fixture. |
| T39 | PASS | Admin creates an agency and member, previews and copies a local invitation, and saves catalogue and agreement defaults. |
| T40 | PASS | Sign-out returns to demo sign-in and the existing email can reopen the workspace. |

## Critical edge cases

| Situation | Result | Observed recovery |
| --- | --- | --- |
| Website inaccessible | PASS | An unrecognized website leaves editable client context available. |
| Insufficient information | PASS | Discovery asks what the business sells and where people spend time. |
| Unsupported extraction | PASS | A PDF is attached for reference and the pasted-description field remains available. |
| No relevant opportunity | PASS | Unmatched text shows a no-match state and lets the user change context. |
| Existing software meets the need | PASS | Discovery explains the existing coverage and allows deferral or revised context. |
| No matching template | PASS | An unusual known request opens a custom proposal. |
| Unverified integration | PASS | Cedar & Finch starts with required technical assessment and offers a contextual consultation. |
| Unknown client value | PASS | Pricing shows potential qualitative benefit and asks for a verified baseline. |
| Negative margin | PASS | The loss, break-even and smaller-phase option are visible. |
| Invalid financial input | PASS | Negative fees and a 100% target cannot be saved. Zero fees show unavailable margin. |
| Price objection | PASS | An agency can compare, price and apply a smaller phase. |
| Scope changes | PASS | Proposed scope, fee and retained asset carry into the next agreement and Build. |
| Client rejects proposal | PASS | The local proposal closes, Build stays locked and the client remains available for revision. |
| Agreement not accepted | PASS | Direct navigation to Build shows the agreement gate. |
| Material agreement changes | PASS | A fee change requires renewed acceptance and preserves the accepted version. |
| Missing authorization | PASS | Test fails with missing access and the flow requires remediation before release. |
| Assistance availability unknown | PASS | Both requests are saved locally with their context and a return to the current stage. |
| Tests fail | PASS | Access and functional failures present a remediation field and can be retested. |
| Deployment fails | PASS | Refresh retains the failure, and retry retains checked settings. |
| Live release degrades | PASS | Harbor presents tests and restoration first, and checks confirmation before resolution. |
| Usage costs increase | PASS | Harbor explains the $37 gap and identifies request volume, model, credit use and configuration as review inputs. |
| No evidence for expansion | PASS | Harbor offers no extension after recorded demand is set to zero. |
| Refresh midway | PASS | Saved negotiation, discovery and release states remain usable. |
| Duplicate primary action | PASS | Double-clicks on organization creation and client discovery yield one result. |
| Leaving during processing | PASS | Navigating from an active test safely clears pending execution before a fresh run. |
| Invalid client URL | PASS | An unavailable client offers a return to Clients. |

## Persona review

| Persona | Local task | Review feedback and disposition |
| --- | --- | --- |
| Non-technical agency owner | Find a Shopify opportunity | Independent baseline found competing entry actions and the absence of a fit check. The browser pass reached Bloom & Co.'s recommendation and carried uncertainty into preparation. |
| Agency salesperson | Present, negotiate and secure acceptance | Independent review found readable internal margins through the preview backdrop at laptop width. The opaque preview fixed the exposure. Browser checks covered pricing drafts, the export, a price objection, revised terms and renewed acceptance. |
| Technical agency developer | Deliver a logistics solution | Independent baseline found an editable route behind **Approved architecture** and competing launch actions. Browser checks verified a read-only architecture, access and functional remediation, failed deployment, retry and verification. |
| Consultancy without engineers | Prepare and deliver custom work with assistance | Independent baseline found ambiguous help choices. The browser pass used two distinct requests, a reviewed export scope, a revised quote, a runbook and a validated repository URL. No request left the browser. |
| Existing client manager | Repair a live issue and propose an extension | Independent baseline found that an unrelated remediation note could pass and that agreement history was lost on expansion. Browser checks covered explicit authorized remediation, no extension without evidence and preservation of the release and agreement. |
| NitroStack administrator | Manage an agency and settings | Independent checks completed creation, double submission, member edits and agreement defaults. Findings on whitespace validation, cross-role routing and signup reset were fixed and covered in Chrome. |

Independent agents completed baseline reviews and part of the final review. Remaining final paths were exercised in fresh browser contexts after the separate agent reviews hit their execution limits. Simulated reviewers and automation establish no real-user, conversion or willingness-to-pay results.

## Visual and technical evidence

- The desktop captures show 18 primary screens. Browser assertions check overflow at 1,440 and 1,024 pixels across those states and keyboard entry focus at 1,440, 1,024 and 390 pixels on the launcher. The client dialog, pricing and maintenance were inspected visually. See the [screenshot index](review/PULL_REQUEST.md#before-and-after).
- One timed checkpoint browser run took 146 ms from populated Clients to the first Bloom recommendation, including four scripted actions. That measurement excludes reading and decision time. Per-action 100 ms acknowledgement has no comprehensive timing result.
- Production build, TypeScript including unused-declaration checks, 10 domain tests and the Chrome acceptance suite passed. Chrome reported zero uncaught runtime exceptions. A separate lint script is unavailable.
- Native print dialog, production identity, external service integration and real deployment are **NOT TESTED**. The prototype uses recorded or simulated states. First-time human usability and commercial outcomes remain **NOT TESTED**.

The [browser suite](tests/browser.mjs) and [domain suite](tests/domain.test.mjs) reproduce the functional checks.
