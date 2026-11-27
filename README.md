# NitroStack Agency Kit

Manage existing clients, prepare and price an AI proposal, record agreement, and deliver and maintain the solution in a local demo.


Try the [WeKan × AWL demo](docs/WEKAN_AWL_DEMO.md) for the branded, resumable showcase.

## Launch

Use Node.js 20 or later.

```sh
npm ci
npm run dev
```

Open the [demo launcher](http://127.0.0.1:5173/). Scenarios keep separate data in this browser. Reset a scenario from the launcher or the **Demo** menu.

| Launcher entry | What to show |
| --- | --- |
| First-time agency access | Fill demo data → sign in → profile, agency, developers?, logo, password → workspace. Sign out and back in: setup is skipped. |
| Add or import clients | *Add client* asks one question per screen (each Fill demo data gives a different business). *Import* takes CSV/XLSX, previews valid / incomplete / invalid / duplicate rows and never overwrites. *Export* downloads client info. |
| Find a Shopify opportunity | Fernwood Outdoor → *Find an AI opportunity* → sources → profile → 4 Shopify-specific questions → recommendation + alternatives → blueprint → proposal preparation → presentation. |
| Existing client requirement | Swiftline Logistics → *Work on an existing requirement* → discovery skipped → scope with a custom connector → developer consultation → agreement → delivery. |
| Presentation, negotiation and agreement | Bloom & Co. is waiting on the client: record a price objection, phase the scope, re-finalize, conditional approval, agreement, acceptance. |
| Implementation, testing and go-live | Bloom & Co. project: delivery path, access, tests (toggle a failure), deployment (toggle a failure, retry), live verification. |
| Maintenance | Harbor Home is degraded and over budget: restore it, then explore the evidence-based expansion. |
| NitroStack administrator | Agencies, template availability, agreement defaults. |

## Verify

```sh
npm run build
npm run typecheck
npm test
npm run test:browser
```

The browser suite uses installed Chrome and the local dev server. Set `CHROME_PATH`, `BASE_URL` or `SCREENSHOT_DIR` to override its defaults.

See the [workspace routes](docs/JOURNEY.md), [verification report](QA_ACCEPTANCE.md) and [before-and-after screenshots](review/awl/README.md).

## Limits

Identity, client authorization, assistance, deployment, verification and monitoring run locally as simulations. The public demo credential is a fixture. Replacement passwords use salted browser-side verifiers for the prototype. Use a production identity provider for real accounts.

Website observations are seeded and labelled. Unfamiliar websites and unsupported files require manual context. Template listings describe candidate offers, and client presentations use scripted walkthroughs. Placeholder `.example` addresses are records of simulated endpoints.
