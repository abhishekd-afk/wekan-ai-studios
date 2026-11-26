# NitroStack Agency Kit (prototype)

Helps service agencies earn more from the clients they already have: find an AI solution worth selling, price it profitably, present it, agree terms, deliver it on NitroStack and maintain it.

## Run

Node.js 20+.

```sh
npm ci
npm run dev        # http://127.0.0.1:5173/#/
```

The root URL opens the **demo launcher** with seven independent scenarios (each keeps its own progress in this browser and can be reset on its own):

| Scenario | Starts at | Use it for |
| --- | --- | --- |
| Sign up | Sign-up form | Account, email verification (simulated inbox), agency setup — or accept a team invitation |
| New, empty agency | Empty client list | First-run experience |
| Agency with clients | Northstar Digital | Client CRM, discovery, pricing, presenting, negotiation; switch to *Meridian Advisory* (org switcher) for a no-developer agency |
| Existing client requirement | Swiftline Logistics | Requirement → proposal → feasibility → agreement → delivery |
| Approved project | Bloom & Co. project | Setup, build, tests, deployment |
| Live client needs attention | Harbor Home | Maintenance issue, budget overrun, justified expansion |
| NitroStack administrator | Admin portal | Agencies, template availability, agreement terms |

Demo sign-in: the scenario's email with password `demo-password` (admin: `admin@nitrostack.example`). Most forms have **Fill demo data**. Anything that would contact an outside service is marked **Simulated**.

## Product structure

Clients → Proposals → Projects (→ Live), plus Templates and Settings. See [docs/SITEMAP.md](docs/SITEMAP.md) for the sitemap, data model and state machines, and [docs/DECISIONS.md](docs/DECISIONS.md) for decisions, assumptions and evidence.

## Verify

```sh
npm run build          # typecheck + production build
npm test               # domain tests (economics, state machine, regressions)
npm run test:browser   # 13 browser journeys; needs the dev server running
```

`test:browser` uses installed Chrome (`CHROME_PATH` to override, `BASE_URL` for another server, `SCREENSHOT_DIR=review/after` to refresh screenshots). Results: [QA_ACCEPTANCE.md](QA_ACCEPTANCE.md).

## Boundaries

No backend: accounts, invitations and data live in localStorage. Website "reading" uses labelled demo observations for seeded domains only; other sites are reported as unread. Only text documents are read. Client authorization, consultations, partner quotes, tests and NitroCloud deployment are simulations. Templates are candidate solution patterns, not verified production implementations.
