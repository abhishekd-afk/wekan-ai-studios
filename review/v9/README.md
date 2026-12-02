# WeKan AI Kit v9: onboarding and product experience

**Outcome.** A founder can go from a client's name and website to:

- several evidence-backed opportunities;
- a working demo with a visible execution trace;
- an editable economics model;
- a saved workspace.

They can do this without typing anything, using Fill demo data. All four required checks pass: typecheck, build, 48 domain tests and 19 browser journeys. Screens are in [`screens/`](screens).

## What changed

| Area | Change |
| --- | --- |
| Brand | WeKan AI Kit name, mark and coral gradient. NitroStack appears only as hosting ("MCP server · hosted on NitroStack") and in published rates. |
| Entry | "Start selling AI solutions to your clients." Name and website only, one gradient CTA, floating example widgets, a marquee of the seven solutions. No example-client chips. |
| Understand | A browser frame with the real page text or skeleton, checks tied to actual events (request, response, signals, comparison), then "Here's what we found about [client]". A failed read is stated plainly and leads to questions. |
| Questions | One to three adaptive questions, one per screen. Each has large options, an unsure option and a custom answer. A live "Taking shape" panel shows the effect of a selection before it is submitted. The history is editable, and changing an answer resets only what depended on it. |
| Extra | Optional note and files, read locally, nothing uploaded. "Skip" sits beside "See opportunities" when nothing was added. |
| Opportunities | Filters, fit labels with a reason, and one continuous page per opportunity: problem (observed vs told vs inferred), diagram (business and technical views, pan, zoom, inspector, add or remove capabilities), demo with execution canvas and walkthrough placeholder, nine Q&A items with illustrations, and a scripted helper. Viewed and done are tracked per section and per opportunity. |
| Demos | The seven scripts are unchanged. Chat now sits beside an execution canvas showing request → AI client → MCP server → tools → systems → response, with status, inputs, outputs and estimated tokens. "Make the next tool call fail" shows a real failure path. |
| Economics | Results first (one-time, monthly, first-year with client value). Modules cover solution, usage, AI, hosting, build support, delivery costs, prices and value, each badged Published, Illustrative or Your figure. Warnings appear for zero price, loss, below-cost setup and plan limits. Fill demo data cycles small, typical and busy clients. |
| Save | Celebration with measured active time, summary cards, and "Continue with Google" as the primary action. Agency and owner are prefilled from the account. Registration resumes after interruption, and double submission is guarded. |
| Workspace and billing | Agency overview: 12-month gross profit, recurring revenue, operating costs, one-time revenue, costs and profit, per-client profit rows and a pipeline disclosure. Client view: monthly and one-time ledgers with basis labels, a by-solution table, usage history (Simulated) and recorded expenses. Import is staged for review. |

![Entry](screens/01-entry.png)
![What we found](screens/03-found.png)
![Question](screens/05-question-selected.png)
![Opportunities](screens/08-opportunities.png)
![Diagram inspector](screens/11-diagram-inspect.png)
![Demo and execution canvas](screens/13-demo-exec.png)
![Economics](screens/16-economics.png)
![Save](screens/18-save.png)
![Billing](screens/22-billing.png)
![Client billing](screens/23-client-billing.png)

## Integrity

| Element | Basis shown to the user |
| --- | --- |
| Homepage findings | Read from the public page, or "Fictional example site" for `.example` fixtures. Business type is marked inferred. |
| Opportunity reasons | Quoted source: website, your answer, your note or your file. |
| Demo traces and tokens | "Simulated trace… No real systems are called; token counts are estimates." |
| Helper | "Scripted helper… It isn't a live AI model." |
| Walkthrough | "A recorded video isn't available in this prototype…" It plays the guided tour. |
| Rates | Published: NitroStack hosting and model rates checked 2 Dec 2026. Illustrative: labour and assistance. |
| Value to client | "An estimate from assumptions you can change, not a promise." |
| Time | Measured active seconds (visible tab, input in the last 30 s). Shown only under 10 minutes. |
| Sign-in | "Prototype sign-in: nothing is sent to Google". The account is stored as `google-simulated`. |
| Billing | Projected, Manual and Simulated figures. Actual is always empty. |

No testimonials, adoption figures or customer results appear anywhere.

## Tests

| Command | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm run build` | Pass (CSS 100 kB, JS 453 kB, 140 kB gzipped) |
| `npm test` | 48 of 48 pass. New tests cover intake bounds (one to three on every fixture, with three answer strategies), unsure and custom options, back-navigation, feedback, negative answers, draft migration, answer-driven estimates, traces and credentials, single tool failure, sample messages, the advisor, billing ledgers with expenses, and fictional samples. |
| `npm run test:browser` | 19 of 19 journeys pass. They cover entry and menu, fill without submitting, the full onboarding journey with Google save and reload mid-registration, switching opportunities, local save with measured time, unreadable site and no match, custom answers, isolated states, billing overview and client expenses, maintain, build–test–deploy, staged import, client detail filters, share page, composer fill and tool failure, keyboard, offline, and mobile overflow. |

`node tests/screenshots.mjs` walks the whole journey with Fill demo data. It logs no page errors and no mobile horizontal overflow.

## Persona walkthroughs (simulated)

These were walked by the agent against the running app. They are not human usability validation; real sessions with founders are still needed.

| Persona | What worked | What was fixed or remains |
| --- | --- | --- |
| Non-technical marketing-agency founder, salon client | Reached two opportunities after two questions without typing. The business view of the diagram avoids jargon. | Fixed: only one opportunity was shown although the site mentioned a loyalty club; the redundant "You answered" quotes; cut-off diagram labels. |
| Technical dev-shop founder | Technical view shows MCP tool names, input JSON and system per step. Failure simulation is one click. | Remains: tokens are estimates from the script, not a real model run. |
| Numbers-first operator | Results come before inputs; every figure says whether it's published, illustrative or theirs; warnings appear for losses. | Remains: the published hosting figures differ between two NitroStack pages (carried over from v8, still an approval item). |
| Founder on a phone between meetings | No horizontal scroll. The inspector docks to the bottom on mobile. | Fixed: Continue on a long question list was below the fold, so it is now sticky on small screens. |

## Pre-mortem: why this could fail with real founders

| Risk | Mitigation in this build | Still open |
| --- | --- | --- |
| Founders trust the recommendation too much | Observed vs inferred separation, quoted evidence, "Not quite, show others" | Signals are keyword-based; real sites can mislead them |
| The demo reads as a finished product | Labels on traces, helper and video; share page shows no prices | A real NitroStack-hosted MCP demo would be stronger |
| Economics are taken as a quote | Badges per module, editable values, explicit estimate wording | Labour defaults are illustrative and regional |
| The Google button implies a real account | Fine print, dialog notes, stored method `google-simulated` | Production needs OAuth and server-side tokens |
| The page is long for some founders | Sticky section nav, Next action per section, progress toast | Not tested with real users |

## Edge cases

Covered by the browser or domain tests, except the 5 MB file limit and reduced-motion confetti, which were checked in code only.

- Empty or invalid entry.
- An unreadable homepage, with retry.
- All-unsure answers, ending in no match and "Save for later".
- A custom answer.
- Changing an earlier answer.
- Files over 5 MB and non-text files (name only).
- Switching opportunities.
- Zero and negative monthly price.
- Reload during registration.
- Double clicks on submit, save and deploy.
- Restart with saved records.
- Isolated storage per state.
- Offline banner.
- Share page with no economics.
- Import duplicates and staged confirm.
- Mobile at 390 px.
- Reduced motion (confetti and animations off).

## Limitations

- No real Google OAuth, NitroStack deployment, model calls or billing provider.
- The homepage reader works only under `npm run dev` or `npm run preview`.
- The helper is scripted and answers a fixed set of intents.
- The walkthrough is a placeholder, not a recording.
- Intake and ranking are deterministic keyword rules, not a model.
- Persona walkthroughs are simulated.
