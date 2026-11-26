# Workspace acceptance

**PASS** production build, TypeScript, 17 domain tests and 15 Chrome journeys. A separate scoped Chrome run verified copy and log of a local email draft, and confirmed that opening a preview does not create a presentation record. There is no standalone lint script.

## Browser personas

| Persona | Result and evidence |
| --- | --- |
| Non-technical marketing agency | PASS in Chrome. Provisioned sign-in, independent client creation, Shopify recommendation, pricing, edited presentation and scoped revision. |
| Agency salesperson | PASS in Chrome. Contact and conversation persist. The proposal can wait for a response, preserve a follow-up, and hold agreement for a client condition. An explicit presentation record saves the offer and fee. |
| Technical consultancy | PASS in Chrome. The Swiftline requirement resumes agreement after review. The approved project chooses resources, configures access, passes tests, recovers from a failed deployment and blocks Live on failed final verification. |
| Consultancy without engineers | PASS in Chrome. Consultation and implementation help remain distinct, simulated and contextual. Applying the example partner quote updates agency costs. |
| Client manager | PASS in Chrome. Harbor recovery precedes the evidence-based extension, and the original Live record remains. |
| Returning agency owner | PASS in independent Chrome. Invalid and expired credentials have recovery, first-time profile resumes after refresh, returning sign-in skips profile, and an Inbox item opens its proposal and persists as read. |

Independent agents completed baseline audits for entry, commercial work and project delivery. They completed post-change credential and Inbox checks before their review sessions stopped. Fresh Chrome contexts covered the remaining post-change persona routes. These are simulations of user objectives.

## Functional checks

| Area | Result |
| --- | --- |
| Entry and client records | PASS. Existing credentials, invalid credentials, local renewal, invitations, duplicate warning, name-only creation, contact history, route recovery and refresh. |
| Discovery and catalogue | PASS. Ranked candidate, honest unavailable website and unsupported file, insufficient information and no fit, custom path, repeatable template selection. |
| Pricing | PASS. $1,500 delivery cost and $4,000 fee yield $2,500 gross profit and 62.5% margin. Invalid figures and negative margin recovery exercised. |
| Presentation and decision | PASS. Saved headline appears in client view, internal economics stay private, opening the view leaves the response pending, and the condition and follow-up survive refresh. |
| Agreement and project | PASS. Technical review resumes the pending agreement, stale scope expires prior technical evidence, and revised terms require renewed acceptance. |
| Release and maintenance | PASS. Ready-made, configurable and custom patterns, missing permissions, retry, failed final verification and evidence-based expansion covered. |
| Inbox and navigation | PASS. Notifications open their records. Browser Back, refresh and direct links preserved. |

One isolated script reached the first Shopify recommendation in five deliberate UI actions and 451 ms from a loaded client list. The independent baseline measured the same five actions and 467 ms in a separate run. These measurements exclude reading and decision time.

## Heuristic review

Representative desktop and narrow routes were compared with the reference board. Severity describes the defect observed before correction.

| Heuristic | Assessment |
| --- | --- |
| Visibility of status | Major. Added awaiting, conditional and verification states. Inbox preserves read status. |
| Match with the real world | Major. Agency access is provisioned, client records are separate from opportunities, and implementation belongs to the project. |
| Control and freedom | Major. Previewing leaves the presentation unrecorded until the user confirms. Back and saved drafts support stopping and resuming. |
| Consistency | Major. Active proposal, requirement and project actions use a shared footer. Workspace navigation uses consistent selection. |
| Error prevention | Critical. Failed post-deployment verification blocks Live. Duplicate and outdated agreement cases remain gated. |
| Recognition | Major. Client identity, task names and saved progress are visible in contextual navigation. |
| Efficiency | Minor. Old Clients and proposal deep links still resolve. Inbox opens the active record directly. |
| Minimalist design | Major. Standalone Proposals navigation removed. Pricing, client presentation and delivery each have a primary purpose. |
| Error recovery | Major. Invalid credentials, expired demo access, test/deploy errors and support unavailability have recovery paths. |
| Help and documentation | Minor. Contextual developer requests and a documented NitroCloud handoff remain available. |

Keyboard **PASS** for tested modal focus containment and labelled controls. Full keyboard-only workflows, screen-reader use, external MCP compatibility and human task timings are **NOT TESTED**. Browser storage, authentication, client authorization, support responses, deployments and verification are local demonstrations.
