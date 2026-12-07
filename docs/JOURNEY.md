> **Historical (superseded 6 Dec 2026).** This describes an earlier six-stage journey with an inbox and a right-hand context panel. The current structure (five destinations; projects in Discovery, Proposal, Implementation and Operations) is in [CLAUDE.md](../CLAUDE.md), [PRODUCT.md](../PRODUCT.md) and [DESIGN.md](../DESIGN.md).

# Navigation, journey and dependencies (source of truth)

**Global navigation (stable):** Overview · Clients · Projects · Templates · Inbox · Settings. NitroStack administration is a separate portal.
**Clients** are permanent relationships (profile, contacts, timeline, documents, opportunities). **Projects** are accepted work in delivery or live; they open in the same opportunity journey. Proposals live inside the client.
**Context panel (right):** for the open opportunity — progress through six stages, only the current stage's steps expanded, prerequisites for locked stages, and a *Waiting on* list (who acts: You / Client / NitroStack / Technical, since when, what it unlocks). Below 1200px it becomes a "Progress" drawer.

| Stage | Steps (one purpose, one primary action each) | Completes when |
| --- | --- | --- |
| 1 Discovery | What we know (sources) · Business profile (observed / from your notes / inferred) · Key questions (2–4, context-dependent, one per screen, "Not sure yet" becomes a client question) · Opportunities (1 recommended + up to 3 alternatives with trade-off labels) · Blueprint (Business → Problem → Solution → Experience → Benefit → Delivery needs) | "Confirm this opportunity" — template linked once, never chosen again |
| 2 Proposal preparation | Solution overview · Commercial evidence (client facts vs sourced market evidence) · Economics & pricing · Technical scope (commercial solution / reusable template / connectors / custom work + feasibility outcome) · Demo resources (interactive demo, storyboard, local demo link) · Final presentation | "Finalize presentation" — gated on the five reviews; drafts are labelled |
| 3 Client decision | Present (resources + meeting record) · Client decision (waiting state, follow-ups, approved / conditional / changes / not proceeding) · Requested changes (objection-specific) · Conditions (owner per condition) · Agreement (key terms, own template, export) · Acceptance (externally obtained, recorded) | Signed acceptance recorded → project created |
| 4 Implementation | Setup (delivery path: ready-made / configurable / custom; client access; configuration; repository; owner) · Build tasks | Build complete |
| 5 Testing & go-live | Testing (MCP tool, chat/workflow, widget, authentication, escalation, acceptance criteria; client sign-off) · Deployment (destination, config, ownership, retry) · Live verification (connectivity, tools, UX, permissions, function) | Verification passes → Go live |
| 6 Maintenance | Health & usage (health, usage, cost vs estimate, tests, versions, responsibilities) · Issues (restoration playbook) · Growth (only with evidence; expansion = new opportunity) | ongoing |

**States:** Complete · In progress · Needs attention · Waiting · Not started · Skipped · Closed. A stage is complete only when explicitly confirmed; the confirmation stores a fingerprint of what was confirmed, so later changes flip it to *Needs attention* (e.g. scope change → feasibility outdated → presentation must be finalized again → agreement blocked). Material changes after acceptance require a new agreement version; deployment is blocked meanwhile.

**Dependency map:** Discovery confirmed → Proposal prep → (feasibility by You/Technical or NitroStack consultation) → Presentation finalized → Client decision (Client) → Conditions (owner) → Agreement sent → Signature (Client) → Project → Client access (Client) → Tests → Deploy → Verification → Live → Issues (You) / Expansion.

**Help:** each step has one contextual help link opening a sheet with: quick question (rule-based, grounded in this opportunity; suggested changes require Apply + confirm) · Developer consultation (NitroStack guides your developers) · Implementation assistance (NitroStack or a partner builds, quoted). Requests are prefilled, reviewable and simulated.
