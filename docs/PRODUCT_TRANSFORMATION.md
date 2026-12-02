# WeKan AI Kit product notes (v8 foundation, v9 experience)

## Product shape

Everything serves five founder questions. Navigation follows them:

| Question | Where it's answered |
| --- | --- |
| What can I sell? | Onboarding opportunity, Clients, client detail (best fit with evidence) |
| How can I sell it? | Opportunity page: problem, diagram, interactive demo with execution canvas, walkthrough, Q&A, share link |
| How much can I make? | Economics calculator (per solution), Home, Billing overview and client billing |
| How can I build it? | Build (capabilities, connections, approvals, who builds it), Test |
| How can I ship it? | Deploy, Maintain |

Proposals, pitch decks, agreements, negotiation and client decision stages are gone from the served app. The founder shares a demo, the client says yes outside the app, and the founder clicks "Client said yes: start building".

## Architecture

| Module | Role |
| --- | --- |
| `src/product/catalogue.ts` | The seven template definitions, the single source of truth: buyer, problem, outcome, capabilities (hours, tool calls, required integration, consequential flag, test expectation), integrations and scopes, usage, value model, prerequisites, limitations, build and maintenance steps. |
| `src/product/pricing.ts` | Published rates, illustrative assumptions, assistance options and `economics()`. |
| `src/product/discovery.ts` | Evidence signals, recommendations, fictional fixtures and the client for the homepage reader. |
| `src/product/conversation.ts` | Demo engine: one script per template, a shared confirmation gate, guided tours. |
| `src/product/model.ts` | Workspace types, records, test runner, fingerprinting, deployment state machine, health, demo workspace, v7 migration. |
| `src/product/session.ts` | Three isolated localStorage scopes (`agency-kit-v8:onboarding`, `:workspace`, `:demo`). |
| `server/site-reader.mjs` | Vite dev/preview plugin serving `/api/site`. |
| `src/product/App.tsx` | Hash routes, prototype menu, onboarding save, share page. |
| `src/product/intake.ts` | Adaptive questions (one to three), answer evidence, value overrides, back-navigation rules, honest feedback. |
| `src/product/advisor.ts` | Scripted "What if…?" helper. Answers only from the template specification and client evidence; suggests changes as proposals with `impactOf` and `applyChanges`, never applying them itself. |
| `src/product/story.ts` | How each template is told: business problem headline, commercial role, customer journey (per capability, with fallbacks), the three layers, stack slots and environments. |
| `src/product/billing.ts` | Portfolio and per-client ledgers (live releases only, manual expenses). |
| `src/product/samples.ts` | Every Fill demo data value. All fictional, on reserved `.example` domains. |
| `Onboarding.tsx`, `Opportunity.tsx`, `Diagram.tsx`, `Workspace.tsx`, `Solution.tsx`, `Demo.tsx`, `Earnings.tsx`, `ui.tsx`, `wekan.css` | Screens, the opportunity page, diagram and execution canvas, primitives and the WeKan visual layer. |

Routes: `#/` and `#/start/<step>` (onboarding), `#/saved/...` (workspace created by onboarding), `#/workspace/...` (clean), `#/demo/...` (sample), `#/share/<template>?n=&h=&k=&c=&a=` (client-facing demo, no economics).

## Key rules

- **Discovery.** Deterministic and evidence-based. Every reason quotes its source: homepage text, detected technology, what the agency told us, or the agency's note (negated clauses ignored). A score of 3 or more is a match, 5 or more is strong. Shopify needs confirmed evidence (platform detection, a myshopify address, or the agency saying so). No evidence means no recommendation.
- **Homepage reader.** Resolves DNS and refuses private, loopback, link-local and reserved addresses. It also refuses explicit ports, credentials in the URL and non-HTTP schemes. Redirects are followed manually (at most 4 hops), re-checking each one. Requests time out after 6 s, responses are capped at 800 KB and results are cached for 10 minutes. Scripts and styles are stripped before text is used.
- **Economics.** One-time cost is agency hours × rate + assistance fee + extras. Monthly cost is hosting + model tokens + maintenance hours × rate + extras. Implementation Assistance takes a share of build hours away from the agency, so no hour is counted twice. Margin is profit divided by price, with no margin shown when the price is zero. Suggested prices aim for 50% setup and 60% monthly margin until the agency types its own. Scenarios change usage only.
- **Testing.** Results are bound to a fingerprint of capabilities, assistant name, escalation contact, approval setting, data-access approval, required connections and model. Any change invalidates them, but price edits do not. Every critical check must pass before Deploy unlocks. ChatGPT app review is reported but not blocking.
- **Deployment.** A release snapshots the configuration. A failed or interrupted release with the same fingerprint resumes at its failed step under the same version. Re-deploying an unchanged live configuration does nothing. A new version supersedes the old one only after it passes its health check.
- **Billing.** Counts only verified live releases. Labels figures as Projected (your prices and the cost model), Manual (expenses you recorded), Simulated (demo or practice usage) and Actual (always empty). Pipeline work is shown separately and excluded.
- **Intake (v9).** The first question confirms the leader when the site evidence is clear, otherwise asks where manual effort goes. Context is sufficient when the leader scores 3 or more, is confirmed, and leads by 3 or scores 9 or more. Never more than three questions. Changing an earlier answer drops the answers after it.
- **Recommendations (v9).** An opportunity is listed as recommended at score 3 or more, or score 2 with at least one quoted reason ("Possible fit"). `discover()` keeps the stricter threshold of 3 for workspace matches.
- **Active time (v9).** Counted in whole seconds only while the tab is visible and there was input in the last 30 seconds. The save screen shows it only when it's under 10 minutes.

## Research basis

- **Value before commitment.** Sign-in moves to the save step, after the demo and estimate (Easy and Timely in the Behavioural Insights Team's [EAST framework](https://www.bi.team/publications/east-four-simple-ways-to-apply-behavioural-insights/)). Real Google sign-in would need an OAuth client and server-side token validation ([Google Identity Services](https://developers.google.com/identity/siwg/integrate)).
- **Progressive disclosure.** Alternatives, prerequisites, the calculation breakdown, scenarios, release history and practice failures sit behind disclosures, with one primary action per screen ([Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/)).
- **Visual reference.** Framer, Lovable and NGL first (large type, one dominant gradient CTA, motion and celebratory feedback), then ChatGPT (conversation surface) and Figma (canvas, pan and zoom, inspector). No assets were copied; styling is original.
- **Rates.** Hosting uses the per-app plans in the provider's [app billing docs](https://docs.nitrostack.ai/docs/cloud/apps/billing): Free 500k requests; Pro $30/month with 5M requests and $0.05 per 10k extra, up to 10M extra. Model rates come from the [pricing page](https://nitrostack.ai/cloud/pricing). The pricing page lists different per-organization hosting figures, which is an open decision (see the completion report).
- **Integration layer.** Templates run as MCP servers with scoped tools ([MCP server concepts](https://modelcontextprotocol.io/docs/learn/server-concepts)). This is described in each template's "How it's built" section without platform branding.

No adoption statistics, testimonials or customer outcomes appear anywhere in the app.

## Verification

See the [v9 report](../review/v9/README.md) and the earlier [v8 report](../review/v8/README.md) for results, screenshots and limitations.
