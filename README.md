# WeKan AI Kit

A local prototype that helps an agency founder discover which AI solutions they could sell to each client, try them, see the economics and then build and ship them. Solutions run as MCP servers hosted on NitroStack; the brand stays WeKan AI Kit.

## Run

Use Node.js 20 or later and Google Chrome.

```sh
npm ci
npm run dev
```

Open [WeKan AI Kit](http://127.0.0.1:5173/). The app opens directly into onboarding. Every input has a **Fill demo data** button that fills realistic, fictional values (cycling through several scenarios). It never submits anything, and the values stay editable.

1. **Add a client.** Name and website only, then **Find opportunities**.
2. **Understand.** The dev server reads the public homepage. The screen shows the page text, checks tied to real events and "Here's what we found about [client]". Fictional `.example` sites use labelled fixtures. If the page can't be read, the app says so and moves to questions.
3. **Questions.** One to three adaptive questions, one per screen. Each has large options, an "unsure" option and a free-text answer. Questions stop once the evidence is sufficient. You can go back and change an answer.
4. **Anything else.** An optional note and files. Text files are read in the browser and nothing is uploaded. Skipping is as easy as continuing.
5. **Opportunities.** One filter row (Recommended, All 7 and four categories), ordered by relevance, with the strongest match shown first and largest. Each card states the problem, the solution and why it fits. Each opportunity is one continuous page:
   - **The problem:** a business-language headline, with what was observed, what you confirmed and our hypothesis kept apart.
   - **How it works:** a business view (the customer journey with small UI previews) and a technical view (the demo engine's simulated trace drawn across user, app, MCP server and systems, with an inspector).
   - **The details:** seven questions, with architecture (core engine, industry pack, client configuration, stack slots, environments) collapsed.
   - **What if…?:** a scripted helper that proposes changes. You preview the impact, then apply or undo; nothing changes until you apply.
   - **See it in action:** the demo with the current configuration, a walkthrough placeholder and an optional behind-the-scenes canvas.
   
   Progress is tracked per opportunity, and switching opportunities never loses work.
6. **Economics.** What it costs you, what you charge and what you keep (one-time and monthly), with prices, usage and builder as the only inputs. Everything else is under **Advanced economics**, labelled Published, Illustrative or Your figure.
7. **Review.** Client, opportunity, a demo preview, the commercial estimate, completed milestones and what remains (Build → Test → Ship). **Ship it to your client** opens the simulated Google sign-in (or save in this browser). Nothing is deployed at this point. Everything carries into the workspace.

The workspace has **Home**, **Clients**, **Templates**, **Active solutions** and **Billing**. Billing has an agency overview and a per-client view. Each solution moves through Explore → Economics → Build → Test → Deploy → Maintain.

## Prototype states

The **Prototype** menu (top right) has three options, each with its own browser storage.

| Option | What it does |
| --- | --- |
| Restart onboarding | Clears the onboarding draft, after confirmation if you've started. Anything already saved stays in its workspace (`#/saved`). |
| Open empty workspace | Opens a separate workspace that starts empty. |
| Load populated demo workspace | Loads Alder Studio, a fictional agency with clients, two live sample releases (one with an open incident), pipeline work and a failing test run. |

## Verify

```sh
npm run typecheck
npm run build
npm test
npm run test:browser
```

`npm run test:browser` needs the dev server running and Chrome installed. Set `CHROME_PATH`, `BASE_URL`, `SCREENSHOT_DIR` or `ONLY` (a journey-name regex) to override the defaults. `node tests/screenshots.mjs` captures the full journey into `review/v9/screens`.

## What is real and what is simulated

| Real | Simulated, illustrative or placeholder |
| --- | --- |
| Public homepage reading through the dev server (`/api/site`), with private-address, port and redirect checks | Google sign-in (no OAuth; a local record only) |
| Shopify product data from a store's public `/products.json` | Demo conversations, execution traces and token counts (labelled simulated or estimated) |
| Published hosting and model rates (checked 2 Dec 2026) | Labour, consultation and implementation rates (illustrative and editable) |
| All calculations, intake logic, test gating and deployment rules | The "Explore further" helper (scripted, not a live model) and the walkthrough video (placeholder) |
| Measured active time on the save screen | Usage, incidents and revenue in the demo workspace (fictional) |

Nothing in the app sends messages, charges cards, books appointments or deploys anything. Billing shows projected, manual and simulated figures; the Actual column is always empty.

[Product notes](docs/PRODUCT_TRANSFORMATION.md) · [v9 report and screenshots](review/v9/README.md) · [Decision log](docs/DECISIONS.md)
