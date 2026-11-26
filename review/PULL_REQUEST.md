# Reconstruct Agency Kit around clients, proposals and projects

## Why
Adding a client forced a sales opportunity, because one `Client` record held a single opportunity, quote, contract and deployment. Navigation exposed internal stages (Discover → Maintain). The feasibility step sent users back to a generic screen with nothing resolved.

## What changed
- **Data model:** Account → Organization (memberships, invitations) → Client → Contacts / Activity / Documents → Proposals (revisions, agreement versions, technical review) → Project → Live. See `docs/SITEMAP.md`.
- **Navigation:** Clients · Proposals · Projects · Templates · Settings, plus a separate NitroStack Admin portal. Each object state has one primary action.
- **Sign-up:** sign-up, a simulated verification email, create or join an agency, invitations, sign-in and sign-out.
- **Lightweight CRM:**
  - search and status filters
  - duplicate blocking by name or domain
  - contacts with a primary contact
  - call, meeting, email and note log with a timeline
  - documents (text extracted, or honestly marked unreadable)
  - archive instead of delete
- **Finding opportunities:** one recommendation and up to two alternatives, each with its evidence, outcome and what is still unconfirmed. At most three validation questions. Thin information leads to a request for more detail, and no match gives an honest "no opportunity yet".
- **Templates:** 25 candidate templates in 4 groups, plus a Shopify collection. They share 4 walkthrough renderers that personalize to the client.
- **Pricing:**
  - cost, price, profit and margin up front, using the agency's own rate card
  - value model specific to each solution
  - recovery options when the margin is negative
  - phase 1 option
  - partner quotes flow into the numbers
- **Agreements and negotiation:**
  - guidance tailored to each objection
  - the agreement waits for the technical review and is prepared automatically once it's feasible
  - technical review via self-review or developer consultation (consultation can be pending or unavailable)
  - agreement versions; re-acceptance needed after material changes
- **Delivery:** setup (authorization, configuration, repository, owner), build tasks, tests with fix actions, simulated NitroCloud deployment with retry, go-live.
- **After go-live:** health, usage, cost against budget, an issue playbook, and evidence-based expansion proposals that leave the live solution untouched.
- **Demo:** seven independent scenarios with per-scenario reset and "Fill demo data". Every simulation is labelled.

## Verification
`npm run build` PASS · `npm test` 17/17 PASS · `npm run test:browser` 14/14 PASS. Independent Chrome passes cover all five simulated personas, including a full custom delivery and evidence-based expansion. See the [acceptance results](../QA_ACCEPTANCE.md). The workspace has no configured remote, so this review is local.

## Screenshots
Before: `review/before/`. After: `review/after/`. Key pairs:
- `nitro-baseline-home.png` → `08-client-overview.png`
- `nitro-baseline-economics.png` → `12-pricing.png`
- `nitro-baseline-preparation.png` → `11-proposal-overview.png`
- `nitrostack-delivery-before-maintenance.png` → `24-maintenance.png`
- [Go live allowed after terms changed](before/expired-agreement-go-live.png) → [Go live blocked pending renewed acceptance](after/30-release-acceptance-gate.png)

The final [client overview](after/08-client-overview.png) uses Linear-style navigation and compact rows. The [failed deployment](after/22-deploy-failed.png) uses clear status, context and a single Retry action, informed by Vercel. See the [reference board](references/reference-board.html), [custom delivery](after/32-custom-live.png) and [revised client presentation](after/33-revised-client-presentation.png).

## Not in scope / simulated
No backend, identity provider, email, client OAuth, assistance service or deployment API. See README "Boundaries" and `docs/DECISIONS.md`.
