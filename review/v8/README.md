# Agency Kit v8: completion report

## Implemented

- **Opens into onboarding.** The scenario launcher is gone. Onboarding runs Client → Reading → Opportunity → Demo → Earnings → Save. Sign-in comes last and is labelled simulated.
- **Real homepage reading.** A dev-server endpoint reads the client's public homepage with SSRF guards. It reads products from a Shopify store's public catalogue when the homepage shows Shopify. Fictional `.example` clients use labelled fixtures.
- **Evidence-based discovery.** One recommendation, quoted evidence with source labels, client value, alternatives and prerequisites behind disclosures, and an honest no-match path.
- **Seven templates from one definition.** Each has a working demo with the client's name and business type, real Shopify products where available, a confirmation gate for consequential actions, notices for disabled capabilities, free-text input, a guided walkthrough (play, pause, resume, replay) and a share link to a demo page that shows no economics.
- **Dynamic economics.** One-time versus monthly figures, Low/Expected/High usage, margin rather than markup, editable prices with suggested starting points, client value and payback. Two assistance options (Developer Consultation, Implementation Assistance) update the estimate without double counting hours. Warnings cover zero price, negative margin, Free-plan refusals and usage beyond the published limit.
- **Solution lifecycle.** Explore → Earnings → Build → Test → Deploy → Maintain, with a side panel showing your numbers and a live preview of the draft.
  - **Build:** capability toggles report their cost and test impact; sandbox connections; client data-access approval; escalation contact; approval setting.
  - **Test:** grouped results with expected/actual, why it matters and a link to the fix; deployment stays blocked until critical checks pass.
  - **Deploy:** a four-step run with practice failures; retries resume the same version.
  - **Maintain:** health, incidents with reconnect and health-check recovery, usage against estimate, cost at recorded usage, draft-versus-live notice, live preview and activity log.
- **Workspace.** Home answers "what's next" and shows projected revenue and estimated pipeline. Clients supports CSV/XLSX import with duplicate protection, CSV export and copying earlier records. Templates shows a gallery with real conversation snippets, and each template has a detail page. Active solutions and Billing are client-level and keep projected, estimated, sample and invoiced figures separate.
- **Prototype menu.** Exactly three options, each with isolated storage. The demo is reproducible; the clean workspace asks before clearing existing records.

## Removed, and why

| Removed | Why |
| --- | --- |
| Scenario launcher | The mandate requires opening directly into onboarding. |
| Proposals, pitch decks, agreements, negotiation, client decision stages (`src/app/*`, `src/lib/*`) | Out of scope by mandate; sharing the demo replaces the pitch. Git history keeps them. |
| Old stylesheets and NitroStack logo assets | Replaced by one design system; no user-facing platform branding. |
| Per-field "Fill demo data" buttons | Replaced by one-tap fictional examples, which make clear the data is fictional. |
| The single "enhanced" configuration switch | Replaced by per-capability configuration bound to tests and price. |

## Decisions that need your approval

**1. Which hosting rates to use.** The provider's [app billing docs](https://docs.nitrostack.ai/docs/cloud/apps/billing) list per-app plans: Free 500k requests; Pro $30 with 5M requests and $0.05 per 10k extra. The [pricing page](https://nitrostack.ai/cloud/pricing) lists per-organization plans: free 30k; Pro $30 with 300k requests and $0.10 per 1k extra. The prototype uses the per-app docs. Under the pricing-page figures, high-usage templates would cost noticeably more. Options: keep the per-app docs; switch to the pricing page; or make the plan table editable.

**2. Automatic homepage reading.** The server reads the homepage as soon as the founder submits a website. Pages are read only on that action and cached for 10 minutes. A production version needs hosting, rate limits and a crawl policy. Options: keep it automatic; add an explicit "Read their homepage" consent step; or switch to manual-only input.

**3. Suggested price margins.** Starting prices target a 50% setup margin and a 60% monthly margin, rounded up. These are a pricing policy, not market data. Options: keep them; set different targets; or show cost only and require the agency to price.

**4. Assistance rates.** No official rates exist, so the defaults are illustrative and editable: Consultation is 4 h × $150; Implementation covers 80% of build hours at $95/h. Options: supply real rates; keep illustrative; or hide fees until quoted.

**5. Suggesting who builds it.** The "Do you have developers?" answer pre-selects the build option (yes → your team, one or two → consultation, none → implementation) and tags it "Suggested for you". Options: keep it; show the suggestion without pre-selecting; or remove it.

**6. One solution per client and template.** Repeating an action reopens the existing solution rather than creating duplicates. Variants would need an explicit "duplicate" action. Options: keep it; or add variants.

## Deviations from the mandate

- **Agency information.** The mandate puts minimal agency info before the client. Here, the two agency questions are optional and appear while the homepage is being read, and the agency name is asked at save. This keeps the first screen to one task.
- **Discover outside the lifecycle bar.** Discover lives in onboarding and on the client page. The lifecycle bar on each solution starts at Explore.
- **Share links are local.** They open the demo wherever this prototype is running; there is no public hosting.
- **The reader needs the dev or preview server.** A static build has no `/api/site`, so it falls back to the "couldn't read" path and asks what the client needs.

## Before and after

| Before | After |
| --- | --- |
| ![Before: launcher-style entry](before/01-entry.png) | ![After: onboarding entry](after/01-entry.png) |
| ![Before: fixed preview](before/03-preview.png) | ![After: personalized interactive demo](after/04b-demo-used.png) |
| ![Before: estimate](before/04-estimate.png) | ![After: earnings](after/05-earnings.png) |
| ![Before: solution explore](before/06-workspace-solution.png) | ![After: solution explore with pitch](after/08-explore.png) |
| ![Before: demo home](before/07-demo-home.png) | ![After: what's next](after/13-demo-home.png) |
| ![Before: templates](before/08-templates.png) | ![After: templates](after/15-templates.png) |
| ![Before: billing](before/10-billing.png) | ![After: billing](after/17-billing.png) |
| ![Before: maintain](before/11-maintain.png) | ![After: maintain](after/21-maintain-usage.png) |

Additional after screens: [reading](after/02-reading.png), [opportunity](after/03-opportunity.png), [simulated Google](after/07-google.png), [build](after/09-build.png), [blocked tests](after/10-test.png), [prototype menu](after/12-menu.png), [template detail](after/16-template.png), [share page](after/20-share.png), [internal walkthrough](after/23-internal-walkthrough.png), and a real public Shopify site: [reading](after/24-real-reading.png), [opportunity](after/25-real-opportunity.png), [demo with catalogue products](after/26-real-demo-products.png).

## Test results

| Command | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run build` | Pass |
| `npm test` | 34 of 34 domain tests pass. They cover the catalogue, economics edge cases, discovery, test gating, deployment idempotency, all seven demo scripts, import, and the reader's SSRF checks and parsing. |
| `npm run test:browser` | 11 of 11 Chrome journeys pass. They cover entry and menu, the full onboarding with refresh and double-clicks, simulated Google, no match, state isolation, billing labels, incident recovery, template-first build through deployment failure and retry, the share page, import/export, offline and mobile. |

Persona walkthroughs were scripted: a salon founder (fictional), a Shopify agency reading a real public store, an agency with no developers (implementation suggested), and an operations-focused agency in the demo workspace. They are automated walkthroughs, not studies with people.

## Limitations

- Discovery is keyword-based. Sites that render with JavaScript or block automated requests return little text, so the app falls back to asking.
- Data lives in this browser's storage only. There are no accounts, sync or multi-user support.
- Accessibility checks are partial: labelled controls, focus moves to each step heading, the keyboard-operable menu, reduced motion and mobile layout. No screen-reader audit or contrast audit was done.
- Time to value, conversion and willingness to pay have not been measured with real founders.
- Connections, tests, deployments, usage and incidents are simulated. No real integrations exist.

## Using the three states

Open http://127.0.0.1:5173/ with `npm run dev` running. Use **Prototype** in the top-right corner:

- **Restart onboarding** starts the first-run flow again. Anything saved stays at `#/saved`.
- **Open workspace** is an independent workspace that starts empty.
- **Load demo workspace** loads a fresh copy of the fictional Alder Studio agency.
