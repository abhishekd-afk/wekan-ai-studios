# NitroStack Agency Kit

Manage existing clients, prepare and price an AI proposal, record agreement, and deliver and maintain the solution in a local demo.

## Launch

Use Node.js 20 or later.

```sh
npm ci
npm run dev
```

Open the [demo launcher](http://127.0.0.1:5173/). Scenarios keep separate data in this browser. Reset a scenario from the launcher or the **Demo** menu.

| Scenario | Try |
| --- | --- |
| First-time credential onboarding | Choose **Fill demo data**, sign in, confirm the existing agency, and set a demo-only replacement password. Sign out and sign back in to check returning access. |
| New, empty agency | Add a company with a name alone. Open its permanent client record without starting a proposal. |
| Agency with clients | Use client contacts, notes and documents. Start a Shopify opportunity, review pricing and edit the presentation. |
| Existing client requirement | Open Swiftline Logistics. Start from its attached requirement, review feasibility and record agreement. |
| Proposal awaiting feedback | Resume Bloom & Co. Record a follow-up or conditional approval and resolve the condition before preparing the agreement. |
| Approved project | Select implementation resources, confirm access, test and try a failed deployment or failed verification before going live. |
| Live client needs attention | Repair Harbor Home’s incident and use the simulated demand to prepare an extension without replacing the live solution. |
| NitroStack administrator | Review agency access, template availability and agreement defaults. |

## Verify

```sh
npm run build
npm run typecheck
npm test
npm run test:browser
```

The browser suite uses installed Chrome and the local dev server. Set `CHROME_PATH`, `BASE_URL` or `SCREENSHOT_DIR` to override its defaults.

See the [workspace routes](docs/WORKSPACE_ROUTES.md), [verification report](QA_ACCEPTANCE.md) and [screenshots](review/PULL_REQUEST.md).

## Limits

Identity, client authorization, assistance, deployment, verification and monitoring run locally as simulations. The public demo credential is a fixture. Replacement passwords use salted browser-side verifiers for the prototype. Use a production identity provider for real accounts.

Website observations are seeded and labelled. Unfamiliar websites and unsupported files require manual context. Template listings describe candidate offers, and client presentations use scripted walkthroughs. Placeholder `.example` addresses are records of simulated endpoints.
