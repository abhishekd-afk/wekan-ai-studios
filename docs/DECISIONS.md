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

## v11 UX refinement and guardrails (Dec 2, 2026)
| Decision | Why |
| --- | --- |
| Removed the "Taking shape" panel, answer feedback pills, check lists, section intro sentences and the first-year result card | Each restated something shown elsewhere. Removing them was the first step before anything was added. |
| Analysis shows at most four findings, each with its quote, and highlights the same phrases in the page preview | Only findings that change discovery. Seeded sites are labelled as fictional in both the preview and the heading line. |
| One filter row; match strength shown by order and a single "Strongest match" card | The fit tags were a second classification system. Weak matches say "No evidence … yet" instead. |
| Business view is a customer journey; technical view replays the guided tour through the demo engine | Two genuinely different pictures from one configuration. The technical view uses the same simulated traces as the demo, so diagram and demo cannot disagree. |
| The old pan-and-zoom node map was removed | Its business view only renamed the technical nodes. |
| Helper suggestions are proposals with an impact preview, Apply and Undo | "Do not silently modify the solution." Proposals hold changes, not a snapshot, so they apply to the current configuration. The capability switches under "What can be customized?" stay as direct, visible controls. |
| The demo moved to the last section and the behind-the-scenes canvas is off by default | The demo is the finale and reflects every applied change; the canvas is for technical founders. |
| Story data lives in `story.ts`, not `catalogue.ts` | It is presentation of a template (headline, journey, role), kept separate from the specification the economics and tests read. |
| Commercial roles follow the mandate table; Request & Approval Desk carries a "validate first" caution | Market evidence is directional only. |
| The final CTA is "Ship it to your client" and opens sign-in; "Save in this browser" moved into the dialog | One primary action. Copy under it says nothing is deployed yet; closing the dialog keeps all work and says so. The dialog no longer reopens by itself after a reload. |
| Economics default inputs: setup price, monthly price, usage level, who builds it | These move the three answers most. Token counts, model, hosting plan, delivery costs, value inputs and scenarios are in Advanced economics. |
| Layers, stack slots and environments are derived from the catalogue | The supplied template specification (configuration files, industry packs, risks) was not available in the repository or Downloads. No file names were invented. |
