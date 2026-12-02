# Agency Kit

Find AI opportunities for current clients, try the solution, estimate its economics, and configure, test, release and maintain a local sample.

## Run

Use Node.js 20 or later.

```sh
npm ci
npm run dev
```

Open [Agency Kit](http://127.0.0.1:5173/). Select **Find a client opportunity**, then use **Fill demo data** beside the client name and website to try booking a haircut for Maple & Main Salon. The path is Client → Try it → Estimate → Sign up. At **Create your workspace**, choose the Google demo or save as a guest. The Google demo records one browser-local `signup_demo` event, visible through **View local sign-up activity** after saving. It sends no external analytics.

The **Prototype states** dropdown has three options.

| Option | Where it goes |
| --- | --- |
| Restart onboarding | Reset the onboarding draft after confirmation. Saved opportunities remain available. |
| Open workspace | Open the initially empty workspace. Changes persist separately from onboarding and the demo. |
| Load demo workspace | Open fictional clients, saved opportunities and two verified sample releases, with simulated usage and client-level billing projections. |

Clients accepts CSV and XLSX. The earlier prototype used separate browser storage. If it contains clients, **Clients → Earlier workspace records** lets you copy a selected roster and download historical records. Older proposals and releases do not become active projects or billing entries.

## Verify

```sh
npm run build
npm run typecheck
npm test
npm run test:browser
```

Browser verification uses Chrome and the local dev server. Set `CHROME_PATH`, `BASE_URL` or `SCREENSHOT_DIR` to override defaults.

[Implementation and verification](docs/PRODUCT_TRANSFORMATION.md) · [Before and after](review/transformation/README.md)

## Prototype boundaries

Public homepage reading is opt-in and only succeeds if the public HTTPS site permits browser access. Discovery uses the returned excerpt or supplied context and can return no match. The saved project and its estimates live in browser storage. Local identity, the preview interactions, scoped test results, deployments and observed consumption are explicitly simulated. Billing contains estimates, with no external charges or invoices.
