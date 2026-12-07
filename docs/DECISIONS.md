# Decision log

| # | Decision | Why |
| --- | --- | --- |
| 1 | Rebuild the data model: Account → Membership → Organization → Client → Contact / Activity / Document → Proposal → Project | The previous `Client` held one selection, quote, contract and execution, so adding a client forced an opportunity and a client could have only one deal. HubSpot-style associations (company ↔ contacts ↔ deals) are the familiar model. |
| 2 | Navigation = Clients · Proposals · Projects · Templates · Settings | Recognisable CRM/PSA nouns. The internal stages (Discover…Maintain) became statuses and actions on objects, never labels. |
| 3 | Proposal status machine with one header action per status | One central idea and one dominant action per state (see `docs/SITEMAP.md`). Secondary actions live in the ⋯ menu or tabs. |
| 4 | Feasibility is an inline gate with `pendingAction` | Fixes the old "go back to a generic screen" deadlock: the agreement is generated automatically the moment a review (or a simulated consultation answer) is feasible. |
| 5 | Two fingerprints: technical (components, integrations) and commercial (scope, integrations, price, fees) | Price edits never invalidate a technical review; scope edits do. Material commercial changes after acceptance require a new agreement version and block deploy. |
| 6 | Hours are derived from enabled features (minus partner-delivered hours) | Scope and pricing can't drift apart; phasing and quotes propagate automatically. |
| 7 | Solution-specific value models (support, leads, conversion, processing, time, access) | No universal ROI formula. Every input is an editable, labelled estimate until marked "confirmed with the client". |
| 8 | Discovery is deterministic keyword/evidence matching with honest "couldn't read" reporting | Websites can't be crawled in a local prototype; seeded demo domains are labelled "demo observations". Thin input → ask for detail; no match → say so and offer next steps. |
| 9 | 25 candidate templates share 4 walkthrough renderers and one data shape | Repeatability over breadth; no 25 separate apps. Shopify gets a dedicated collection (4 templates). |
| 10 | Client presentation is a separate route that never renders cost, profit, margin, rates or hours | Confidential agency economics stay private (asserted in browser and unit tests). |
| 11 | Assistance = Developer consultation vs Implementation help, both simulated and labelled | Distinguishes advice from delivery. Implementation quotes become a direct cost and reduce agency hours once. |
| 12 | Delivery paths from the template: one-click, configure & deploy, custom build | One-click skips build; others require a repository link and build tasks. Deploy requires accepted terms, passing tests and ownership confirmation. |
| 13 | Each demo scenario has its own localStorage key; the launcher never writes data | Reset is per scenario and never corrupts another. |
| 14 | Kept React 18 + Vite + handwritten CSS + lucide; no router or state library | Small surface, no migration cost. Hash routes give back/forward/refresh/direct links. |
| 15 | Check current acceptance and readiness again before go-live | The agency may change terms after deployment. Technical scope changes also invalidate affected review, authorization and test evidence. |
| 16 | Keep historical contact names on logged activity and use a dedicated sample count for expansion | Client timelines remain readable after contact edits. An operational incident by itself supplies no evidence of commercial demand. |

## Assumptions (unverified, labelled in the UI)
- No NitroStack Agency Kit API, assistance service, OAuth broker or deployment API was available: verification email, client authorization, consultation answers, partner quotes, tests and NitroCloud deployment are simulations.
- Template economics come from the agency's own rate card, not market prices. Hosting/AI usage figures are placeholders to confirm against current NitroCloud pricing.
- "Documented API" means the third-party platform publishes an API (e.g. Shopify Admin, HubSpot); it does not mean a NitroStack-built connector exists.

## Evidence for capability claims
- NitroStack SDK, MCP tools/resources and interactive widgets; Studio inspection and testing; NitroCloud repository/ZIP deployment, environment variables, monitoring and hosted NitroChat: [SDK overview](https://docs.nitrostack.ai/docs/getting-started/overview), [Studio](https://docs.nitrostack.ai/docs/studio/overview), [Cloud](https://docs.nitrostack.ai/docs/cloud/overview), [Widgets](https://docs.nitrostack.ai/docs/getting-started/core-concepts/widgets).
- Public template directory lists community connections; it does not establish deployability of the candidate templates here: [Templates](https://nitrostack.ai/templates). Pricing context: [Cloud pricing](https://nitrostack.ai/cloud/pricing).
- Third-party APIs referenced by templates: [Shopify Admin API](https://shopify.dev/docs/api/admin-graphql), [HubSpot API](https://developers.hubspot.com/docs/api-reference/overview), [Salesforce REST](https://developer.salesforce.com/docs/platform/api-rest/guide/intro-rest.html), [Google Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).
- Interaction principles: [NN/g heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [EAST](https://www.bi.team/east-tool/methodology/), [COM-B](https://pmc.ncbi.nlm.nih.gov/articles/PMC3096582/); onboarding/workspace conventions from [Vercel accounts](https://vercel.com/docs/accounts) and [Linear workspaces](https://linear.app/docs/workspaces).

## Guided-journey overhaul (Nov 2026)
| Decision | Why |
| --- | --- |
| Replace tabbed proposal/project workspaces with a 7-stage, ~33-step guided journey per opportunity | One purpose and one primary action per screen; the journey map in the sidebar answers "where am I / what's done / what's next". Domain logic (economics, feasibility gate, agreements, delivery) is unchanged underneath. |
| Explicit stage confirmation + fingerprints instead of a workflow engine | Simplest mechanism that distinguishes generated vs confirmed and reopens downstream decisions when inputs change. |
| Template selection is its own step with recommended + ≤2 alternatives + custom | The agency must see and choose the template; Hick's law limits options. |
| Presentation = editable 11-slide narrative (today → problem → gap → solution → demo → value → fit → plan → investment → next) | Consultative-selling structure adapted per client; investment slide is always rendered from live pricing; no agency economics anywhere in slides. |
| Help is on demand per step (question / developer / implementation) | Contextual and discoverable without a persistent chat column. The assistant is rule-based and honest about being a prototype. |
| Template classifications: AI Assistants, Automation, MCP Apps, MCP Integrations; platforms are a filter | Shopify etc. are compatibility attributes, not solution types. |
| NGL-inspired visual language | Research access: Lazyweb, Screensdesign, Uiland and the founder podcast pages were reachable as text only — screen images weren't inspected (Uiland screens require sign-in; the YouTube talk wasn't reviewed). Visual choices follow NGL's publicly known style (vivid gradient, bold rounded type, single big CTA, celebratory feedback) plus GOV.UK task-list/check-answers patterns, which were read in full. |

## Demo-readiness refinement (Nov 27)
| Decision | Why |
| --- | --- |
| Professional Geist/blue system; consumer styling removed | Requested; financial figures and status use type and colour instead of containers. |
| Stable global nav + right-hand progress panel with a dependency list | Location, remaining work, prerequisites and "who are we waiting on" are visible without leaving the task. |
| Six stages; technical scope moved into proposal preparation | Pre-mortem: feasibility discovered after the pitch causes broken promises. The presentation can't be finalized until feasibility is recorded. |
| Template linked once at the discovery blueprint | Removes the repeated selection; delivery reuses it; scope shows commercial solution vs template vs connectors vs custom work. |
| Deterministic, context-dependent discovery (question banks per business type, answer-driven scoring, trade-off labels) | No credentials for a live LLM; avoids one generic response. Labelled "simulated analysis". |
| Evidence library limited to four verified sources with stance labels (Gartner 2024, Baymard, patient-booking surveys, Ship24) | No fabricated statistics; where no source exists the screen says so and invites the agency's own evidence. |
| CSV + minimal XLSX reader (built-in DecompressionStream), CSV export | Lightweight import without a spreadsheet platform or new dependency. |
| One local interactive demo reused in the deck, storyboard and demo link | Meaningful interaction for today's demo; no public URL or MCP endpoint is claimed. |

## v8 product transformation (Dec 2, 2026)
| Decision | Why |
| --- | --- |
| Replace proposal, agreement and negotiation stages with Explore → Earnings → Build → Test → Deploy → Maintain | Mandated. Sharing an interactive demo replaces the pitch; the founder records the client's yes with one action. |
| Open into onboarding; sign-in last and simulated | Value before commitment; one task on the first screen. |
| Server-side homepage reader (Vite plugin) with SSRF guards | Browser fetches are blocked by CORS, so the earlier "couldn't read" path was the norm. Reading on the server gives genuine, quotable observations. Needs approval for production (see review/v8). |
| One template definition drives demo, economics, tests and deployment | Capability toggles change hours, tool calls, required connections, tests and price together, with no drift. |
| Tests bound to a configuration fingerprint; price edits excluded | Pricing is a commercial decision and shouldn't force re-testing; capability, connection and approval changes must. |
| Resumable, idempotent releases | Double-clicks, refreshes and retries never create duplicate versions. A live version stays live until its replacement passes. |
| Hosting rates from per-app docs; model rates from the pricing page | The two published sources disagree on hosting. Logged as an approval item. |
| Billing counts verified live releases only, with Projected / Estimated / Sample / Invoiced labels | Prevents pipeline estimates or sample usage from reading as revenue. |

## v9 WeKan AI Kit experience (Dec 2, 2026)
| Decision | Why |
| --- | --- |
| Brand is WeKan AI Kit; NitroStack named only as hosting and in pricing | Mandated. Founders buy the outcome; infrastructure appears where it explains cost or architecture. |
| Agency questions removed from onboarding; builder defaults to "your team" and is editable in Economics | No agency questions before value is shown. |
| Adaptive intake capped at three, stopping when evidence is sufficient | Relevance with the fewest questions. Every question has an unsure option; custom answers are read for the same signals as notes. |
| "Possible fit" at score 2 with quoted evidence | One opportunity felt thin when the site had a real secondary signal (for example a loyalty club). Score-only matches without evidence stay hidden. |
| One continuous opportunity page with five sections; viewed and done tracked separately | Progress is visible without a wizard. Done needs an action (confirm the problem, touch the diagram, two demo turns or the tour, open two answers, ask one question). |
| Scripted helper instead of an LLM | No model credentials in a local prototype. Labelled "Scripted helper… It isn't a live AI model". Falls back to saying what it can answer. |
| Walkthrough is a labelled placeholder that plays the guided tour | No recorded video exists; a fake thumbnail with a duration would mislead. |
| Execution canvas shows business or technical detail, never reasoning or credentials | Inputs, outputs, status and estimated tokens are enough to explain MCP tool use. A checkbox simulates a single tool failure. |
| "How to pitch it" talking points removed | Pitch content was out of scope; the demo and share link do the selling. |
| Consultation and implementation assistance stay mutually exclusive | The cost model would otherwise double-count build hours. |
| Celebration copy uses measured active time only, and only under 10 minutes | "Use measured time, not fabricated timing." Longer sessions get neutral copy. |
| Registration step is persisted in the draft | An interrupted sign-in (reload, tab closed) resumes at the same step. |
| `portfolio` and `clientLedger` moved to `billing.ts` | Testable domain logic, consistent with the module rule. |

## v23 Onboarding playground and projects (Dec 4, 2026)
| Decision | Why |
| --- | --- |
| No onboarding questionnaire; confirmations and system questions move to Discover (superseded the one-question screen in v25) | Mandated: Introduction → Understanding → Opportunities → Reveal. Context comes from the findings editor instead. |
| "Not sure" widens to at least five possibilities and never yields a strong match | Asking to see the possibilities shouldn't narrow the choice or manufacture certainty. |
| Executable sandboxes for every template kind (chat, workflow, documents, approval/quote, briefing) | The playground has to do something real with the inputs. Business rules (consent, thresholds, discount limits, planted outliers) are computed, and the scenario checks test them. |
| Technical view and Explore overlay are mutually exclusive | One focal point. Opening one closes the other. |
| Compatible = same audience (team-facing or public-facing); compatible templates share a project | The simplest rule that keeps Medline's assistant and quote desk together and keeps a public chat out of an internal tool. **Needs validation**: alternatives are "one project per template" (simpler, more projects) or "agency chooses at save time" (flexible, one more decision before value). |
| Scope is owned by Discover; Build's configuration is read-only | One place to change scope, so economics, tests and the agreement can't drift. |
| Recorded scope and prices block Production only; Dev and Staging stay open | Agencies can build and rehearse before the client says yes, but nothing reaches Production on an unrecorded or stale scope. **Needs validation**: the stricter alternative is blocking all deployment. |
| Unknown client systems add 16 estimated hours as a custom connector | Illustrative and labelled. A real figure depends on the system's API. |
| Update solution creates a draft on the same record; live keeps serving until a verified Production release of the new configuration | Avoids duplicating records while keeping live untouched. |
| Walkthrough video is recorded in real time from the replay (WebM), with a labelled guided example when nothing was run | Honest: it only shows what the person did. MediaRecorder isn't available everywhere, so there's a fallback message. |
| Sell's Start building records the scope and prices, with no separate Ready to build step; Deploy offers "Use the current scope and prices" when they are stale | Mandated: no Ready to build section, a progression action enters Build. The record stays explicit and dated, and Production still checks it. |
| Problem edits re-rank with the problem text as a note, and each suggestion shows its strongest reason | Note evidence is weighted above site signals, so the user's own words visibly drive the list. |
| Onboarding playground opens full screen from a scaled, inert preview, with “Why this solution?” as a full-screen overlay | One focal point per screen; the playground state survives closing. |
| PDF brief is text-only and generated in the browser | No dependency or server. Layout is basic; Markdown is the editable source. |
| Old `solutions/` URLs and pre-project records are migrated into projects | Earlier stores stay readable; nothing is deleted. |
| Brand as WeKan AI Studios with the official WeKan logo (`public/brand/wekan.svg`) and “AI Studios” set beside it | Mandated. The logo is drawn unchanged from the official asset, without its tagline; no alternative logo or wordmark is generated. |
| The only credibility line is “Built on technology trusted by teams at” above NitroStack’s customer logos; no deployment count | The logos are NitroStack’s customers, not Studios’, and the line says so. Deployment statistics, testimonials and badges are excluded. |
| Exactly two prepared scenarios: Fill demo data is Star Health Insurance, from a labelled summary of its public homepage prepared on 6 Dec 2026; Try a sample client is the fictional Medline. IKEA is removed | Mandated. Star Health opportunities are hypothetical; nothing implies Star Health commissioned these solutions, confirmed these problems or connected systems. Advisors, calendars and policy wording are sample data. Prepared summaries never show the scanning line. |
| The reveal shows the app and its business artifact overlapping, with no video, elapsed time or pricing | The app the agency tried, and what it produced for the business. When nothing ran, the artifact is a prepared preview labelled as not run. The solution portrait was removed. |
| The experience runs in five acts (scene, try, run, result, impact) with a narrator separate from the product | The narrator explains; the real sandbox runs. The guided walkthrough drives the same widgets a person uses, and can be paused, resumed and restarted. |
| The client's product uses a blue accent (`--app`) inside the app frame; the WeKan shell keeps the red-orange primary | Separates the product being demonstrated from the guide around it. |
| No savings or productivity figures anywhere in onboarding; only measured run facts (steps, milliseconds) | Mandated, and nothing else is measurable in a sandbox. |
| The opportunity count is the real number of matches (Star Health gets two: Lead Qualification & Consultation Desk first, then Policy Knowledge Assistant) | The picker reflects ranking, not a fixed two. |

## v27 Authenticated experience: four stages, proposals and approval (Dec 6, 2026)
| Decision | Why |
| --- | --- |
| Projects move through four stages, Discover → Sell → Deliver → Live, each with one outcome and a few steps; eight-phase, Design, Manage and `sell/kit` links map forward (`legacyPhase`) | Mandated. Eight phases put build mechanics at the same level as selling; four stages match the conversion milestones (qualified opportunity, proposal approved, verified deployment, running). Nothing stored is lost. |
| Exactly two entry paths after sign-in: a real client resumes as a prefilled project; the sample (Medline) saves nothing and opens `projects/new?first`. No direct sign-in path | Mandated. Sample data must not become a fake client in a real workspace, and a real client must not be asked for anything twice. |
| A proposal is a versioned bundle of the four sales assets with a decision the agency records. Contracts, e-signature, negotiation, email sending and CRM stay out | The spec's proposal step (B2) conflicts with the earlier rule that proposals stay out of the served app. Resolved by keeping only what the founder already had (the sales kit) plus a dated decision; the legal and messaging parts stay out. **Needs validation.** |
| Generating before sharing updates the draft in place; once shared, changes create a new version and mark each asset Changed or Same; an unchanged scope is not re-versioned | Clients see what moved between versions without version noise from internal edits. |
| Production waits for the client's approval of the current proposal, which goes stale when the scope or rounded prices change; Development and Staging stay open | Replaces v23's recorded scope and prices with the client's recorded decision. Same trade-off as before: rehearse freely, ship only what was agreed. |
| Partial approval keeps the approved part as a new approved version and moves the rest to its own project | The approved work can start without losing the rest of the offer. |
| Discovery questions are asked only while an answer would change the recommendation, scope or price; the step is skipped when nothing is open | Question fatigue was the most likely early drop-off (see the [pre-mortem](PREMORTEM.md)). |
| Paid extras and Implementation Assistance are never preselected, for any team size; the old default that switched assistance on for agencies without developers is removed. "Suggested for you" is a label | Mandated: never preselect paid extras. NitroStack assistance rates are unpublished, so they are shown as illustrative. |
| Setup & access is simulated authorization or a copyable request for the client to grant access; no field accepts a password or key. Saving a draft no longer fills in setup | Mandated: never request real credentials. Setup now happens after approval, in Deliver, where it belongs. |
| The build is a deterministic assembly that fails with the failing step and its fix | Build failures must be explainable; nothing is fabricated, and the result is reproducible in tests. |
| Development, Staging and Production are prototype environment labels | NitroCloud's documentation doesn't describe staging or development environments. **Needs validation** against the real platform. |
| Swarm and multi-agent testing isn't offered | The spec asked for it after verifying availability; it isn't documented, so nothing claims it. |
| Every project page has one headline and one bottom-right primary action; the dock note (hidden since v23) is shown on project pages and says what's missing | The note carried the "2 selected" and blocked-step explanations but was invisible; it now explains a disabled button instead of leaving it silent. |
| Economics shows project totals only when a project has more than one solution | A single solution's totals duplicate its own columns. |
| Settings (profile, agency, branding, team and permissions, commercial defaults, notifications, security) and Help & support sit in the sidebar footer | Mandated placement. Values are stored locally; nothing is sent. |
| The demo workspace's sales record is seeded by `seedDemoSales`: three projects approved before delivery, one priced but not shared, and Juniper Dental's proposal shared and awaiting a decision | Every stage, including waiting on a client, can be shown from the demo. Dates are fixed so the demo is reproducible. |
| The product is branded WeKan AI Studios, not "Weekend AI Studios" as written in the spec | The spec's name conflicts with the mandated brand and official logo. Treated as a typo. **Needs confirmation.** |
| Star Health remains the primary scenario; IKEA is not re-added | The spec asked to keep IKEA, but an earlier mandate removed it (v26). The later mandate wins. **Needs confirmation.** |
| `Onboarding.tsx` is unchanged | Locked. Path A and Path B are handled after the existing save, in `App.tsx` and the workspace. |

## v28 Targeted refinement: intro, researcher, product experience, reveal (Dec 6, 2026)
| Decision | Why |
| --- | --- |
| The folding paper on the intro is replaced by one 280 × 84 illustration (an enquiry bubble becoming a compact app with a profile, then a quiet confirmation), played once in about 2.3 s and settled by any form interaction | Mandated. The fold read as decoration; the new motion shows what the product does. It has no text, beams or sparkles, and with reduced motion it starts in its final state. |
| The researcher's step queue advances on each finding's own `animationstart` event, and the findings are never held back for it | Mandated: synced to real render events, never delaying them. With reduced motion it starts finished; below 520 px wide it is hidden. |
| The opportunity preview and the experience use Star Health's public colours and type in the simulated app (`clientBrand.ts`), with no logo, and are labelled "Independent solution preview · sample data". The WeKan shell keeps its own brand | Mandated personalisation without implied endorsement. Manrope isn't loaded (no external fonts), so the app falls back to Geist. |
| The experience has four acts: scene (one action, "Experience the product"), the product, outcome and comparison. The run, result and impact acts are folded into the product and the outcome | Mandated. Time goes into the product; the outcome and the comparison are entered only by the user's choice. |
| "See the business impact" depends on `outcomeOf` reading the validated sandbox state, not on a counter of messages or clicks; cancelling the consultation removes it, and failed traces never count | Mandated per-template completion. The space is reserved, so it appears without moving the layout. |
| The insurance desk keeps one enquiry in memory and applies corrections in place (members, parents, sum, city, priorities, preference), with a live panel, cover cards, sourced policy information, a calendar, a focused confirmation dialog, rescheduling and cancellation | Mandated depth. Every policy statement is a general point from Star Health's public pages (checked 6 Dec 2026) with links; no premium, term, eligibility or underwriting outcome is stated; premium and eligibility questions go to an advisor. Advisors, calendars and appointments are sample data. |
| Unsupported questions get "I don't have enough verified information" and change nothing; weather or news questions no longer change the city | Prevents invented intelligence and false corrections. |
| Suggestion chips come from the conversation state, never repeat what was already asked, and disappear while a form, slot choice or confirmation is open | Mandated. After booking they offer only changing or cancelling. |
| The comparison is illustrative (no savings or times) and keeps the human review step; its footer is exactly "Back to product", which keeps the session, and "Close" | Mandated. |
| The reveal shows a product-archetype emblem for every template (consultation or qualified profile, sourced answer, catalogue, quote or approval, onboarding document, follow-up, briefing) with the client's initial and accent; with no run it says "Prepared preview · not run" | Mandated; nothing claims execution that didn't happen. The reveal copy is unchanged. |
| `Onboarding.tsx` changed only for these three illustrations | The prompt explicitly supersedes the earlier lock for these items; the journey, steps and copy are untouched. |

## v28 Targeted refinement: workspace (Dec 6, 2026)
| Decision | Why |
| --- | --- |
| Projects open with a 68 px icon rail (labels as tooltips) and a 208 px stage navigation, leaving about 1,100 px for the work at 1440 wide; expanding or collapsing is remembered separately for projects and the rest of the workspace. Below 881 px the stages become a drawer | Mandated. The full sidebar and stage list together left the work cramped. |
| The project header is one compact row: back link, client, project name and the next step | Mandated compact header. |
| A project's next step sits in an opaque footer bar along the bottom of the work area, with the page padded so the last fields and controls clear it | The floating button covered the last editing controls on Scope at every size. |
| Running onboarding again for a client and solution that already have a project reopens that project with its history and says so; a genuinely new project starts with nothing confirmed or deployed | Investigated the live-version warning after onboarding: it was the existing project's real history shown under a "new project" welcome. History isn't altered; the welcome is no longer shown for it. |
| The template picker closes with a visible button or Escape, and returns focus to the button that opened it | Mandated. |
| The proposal shows a commercial review, then the four resources with actions that do what they say (watch, download, open, copy link, read or download the PDF, copy or download Markdown, review or download the estimate); its one action is Continue | Mandated. Nothing is sent from the app. |
| Continue asks "Has [client] approved the proposal?": Approved (or only part of it), Requested changes (routes to Solutions, Scope, Economics or Proposal), Rejected (put on hold or close the opportunity; nothing is deleted). Closing the question records nothing | Mandated. |
| Build no longer asks for Automated, Extension or Custom; a custom connector is only offered as the fix for a failing build step | Mandated. |
| A new project starts with Existing client (searchable) or New client; leaving the form creates nothing | Mandated. |

## v29 Follow-up pass on the v28 refinement (Dec 6, 2026)
| Decision | Why |
| --- | --- |
| The researcher is redrawn as a waist-up editorial portrait (bob haircut, coral knit, open notebook, visible pencil) at 176 × 204, with a soft fade at the bottom instead of a full standing figure | At full height the face was about 30 px wide and the expression couldn't read. The choreography is unchanged: one mark per finding on its own `animationstart`, then review, smile and nod; reduced motion starts finished; hidden below 520 px. |
| A question that mentions a family member ("is diabetes covered for my dad?") never changes who needs cover; only statements do ("just my parents now") | Found in testing: the question silently turned a six-person family enquiry into "My parents · 2 people". |
| An explicit comparison ("compare", "vs", "difference") gets a side-by-side table before the category cards; the cards stay for choosing what to discuss | Mandated comparison widget. Every cell paraphrases the cited public guidance; no premium, term or eligibility is stated. |
| The assistant refers to the customer in the second person ("For your parents"), never echoing the customer's own labels ("For my parents") | Wording bug found in testing. |


## v30 Requested changes, rejection and the solution brief (Dec 6, 2026)
| Decision | Why |
| --- | --- |
| "Requested changes" records the decision and opens a focused page, `projects/<id>/sell/revision` ("What would [Client] like to change?"), in three steps: describe (request, links, file names and sizes, extra requirements), clarify, review. It isn't in the stage list and redirects to Client approval unless a draft exists or the last shared version asked for changes, so it can't be reached during initial Discovery | Mandated. Replaces the four routing buttons, which sent the agency to edit screens without saying what the request changed. |
| The analysis is a deterministic word match against the project's own catalogue (non-core capabilities, business-rule numbers, named systems for required integrations, approval wording, $ prices, monthly volumes, go-live wording, proposal wording, help requests), labelled "A word match, so check it". It asks only about the areas it matched or the agency adds, and skips what is already in place | There is no model in the prototype; pretending to understand intent would be dishonest. Links are never opened and file contents are never read: only names and sizes are kept. |
| Anything it can't place is shown as "Not something this solution does": a solution from another template is a separate project; anything else is recorded as a custom requirement with the quote pending; one- or two-word requests are too general to act on. Nothing is silently supported | Mandated ("do not silently invent support"). Economics already shows custom requirements as unpriced. |
| The review shows before → after for Solution, Requirements, Scope, Implementation, Economics (from `economics()` in pricing.ts, the same figures as Proposal · Economics) and the proposal assets that regenerate. Agency-set prices are kept unless the agency picks the new suggestion; implementation help is asked, never preselected | Mandated. Keeps the commercial decision with the agency. |
| "Confirm changes" computes everything on a copy (configuration, scope fingerprint, requirements, prices, a new unshared proposal version) and commits it in one write. On failure nothing is applied; the page offers Try again or Cancel the revision. Cancel discards only the draft | Mandated atomicity. Earlier versions and their decisions stay; no project is duplicated. |
| After a revision, Implementation is locked in the stage list ("Waiting for approval of the revised proposal") and its pages redirect to Client approval until the new version is shared and approved. Something already live is never locked | Mandated. Production was already gated on approval; this also stops setup and build on a scope the client hasn't seen. |
| Rejected offers Put on hold or Delete project. Delete needs a second, explicit confirmation naming the project ("can't be undone"), deletes only that project, its solutions and their expenses, keeps the client and its other projects, and isn't offered while a release is live. Close opportunity (archive) is gone from this choice | Mandated. Archived projects stay restorable from the projects list. |
| The solution brief keeps Read PDF, Download PDF and Copy Markdown; Download Markdown is removed | Mandated: redundant with Copy Markdown. |

## v30 Final incremental refinements (Dec 6, 2026)
| Decision | Why |
| --- | --- |
| The intro credit reads "Trusted by · NitroStack customers" above the same logos | Mandated "Trusted by". The logos are NitroStack's customers, not Studios', so the attribution stays visible. |
| The enquiry → app illustration is rebalanced (bubble and app window of comparable weight on one axis) and loops every 9 s with rests: the typing dots travel into the app, the slot fills, a tick lands, then it rests. It stays the same size and settles on any form interaction | Mandated loop. The bubble stays put during the loop so the composition never goes lopsided. |
| The researcher keeps her portrait and adds look up, a thinking brow, writing (wrist and forearm), a smile, review and nod, with blinking. After the analysis finishes she loops a decorative idle (think, review, smile) and writes nothing new | Mandated. New writing after the findings are shown would imply more research. |
| All three illustrations share one loop hook: they pause off-screen and in a hidden tab, have a small pause button (choice remembered as `wk-illustrations-paused`), stand still under reduced motion, and never take pointer events | Mandated shared animation rules. |
| The opportunities step fills the viewport and centres its content vertically. The preview height follows the viewport (360–540 px), so Continue stays visible at 1280 × 720 to 1728 × 900; typography is unchanged | Mandated breathing room without shrinking the content. |
| "Experience the product" opens a compact context dialog over the blurred product (context line, one sentence, "Let's begin", a discreet close) | Mandated. Copy comes from `values` in story.ts. |
| The product starts clean: the greeting and starter prompts only. Widgets appear when the conversation needs them ("Find cover for my family" opens a blank enquiry with Send disabled until the required answers are given). After a partial answer the assistant says "Noted." and asks for the next missing detail (amount, city, priorities), with chips | Mandated clean start and follow-up questions; repeating the full table after each short answer felt heavy. |
| On the first validated completion, the product dims for about 1.1 s and "See the business impact" gets a restrained ring. Focus isn't moved | Mandated attention transfer, with no focus stealing. |
| The impact screen reads What happened → What the business receives → Why it matters, beside the artifact from the session, with one emphasised phrase and no savings claim. Its one action is "See the comparison" | Mandated. Wording per solution lives in `values` in story.ts. |
| The comparison shows the conventional friction, what the solution handles, what the business receives and what people stay responsible for, then one value statement. It ends with "Back to product" and "Close" | Mandated. |
| "Why this solution?" drops its section navigation. The header keeps Ask about this solution and Close; one "Back to opportunities" ends the page; Escape still closes it | Mandated. |
| The reveal emblem gains a centred title bar, a status dot and a slow float and glint loop. The sign-in "Use another account" icon sits in a fixed 36 × 36 circle | Mandated. |
| User-facing stage names are Discovery, Proposal, Implementation and Operations. Routes and ids (discover, sell, deliver, live) are unchanged | Mandated. Old links keep working. |
| After sign-in, Client details opens with "Let's make this client-ready." and the refine-the-details line. Website and name are prefilled and editable, followed by the optional "Anything else we should know about your client?" with its helper | Mandated. Nothing already known is asked again. |
| Content sits 32–40 px after the stage navigation (`clamp(32px, 2.4vw, 40px)`). Reading-width pages are left-aligned instead of centred | Mandated gap. Centring had left about 200 px between the navigation and narrow forms. |
| One solution per project. Saving onboarding makes one project per kept opportunity. The Solutions page is single-select with no "Included in this project" switch. Choosing a solution other than the project's own offers "Start a separate project" for the same client, copying the confirmed client and problem. Nothing is merged or removed | Final product decision: scopes, economics and proposals never merge. |
| Projects that already hold several solutions are left as they are, with a note that new solutions start their own project. No migration was run | The brief forbids destructive changes to multi-template records without approval. Splitting them needs a decision about which proposal and approval each part keeps. |

## v31 Final targeted refinements (Dec 6, 2026)
| Decision | Why |
| --- | --- |
| Each template has a predefined success scenario in `scenarios.ts`: context, required information, alternatives, ordered milestones read from validated sandbox state, and the artifact. `outcomeOf` returns nothing until `scenarioOf(...).complete` | Mandated. Completion follows state, never message counts, a single prompt or keywords. |
| Milestones count what a message actually establishes, so one combined message can satisfy several (Star Health's enquiry form gives the need and the preferences at once). Undoing a step (a cancelled booking or ticket, an emptied cart) reopens its milestone, and the CTA disappears | Mandated: no artificial prolonging, and changes reassess completion. |
| Non-chat sandboxes keep a small session log (`track`) of runs and decisions, so "tailored" means the agency changed the input after the first run, not that a run happened twice | Completion must rest on meaningful actions. |
| While a scenario is incomplete, the playground footer shows a quiet "N of M · Next: …" hint. It never blocks free exploration | Lets people find the scenario without a script. |
| Guided walkthroughs play the whole scenario: Star Health leads covers enquiry → options → a waiting-period question → time → confirmation; knowledge adds a follow-up and then a ticket, or a meeting when tickets are off; Shopify adds a product question; sandbox tours add an adjustment step. A unit test runs every template × client × capability variant | Walkthroughs must reach the CTA honestly. |
| The knowledge desk follows the policy capability for any client; the lead desk follows the client's industry | Aligns the scenario with the chat engine's own rule. |
| The impact screen shows the headline, the session's artifact and one value sentence with one highlighted phrase. The comparison draws the conventional steps with waiting links against enquiry → "Handled by the assistant" → the result, then one line on human responsibility, one closing statement and an "illustrative" note | Mandated: far less text, mostly visual, no savings claims. |
| Revision analysis recognises a supported system by name anywhere in the request, for every integration the template offers. If the integration isn't required yet, the capability that needs it is added | "Sent into their Salesforce CRM" was being recorded as an unsupported custom requirement. |
| Each revision is classified: new functionality, modified functionality, new software integration, new data source, additional deliverable, implementation assistance, delivery requirement, custom requirement (quote pending) or commercial-only. The type is shown before confirming | Mandated classification table. |
| Confirm changes applies solution, requirements, scope and prices in one write, without re-confirming anything on the agency's behalf. It then opens the first affected section. The order is Solution → Scope → Economics → Proposal; scope-only changes start at Scope; commercial-only changes start at Economics. A small trail shows the order on those pages until the revised proposal is shared | Mandated: no automatic jump to pricing, and the agency inspects the solution and scope first. |
| Review steps complete only in order. Economics and the proposal's Continue send the agency back to the first open step. The new proposal version is generated from Economics, so it always reflects the confirmed scope and prices. Implementation stays locked until the client approves it | No pricing disconnected from scope; no partial updates. |
| A deliverable the client asks for ("a weekly report") becomes a scope requirement and opens the price question. Implementation help asked for by name is preselected; a general mention preselects nothing | The table requires deliverables to reach scope and economics. Explicit requests are honoured. |
| (Revised) Completion is a finish line, not a step count. Each scenario lists its journeys' finish lines: confirming a booking, confirming a cancellation, raising a ticket or follow-up, approving a batch, completing a checklist, drafting a quote. The impact button appears the moment any one is reached, even straight after the enquiry. The steps stay as guidance and never gate it; the footer shows only "Goal: …" | User correction: the CTA must follow the successful action, not a fixed set of 5–6 interactions. |
| Cancelling a confirmed booking, ticket, meeting or follow-up is a journey of its own. Its result screen says what happened ("The customer cancelled without a phone call.") with its own value line. Dropping a time that was never confirmed finishes nothing | User correction: closing something is a different journey with its own finish line. |

## v34 Final UI/UX refinement (Dec 7, 2026)
| Decision | Why |
| --- | --- |
| The intro illustration is 20% smaller and the hero sits higher, so the logo reel is visible at standard desktop heights (checked at 1440×900, 1366×768 and 1280×720). The hero no longer carries the sample-client line; “Try a sample client” moved to the top bar beside Fill demo data, so Path B still exists | The brief asked for the line to go and for the reel to be visible; the sample client is still a route the product and tests depend on |
| “Trusted by · NitroStack customers” is kept rather than shortened to “Trusted by” | The brief allows the change only if the endorsement is accurate and authorised. These logos are NitroStack’s customers, not WeKan AI Studios’, so the short form would imply an endorsement nobody has given. This needs the user’s confirmation |
| Pause controls on the illustrations and the logo reel are visually hidden, but they appear on keyboard focus and still work. The reel also pauses on hover or focus. Reduced motion stops everything | No visible playback controls, as requested, while keeping WCAG 2.2.2’s pause mechanism for content that moves continuously |
| Findings type in quickly, one after another, with their space reserved. The full text is always available to screen readers. A client’s findings type only once per browser session, and appear instantly under reduced motion | Shows the reading happening without layout shift. Nothing replays on re-render or navigation |
| The Researcher is a semi-realistic advisor in business attire, with one seamless loop: she looks up thoughtfully, then looks down-right and smiles. She is decorative and no longer tied to individual findings | The flat character and its marks read as a toy; the loop never delays the findings |
| `SuccessMark` (a green squircle with a sheen and a white check that draws once) replaces the pale tick in every confirmed, approved, raised or done state. `Hl` (dark ember behind white text) is used only for the impact value sentence and the comparison’s closing line | One reusable success language, and emphasis that stays rare enough to mean something |
| The comparison is two lanes. Today shows each step as a slip, with the step and hand-off counts taken from the template. With the assistant shows the first step, the middle steps folded into one assistant band, and the result. The human checkpoint and an “Illustrative” note follow. Back to product and Close sit straight after the content, with Close primary, and stay reachable on short screens | Shows at a glance how many steps and hand-offs go away, from the template’s own data, without claiming a measurement |
| Confirm scope, and Confirm changes in the revision review, stay aria-disabled with a scroll hint until the end of the page has been shown. A click before then only nudges the hint. Both are ready at once when everything fits, and the gate resets when the scope changes | Makes sure the whole scope was in view without claiming it was “verified” or read |
| Why, client and project rows, and template actions share one layered surface (`--s34-*`). Each row is its own container with no nested cards. Start building is primary, Explore template is secondary | Distinct, individually readable containers, with orange kept for the one primary action |
