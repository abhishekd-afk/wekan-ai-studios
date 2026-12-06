# WeKan AI Studios

A local prototype that helps an agency founder discover which AI solutions they could sell to each client, try them on the spot, then design, price, build, ship and run them. Solutions run as MCP servers hosted on NitroStack; the brand is WeKan AI Studios, shown with the official WeKan logo (`public/brand/wekan.svg`, drawn by `Brand.tsx`).

## Run

Use Node.js 20 or later and Google Chrome.

```sh
npm ci
npm run dev
```

Open [WeKan AI Studios](http://127.0.0.1:5173/). The app opens directly into onboarding. There are exactly two prepared scenarios. A small **Fill demo data** button in the top bar fills Star Health Insurance (`starhealth.in`); it never submits, and the value stays editable. **Try a sample client** opens the fictional Medline scenario. Any other website is read live.

1. **Introduction.** The WeKan AI Studios logo, "Sell AI solutions to your clients.", one website field and **Find opportunities**, with "No AI expertise or sign-up required to explore." A small illustration plays once (about two seconds) and settles as soon as you use the form: an enquiry becomes a compact app with a customer profile, then a quiet confirmation. Below, "Built on technology trusted by teams at" and NitroStack's customer logos on a slow, pausable, monochrome track (still under reduced motion).
2. **Analysis.** Website → extraction → findings. A live read shows a scanning line while the page is fetched; a prepared summary says so and never pretends to scan. The fragments that move are text the read returned, and the findings appear one by one into reserved space.
3. **Understanding.** "Here's what we learned about [client]." At most three findings, each with an icon, a title and one sentence (a researcher beside them notes each one as it appears, then nods; hidden on phones), a note on where they came from, and "There's an interesting opportunity here." with **See what you can sell**. **Edit or add information** opens one editor with three tabs: Client (name and website), What we found (read-only until you edit a finding; each links to its source) and Add information (notes, documents read in the browser, links never opened, with a warning against credentials). Nothing changes until **Save changes**.
4. **Opportunities.** "Here's what you could offer [client]." A horizontal single-select picker with the strongest match selected, one sentence, and the application's starting state. For Star Health, the app uses its public colours and type (never its logo) and is labelled an independent solution preview. The three actions shift emphasis as you go: **Experience the solution** first, then **Why this solution?**, then **Continue**; nothing is disabled and nothing moves.
   - **The experience** opens full screen in three places: the context ("You're a customer exploring health insurance for your family.") with **Experience the product**; the product itself, where the time goes (for the consultation desk: cover cards, sourced policy information, corrections applied in place, a live enquiry panel, the advisor's calendar, a focused confirmation, then changing or cancelling the appointment; suggestions follow the conversation and never repeat); and, only when you choose **See the business impact**, which appears once the sandbox reaches a real outcome and disappears if it's undone, the outcome (the business object, with one action, **See the comparison**) and an illustrative comparison of the usual process against the solution, with **Back to product** and **Close**. **Guided walkthrough** performs the same actions and can pause, resume and restart; **Technical view** opens a light side panel with the run's real tool calls.
   - **Why this solution?** opens an explainer: the opportunity, why it may fit (what the website shows against what we infer), what changes, how it works (Business and Technical views, full width), requirements, integrations and limitations, and questions. **Ask about this solution** opens a narrow assistant that never changes anything silently.
5. **Reveal.** "Your first AI solution preview is ready." An emblem of the kind of product prepared, with the client's initial and accent (labelled "Prepared preview · not run" when nothing ran), then "Now, make it client-ready." and **Continue with this opportunity**, which opens the simulated Google sign-in and lands in the project.

Star Health's findings are a summary of its public homepage prepared on 6 December 2026. Its opportunities (Lead Qualification & Consultation Desk, Policy Knowledge Assistant) are hypothetical; advisors, calendars and the policy wording are sample data.

After sign-in there are two ways in, and no third. **With a real client** (Star Health, or any site you typed), you land in that client's project on "Let's make this client-ready.", with the website, name, notes, findings, chosen opportunity and your runs carried over and nothing asked again. **With the sample client** (Medline), nothing from the sample is saved; the workspace opens on "Let's start with your client." for a fresh, real client.

The workspace has five destinations, **Home**, **Clients**, **Projects**, **Templates** and **Billing**, with **Settings** and **Help & support** in the sidebar footer. Home lists what's next, what's waiting on clients (shared proposals, requested access), what's in progress and what's live. A project holds one or more compatible templates and moves through four stages, each with one outcome and a few steps; every page has one headline and one primary button, bottom right.

- **Discover: a clearly scoped solution you can confidently offer.** Client details; questions, one at a time and only while an answer would change the recommendation, scope or price (skipped when there's nothing to ask); what we understand (from the website, from you, inferred, still to confirm); solutions (compare, experience and include more than one; incompatible ones become their own project; weak fits show what they assume); and the scope (capabilities, business rules, systems the client uses, what "done" means, responsibilities and limits, custom requirements with feasibility, undoable changes).
- **Sell: a proposal the client approves.** Economics (what the client pays, what it costs you, what you keep; optional additions are listed with their price change and never preselected); the proposal (an opening paragraph and four assets generated from one version: walkthrough video, interactive experience, solution brief in Markdown and PDF, estimate; once shared, a change makes a new version and marks which assets changed); and client approval (approved, approved in part, changes requested, postponed or declined, with optional evidence and a follow-up date). Nothing is sent, signed or negotiated in the app.
- **Deliver: the approved solution built, tested, deployed and verified.** Setup & access (simulated authorization, or a copyable request for the client to grant access through each system's own sign-in; no credentials are ever asked for), build (a deterministic assembly that names each failing step and its fix), test, review of the tested build, deploy per environment and verify. Production waits for passing critical tests and the client's approval of the current proposal; Development and Staging stay open.
- **Live: a reliable solution that keeps delivering value.** Overview, analytics, deployments and versions, monitoring and incidents, configuration, access and handover, usage and billing, and the project history. **Update solution** starts a new draft version; the live one keeps serving until the new one is deployed and verified.

## Prototype states

The **Prototype** menu (top right) has three options, each with its own browser storage.

| Option | What it does |
| --- | --- |
| Restart onboarding | Clears the onboarding draft, after confirmation if you've started. Anything already saved stays in its workspace (`#/saved`). |
| Open empty workspace | Opens a separate workspace that starts empty. |
| Load populated demo workspace | Loads Alder Studio, a fictional agency with six projects: one in Discover, one being priced, one proposal shared with Juniper Dental and awaiting its decision, one approved and in delivery, and two live. |

## Verify

```sh
npm run typecheck
npm run build
npm test
npm run test:browser
```

`npm run test:browser` needs the dev server running and Chrome installed. Set `CHROME_PATH`, `BASE_URL`, `SCREENSHOT_DIR` or `ONLY` (a journey-name regex) to override the defaults. With `SCREENSHOT_DIR` set, the suite also saves desktop and mobile screenshots of every major screen. Screenshots of every workspace and project page at 1440×900 and 390×844 are in `review/v27/after`.

## What is real and what is simulated

| Real | Simulated, illustrative or placeholder |
| --- | --- |
| Public homepage reading through the dev server (`/api/site`), with private-address, port and redirect checks | Google sign-in (no OAuth; a local record only), client system authorization and access requests (nothing is sent or connected) |
| Shopify product data from a store's public `/products.json` | Demo conversations, execution traces and token counts (labelled simulated or estimated) |
| Published hosting and model rates (checked 2 Dec 2026) | Labour, consultation and implementation rates (illustrative and editable) |
| All calculations, intake logic, sandbox business rules, test gating and deployment rules | The Explore assistant and solution editor (scripted, not a live model) |
| The replay and the downloadable walkthrough video, built from your own sandbox runs | Sandbox systems, traces and token counts (labelled simulated or estimated) |
| Measured active time on the reveal and time to first sandbox run | Usage, incidents and revenue in the demo workspace (fictional) |

Nothing in the app sends messages, charges cards, books appointments or deploys anything. Billing shows projected, manual and simulated figures; the Actual column is always empty.

Proposals are only marked as shared and decisions are recorded by you: no email, e-signature, contract or negotiation happens in the app. Development and Staging are prototype environments.

[Product notes](docs/PRODUCT_TRANSFORMATION.md) · [v27 screenshots](review/v27/after) · [Decision log](docs/DECISIONS.md) · [Pre-mortem](docs/PREMORTEM.md)
