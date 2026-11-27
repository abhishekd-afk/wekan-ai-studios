# NitroStack Agency Kit — working notes

Prototype B2B SaaS: helps service agencies sell, deliver and maintain AI solutions for their **existing clients**. Local-only demo (React 18 + Vite + TypeScript, handwritten CSS, lucide icons, playwright-core for browser tests). No backend; every external operation is a labelled simulation.

## Read first
- `docs/JOURNEY.md` — navigation, the 7-stage client journey, states and help model (source of truth for UX structure).
- `DESIGN_RULES.md` — visual and interaction rules for the Agency Kit.
- `docs/DECISIONS.md` — decision log + evidence for NitroStack capability claims.
- `QA_ACCEPTANCE.md` — acceptance/persona results (PASS / FAIL / NOT TESTED, honest).

## Product rules (non-negotiable)
- One central idea + one visually dominant (primary) button per page/decision state. Secondary actions are ghost/secondary buttons or menus.
- Client ≠ proposal. Adding a client never forces an opportunity. Client data stays useful with no proposal.
- Navigation: Overview, Clients, Projects, Templates, Inbox, Settings (stable left). Opportunity journeys show a right-hand progress panel with dependencies (who acts). Focused screens: one question/message, one primary action in the sticky bar, one contextual help link, Fill demo data on every input screen.
- Visual language (`src/theme.css`): professional Geist + #2563EB, slate neutrals, restrained borders (Vercel/Linear/Stripe). No consumer-app styling.
- Generated ≠ confirmed. Stages complete only on explicit confirmation; changed inputs flip dependent stages to Needs attention (fingerprints in `lib/journey.ts`). Template is linked once at the discovery blueprint.
- Discovery logic (`lib/insight.ts`) is deterministic simulated analysis; market evidence uses only verified sources with honest stance labels.
- Agency economics (cost, profit, margin, rates) never appear on client-facing views (`present/:id`, agreement text).
- No invented prices, testimonials, urgency, integrations or analysis. Unreadable website/doc → say so and ask.
- Every consequential click gives immediate feedback (toast, status change or navigation). No dead ends, no loops.
- Feasibility review is an inline gate that resumes the pending action (`proposal.pendingAction`) automatically.
- Material change to price/scope after acceptance → new agreement version needs acceptance; deployment and go-live are blocked meanwhile. A consultation answer only applies to the requested scope.
- Financial reference: cost $1,500, price $4,000 → profit $2,500, margin 62.5%.

## Code map
- `src/lib/` types, store (localStorage per scenario), actions, economics, templates catalogue, discovery engine, agreement, seeds, router.
- `src/ui/` primitives. `src/app/journey/` guided stage screens. `src/style.css` base + `src/theme.css` consumer tokens.
- Commands: `npm run dev`, `npm run build`, `npm test`, `npm run test:browser` (needs dev server on :5173).

## Conventions
- Keep components small; reuse `ui/` primitives. Prefer derived state (selectors) over duplicated fields.
- Store mutations only via `src/lib/actions.ts`; each returns feedback text for a toast.
- Commit in coherent slices on branch `experience-first`; never merge automatically.

## Implementation checklist
- [x] Separate account, workspace, client, proposal and project.
- [x] Verify standalone client registration, CRM history, sales workflow and project delivery.
- [x] Verify current acceptance, authorization and test prerequisites before release.
- [x] Run the browser suite and independent persona simulations. See the acceptance report for limits.
