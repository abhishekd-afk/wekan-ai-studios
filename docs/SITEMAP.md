# Sitemap, data model and transitions

## Mental model
A familiar agency CRM: **Clients** (who you serve) → **Proposals** (what you're selling them) → **Projects** (what you're delivering) → **Live** (what you maintain). The seven agency problems are answered inside these objects, not as a stage bar:

| Agency problem | Where it is answered |
| --- | --- |
| What to sell / which clients | Client → *Find an opportunity*, Templates |
| How to convince | Proposal → Overview walkthrough, client presentation |
| What to charge / profit | Proposal → Pricing |
| Don't build from scratch | Templates matched into every proposal |
| Lack technical expertise | Developer consultation, technical review, implementation help |
| Deployment & maintenance | Project → setup, test, deploy; Live health and issues |

## Data model (org-scoped)
```
Account ─< Membership >─ Organization ─< Invitation
Organization ─< Client ─< Contact
                Client ─< Activity (note | call | email | meeting | system)
                Client ─< Document (text extracted or "unreadable")
                Client ─< Proposal ─< Revision, AgreementVersion
                          Proposal ─1 Project (created on acceptance)
                          Proposal ?─ expandsProject (follow-on work)
                          Proposal ─< AssistanceRequest (consultation | implementation)
                Project status: setup → build → test → deploy → live (issues while live)
```
Rules: duplicate clients blocked by normalized name or website domain. Deleting is replaced by *Archive* (history preserved). A declined proposal never changes the client.

## Navigation (agency workspace)
Sidebar: org switcher · **Clients** · **Proposals** · **Projects** · **Templates** · Settings (Organization, Team, Rates) · account menu (Sign out). Admin lives in a separate portal.

```
#/                         Demo launcher (7 scenarios, reset per scenario)
#/<s>/signin | signup | verify | onboarding | invite/:code
#/<s>/clients              list, search, status filter, Add client (sheet)
#/<s>/clients/:id          Overview · Activity · Contacts · Documents
#/<s>/clients/:id/discover Find an opportunity (inputs → 1 recommendation + ≤2 alternatives → ≤3 questions)
#/<s>/clients/:id/requirement  Known requirement → matched templates → proposal
#/<s>/proposals            pipeline list (Draft, Presented, Revising, Approved, Agreement sent, Won, Declined)
#/<s>/proposals/:id        Overview · Pricing · Technical · Agreement (one primary action in header)
#/<s>/present/:id          client-facing presentation (no agency economics)
#/<s>/projects             In delivery · Live · Needs attention
#/<s>/projects/:id         Setup · Build · Test · Deploy → Live (health, usage, cost, issues, expansion)
#/<s>/templates[/:id]      4 categories, Shopify collection, "Use template"
#/<s>/settings[/team|/rates|/account]
#/admin-demo/admin         NitroStack admin: agencies, members, template availability, agreement defaults
```

## Proposal state machine (header primary action)
| Status | Primary action | Result |
| --- | --- | --- |
| Draft | Present to client | opens presentation, status → Presented |
| Presented / Revising | Record client response | Approved · Wants changes (objection guidance) · Declined |
| Approved | Prepare agreement | feasibility gate if needed → agreement v1 → Agreement sent |
| Agreement sent | Record acceptance | signer + date → Won, Project created |
| Won | Open project | — |
| Declined | Reopen (secondary) | client untouched |

Feasibility gate: `pendingAction` is saved; review outcome **Feasible / Feasible with conditions** resumes it immediately; **Needs further assessment** creates a prefilled developer consultation and keeps the action pending (resumes when the response is recorded); **Not feasible** offers reduce scope, swap template or decline. Review is invalidated only when components/integrations change (fingerprint), not price.

After acceptance, a price/scope edit creates a revision and a new agreement version (status → Agreement sent); the project shows *Awaiting updated acceptance* and deploy is blocked.

## Project transitions
Setup (authorizations, configuration, repository for non one-click, owner) → Build (tasks; one-click skips) → Test (run; failures link to the fix) → Deploy (ownership confirmation, simulated NitroCloud progress, retry) → Live (health, usage, monthly cost vs budget, responsibilities, issues → troubleshoot → retest → resolve; *Propose expansion* creates a linked proposal, live solution untouched).
