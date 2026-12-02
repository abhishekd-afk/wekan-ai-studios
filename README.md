# Agency Kit

A local prototype that helps an agency founder answer five questions about each client: what can I sell, how can I sell it, how much can I make, how can I build it, and how can I ship it.

## Run

Use Node.js 20 or later and Google Chrome.

```sh
npm ci
npm run dev
```

Open [Agency Kit](http://127.0.0.1:5173/). The app opens directly into onboarding:

1. **Client.** Enter a client name and website, or pick a fictional example (Maple & Main Salon, Fernwood Outdoor, Harbor Works).
2. **Reading.** The dev server reads the client's public homepage and lists what it found. Fictional `.example` sites use labelled fixtures. If the page can't be read, you add what the client needs instead. Two optional questions about your agency personalize the estimate.
3. **Opportunity.** One recommendation with quoted evidence and the client value. Alternatives and prerequisites sit behind disclosures. If nothing fits, the app says so and lets you choose a solution or save the client for later.
4. **Demo.** An interactive demo personalized to the client, with a guided walkthrough and a share link.
5. **Earnings.** One-time and monthly price, cost, profit and margin; usage scenarios; who builds it.
6. **Save.** Continue with Google (simulated, clearly labelled) or save in this browser. Everything carries into the workspace.

The workspace has five areas: **Home** (what's next and projected revenue), **Clients**, **Templates**, **Active solutions** and **Billing**. Each solution moves through Explore → Earnings → Build → Test → Deploy → Maintain.

## Prototype states

The **Prototype** menu (top right) has three options. Each uses its own browser storage.

| Option | What it does |
| --- | --- |
| Restart onboarding | Clears the onboarding draft, after confirmation if you've started. Anything already saved stays in your workspace (`#/saved`). |
| Open workspace | Opens a separate workspace that starts empty. If it already has records, you can continue or clear it. |
| Load demo workspace | Loads a fresh copy of Alder Studio, a fictional agency with six clients, two live sample releases (one with an open incident, one above its usage estimate), one opportunity at earnings and one with failing tests. |

Clients accepts CSV and XLSX import (duplicates by website are skipped) and CSV export. Clients from the earlier prototype's storage can be copied in from **Clients → Records from the earlier prototype**; those stores are never modified.

## Verify

```sh
npm run typecheck
npm run build
npm test
npm run test:browser
```

`npm run test:browser` needs the dev server running and Chrome installed. Set `CHROME_PATH`, `BASE_URL` or `SCREENSHOT_DIR` to override defaults. `node tests/screenshots.mjs [dir]` captures a full walkthrough (default `review/v8/after`).

## What is real and what is simulated

| Real | Simulated or illustrative |
| --- | --- |
| Public homepage reading through the dev server (`/api/site`), with private-address, port and redirect checks | Google sign-in (no OAuth; records a local event only) |
| Shopify product data from a store's public `/products.json` when the homepage shows Shopify | Sandbox connections, test runs and deployments (no external calls) |
| Published hosting and model rates (checked 2 Dec 2026) | Labour, consultation and implementation rates (illustrative, editable) |
| All calculations, test gating and deployment state rules | Usage, incidents and revenue in the demo workspace (fictional sample data) |

Nothing in the app sends messages, charges cards, books appointments or deploys anything. Billing shows projections only and an empty "Invoiced" column.

[Product transformation notes](docs/PRODUCT_TRANSFORMATION.md) · [Completion report and screenshots](review/v8/README.md) · [Decision log](docs/DECISIONS.md)
