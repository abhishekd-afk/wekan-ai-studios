# WeKan AI Studios product notes (v8 foundation, v9 experience, v23 projects, v25 onboarding, v26 experience, v27 four-stage projects)

## Product shape

Everything serves five founder questions. Navigation follows them:

| Question | Where it's answered |
| --- | --- |
| What can I sell? | Onboarding (understanding, opportunities, reveal), Discover in a project (client, questions, understanding, solutions), client detail |
| Can I show it working? | The experience on the opportunities screen and template pages; the reveal; the proposal's interactive experience and walkthrough video |
| Is it feasible? | Discover → Scope (capabilities, rules, systems, acceptance criteria, responsibilities, custom requirements with feasibility) and Deliver → Setup & access |
| How much can I make? | Sell → Economics; Billing at agency, client and project level. Never in onboarding. |
| How do I build, ship and run it? | Deliver (setup & access, build, test, review, deploy, verify), then Live |

The domain is Client → Opportunity → Template → Project → Proposal → Deployment. A project holds one or more compatible templates (those facing the same people: the team, or the public); independent solutions become separate projects. A project moves through four stages, each with one outcome: **Discover** (a clearly scoped solution you can confidently offer), **Sell** (a proposal the client approves), **Deliver** (the approved solution built, tested, deployed and verified) and **Live** (a reliable solution that keeps delivering value).

A proposal is a versioned bundle of four assets generated from the same scope and prices: walkthrough video, interactive experience, solution brief, estimate. The agency marks it shared and records the client's decision (approved, approved in part, changes requested, postponed, declined) with optional evidence and a follow-up date. Contracts, e-signature, negotiation, email sending and CRM stay out of the served app. The recorded approval is what Deploy checks before Production.

There are two entry paths after sign-in. Path A (a real client) saves the draft into projects and opens `projects/<id>/discover/client?welcome`, with everything carried over. Path B (the fictional sample, `isSampleDraft`) saves nothing from the sample and opens `projects/new?first`.

## Architecture

| Module | Role |
| --- | --- |
| `src/product/catalogue.ts` | The seven template definitions, the single source of truth: buyer, problem, outcome, capabilities (hours, tool calls, required integration, consequential flag, test expectation), integrations and scopes, usage, value model, prerequisites, limitations, build and maintenance steps. |
| `src/product/pricing.ts` | Published rates, illustrative assumptions, assistance options and `economics()`. |
| `src/product/discovery.ts` | Evidence signals, recommendations, fictional fixtures and the client for the homepage reader. |
| `src/product/conversation.ts` | Chat engine: one script per template, a shared confirmation gate, guided tours. |
| `src/product/sandbox.ts` | Executable sandboxes for the non-chat templates (workflow, documents, approvals and quotes, briefings) with traces and business-rule checks. |
| `src/product/brief.ts` | Solution brief (Markdown), estimate rows and a text-only PDF writer for the sales kit. |
| `src/product/model.ts` | Workspace types, projects (grouping, phases, next action, agreement and staleness), records, test runner, fingerprinting, deployment state machine, health, demo workspace, migrations. |
| `src/product/session.ts` | Three isolated localStorage scopes (`agency-kit-v8:onboarding`, `:workspace`, `:demo`). |
| `server/site-reader.mjs` | Vite dev/preview plugin serving `/api/site`. |
| `src/product/App.tsx` | Hash routes, prototype menu, onboarding save, share page. |
| `src/product/intake.ts` | Discover's follow-up and system questions, answer evidence and value overrides (onboarding no longer asks). |
| `src/product/story.ts` | Standard per-template demo fields, the opportunity signal, the five-act scenes (`sceneFor`) and the chat walkthrough (`guideFor`). |
| `Experience.tsx` | The full-screen experience: context, the real sandbox, then (only after a validated outcome and the user's choice) the outcome and an illustrative comparison; with the guided walkthrough and the light Technical view. |
| `Artifacts.tsx` | The business artifact each template produces, shown in the experience and on the reveal. |
| `Brand.tsx` | The WeKan AI Studios lockup: the official WeKan logo, unchanged, with “AI Studios” beside it. |
| `src/product/advisor.ts` | Scripted "Explore further" helper. Answers only from the template specification and client evidence. |
| `src/product/billing.ts` | Portfolio and per-client ledgers (live releases only, manual expenses). |
| `src/product/samples.ts` | Every Fill demo data value: the Star Health Insurance scenario (a dated, labelled summary of its public homepage with sample advisors, calendars and policy wording) and the fictional Medline sample. Workspace fixtures stay on reserved `.example` domains. |
| `Onboarding.tsx`, `Playground.tsx`, `Inspector.tsx`, `Explore.tsx`, `Replay.tsx`, `Context.tsx` | Onboarding screens, the playground, the technical inspector, the explore overlay, the session replay and the shared context input. |
| `src/product/scope.ts` | Acceptance criteria, responsibilities, custom requirement feasibility, overlaps between solutions in one project, and the optional extras offered in Economics (never preselected; assistance is only suggested). |
| `src/product/proposal.ts` | Proposal versions and their asset keys (`changedAssets`), generation, sharing, decisions, partial approval and the demo workspace's sales record (`seedDemoSales`). |
| `Discover.tsx`, `Sell.tsx`, `Deliver.tsx`, `Live.tsx` | The four project stages. Deliver's Test, Deploy and Verify and Live's overview reuse the stage components in `Solution.tsx`. |
| `Workspace.tsx`, `Project.tsx`, `Solution.tsx`, `Earnings.tsx`, `Diagram.tsx`, `Demo.tsx`, `ui.tsx`, `wekan.css` | The five destinations plus Settings and Help, the project shell (stage navigation, `Headline`, the step `Dock` with its note), the stage components, economics, diagrams, chat, primitives and the visual layer (v27 block for the authenticated product). |

Routes: `#/` and `#/start/<step>` (onboarding), `…/projects/<id>/<stage>/<step>` (a project; without a step it resumes where you left off; eight-phase, `design`, `manage`, `sell/kit` and old `…/solutions/<id>/<stage>` links redirect through `legacyPhase`), `…/projects/new` (`?first` after the sample path, `?template=<id>` from a template), `…/settings/<tab>` and `…/help`, `#/saved/...` (workspace created by onboarding), `#/workspace/...` (clean), `#/demo/...` (sample), `#/share/<template>?n=&h=&k=&c=&a=` (client-facing demo, no economics).

## Key rules

- **Discovery.** Deterministic and evidence-based. Every reason quotes its source: homepage text, detected technology, what the agency told us, or the agency's note (negated clauses ignored). A score of 3 or more is a match, 5 or more is strong. Shopify needs confirmed evidence (platform detection, a myshopify address, or the agency saying so). No evidence means no recommendation.
- **Homepage reader.** Resolves DNS and refuses private, loopback, link-local and reserved addresses. It also refuses explicit ports, credentials in the URL and non-HTTP schemes. Redirects are followed manually (at most 4 hops), re-checking each one. Requests time out after 6 s, responses are capped at 800 KB and results are cached for 10 minutes. Scripts and styles are stripped before text is used.
- **Economics.** One-time cost is agency hours × rate + assistance fee + extras. Monthly cost is hosting + model tokens + maintenance hours × rate + extras. Implementation Assistance takes a share of build hours away from the agency, so no hour is counted twice. Margin is profit divided by price, with no margin shown when the price is zero. Suggested prices aim for 50% setup and 60% monthly margin until the agency types its own. Scenarios change usage only.
- **Testing.** Results are bound to a fingerprint of capabilities, assistant name, escalation contact, approval setting, data-access approval, required connections and model. Any change invalidates them, but price edits do not. Every critical check must pass before Deploy unlocks. ChatGPT app review is reported but not blocking.
- **Deployment.** A release snapshots the configuration. A failed or interrupted release with the same fingerprint resumes at its failed step under the same version. Re-deploying an unchanged live configuration does nothing. A new version supersedes the old one only after it passes its health check.
- **Billing.** Counts only verified live releases. Labels figures as Projected (your prices and the cost model), Manual (expenses you recorded), Simulated (demo or practice usage) and Actual (always empty). Pipeline work is shown separately and excluded.
- **Intake (v23, v25).** Onboarding no longer asks a question (v25); context comes from the findings editor. Confirmation and system questions move to Discover. A system the catalogue has no documented connector for adds 16 estimated build hours, labelled as a custom connector.
- **Projects (v23; the sales kit and recorded scope became the v27 proposal and approval).** Saving groups kept opportunities by audience. The next action follows the phases: confirm the problem, scope it and confirm the template, price it and prepare the sales kit, then build. Changing the scope afterwards marks Discover and the recorded scope as stale; Production deploys wait until the scope and prices are recorded again, while Dev and Staging stay available.
- **Phases (v24, superseded by the four stages in v27).** Discover → Sell → Build → Test → Review → Deploy → Verify → Manage. The Design and Deliver phases are gone: their steps live in Discover, and each delivery stage is its own phase. Stored and linked `design/<step>` and `deliver/<stage>` locations map forward (`legacyPhase`), and `sell/agree` maps to the kit.
- **Session video (v24).** The reveal and the sales kit draw the sandbox runs onto a canvas and record it with MediaRecorder in real time, then offer it for download. Browsers without MediaRecorder get a labelled step-by-step replay of the same runs.
- **Four stages (v27).** Discover → Sell → Deliver → Live replaces the eight phases. The next action (`projectNext`) walks client details, questions (only while one is open), solutions, scope, economics, the proposal, the client's decision, setup & access, build, test, review, deploy, verify and Live. Every page has one `Headline` and one primary action in the `Dock`; the dock note says what is missing.
- **Discovery questions (v27).** A question is asked only while its answer would change the recommendation, scope or price. Answered, skipped and already-known systems close it; when nothing is open the step is skipped.
- **Proposals (v27).** Generating before sharing updates the draft in place; after sharing, a change makes a new version and an unchanged scope is not re-versioned. Approval of the current version sets the project's recorded agreement; it goes stale when the scope or rounded prices change, which locks Production again while Development and Staging stay open.
- **Setup and build (v27).** Access is simulated authorization or a copyable request for the client; no field accepts a password or key. Build is deterministic: it fails with the step and its fix (missing name, unavailable or custom system, access requested but not granted) and passes once those are fixed.
- **Extras (v27).** Optional additions and Implementation Assistance are listed with their price change and are never preselected for any team size. "Suggested for you" is only a label.
- **Recommendations (v9).** An opportunity is listed as recommended at score 3 or more, or score 2 with at least one quoted reason ("Possible fit"). `discover()` keeps the stricter threshold of 3 for workspace matches.
- **Active time.** Counted in whole seconds only while the tab is visible and there was input in the last 30 seconds. Time to the first sandbox run is recorded the same way (`draft.firstRunMs`).

## Research basis

- **Value before commitment.** Sign-in moves to the save step, after the demo and estimate (Easy and Timely in the Behavioural Insights Team's [EAST framework](https://www.bi.team/publications/east-four-simple-ways-to-apply-behavioural-insights/)). Real Google sign-in would need an OAuth client and server-side token validation ([Google Identity Services](https://developers.google.com/identity/siwg/integrate)).
- **Progressive disclosure.** Alternatives, prerequisites, the calculation breakdown, scenarios, release history and practice failures sit behind disclosures, with one primary action per screen ([Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/)).
- **Visual reference.** Framer, Lovable and NGL first (large type, one dominant CTA, purposeful motion), then ChatGPT (conversation surface) and Figma (canvas, pan and zoom, inspector). No assets were copied; styling is original. The current system (one solid ember action, ink for every other mark) is in [DESIGN.md](../DESIGN.md).
- **Rates.** Hosting uses the per-app plans in the provider's [app billing docs](https://docs.nitrostack.ai/docs/cloud/apps/billing): Free 500k requests; Pro $30/month with 5M requests and $0.05 per 10k extra, up to 10M extra. Model rates come from the [pricing page](https://nitrostack.ai/cloud/pricing). The pricing page lists different per-organization hosting figures, which is an open decision (see the completion report).
- **Integration layer.** Templates run as MCP servers with scoped tools ([MCP server concepts](https://modelcontextprotocol.io/docs/learn/server-concepts)). This is described in each template's "How it's built" section without platform branding.

No adoption statistics, testimonials or customer outcomes appear anywhere in the app.

## Verification

Screenshots for v27 (every workspace and project page, 1440×900 and 390×844) are in [review/v27/after](../review/v27/after). The risks this version addresses are in the [pre-mortem](PREMORTEM.md). Onboarding screenshots for v26 are in [review/v26](../review/v26). Earlier reports: [v9](../review/v9/README.md), [v8](../review/v8/README.md).
