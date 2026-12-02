# v11: UX refinement and product guardrails

An incremental refinement of the v9 app. The rule was to remove before adding. Every screen now leads with what the founder could sell and why it matters, and has one primary action.

## Before and after

| Screen | Before | After |
| --- | --- | --- |
| Client analysis | ![](before/03-found.png) | ![](after/03-found.png) |
| Question | ![](before/06-question-2.png) | ![](after/06-question-2.png) |
| Opportunities | ![](before/08-opportunities.png) | ![](after/08-opportunities.png) |
| Problem | ![](before/09-problem.png) | ![](after/09-problem.png) |
| How it works | ![](before/10-diagram.png) | ![](after/10-business-view.png) ![](after/11-technical-view.png) |
| Explore changes | ![](before/15-ask.png) | ![](after/14-ask-preview.png) ![](after/15-ask-applied.png) |
| Economics | ![](before/16-economics.png) | ![](after/18-economics.png) |
| Final review | ![](before/18-save.png) | ![](after/20-review.png) |

The full set is in `after/` (36 screenshots, including mobile and a Shopify walkthrough).

## What was removed

- The "Taking shape" side panel.
- Answer feedback pills and the check list on the analysis screen.
- The intro sentence under every section heading.
- The repeated template name and outcome in the opportunity hero.
- Fit tags on opportunity cards.
- The parallel "All 7" toggle.
- The pan-and-zoom node map, whose business view only renamed the technical nodes.
- The first-year result card.
- The competing save buttons on the final screen.

## What changed

1. **Client analysis.**
   - Heading: "We've analyzed X", with up to four findings, each with its quote. The same phrases are highlighted in the page preview, and a scan animation runs while the site is read.
   - Then the mandated transition line and **Continue**.
   - Seeded sites stay labelled as fictional, in the preview and next to the inferred business type.
2. **Questions:** a single column with no side panel.
3. **Discovery.**
   - One filter row, ordered by relevance.
   - The strongest match is a full-width card.
   - Every card gives the problem headline, the solution and the reason it fits. Weak matches say there's no evidence yet.
4. **Problem:** a business-language headline (for example "Missed inquiries could mean missed bookings."), then the consequence tagged "Our hypothesis", with **Observed** and **Confirmed by you** in separate columns.
5. **How it works.**
   - The business view is the customer journey with small UI previews, and it follows the configuration. Removing booking turns "Picks a time" into "Leaves details for a call back".
   - The technical view replays the guided tour through the demo engine as a sequence: user, app, MCP server, then systems. An inspector shows the request, response, permission, approval and status, with estimated tokens per request.
6. **The details:** the seven mandated questions. "How it's built" (core engine, industry pack, client configuration, stack slots, Development → Staging → Production, commercial role) stays collapsed.
7. **What if…?**
   - The helper returns alternatives and proposals.
   - **Preview impact** shows the effect on functionality, customer journey, integrations, tools and calls, hours, and setup, monthly and cost figures.
   - **Apply change** updates the views, demo and economics, and shows an "Applied" bar with **Undo**. Nothing changes before Apply.
8. **See it in action:** the last section. It shows the capabilities included, a walkthrough thumbnail labelled "No recorded video yet", and an optional "behind the scenes" canvas, off by default. The canvas keeps the simulated tool-failure switch.
9. **Economics.**
   - Three answers: It costs you, You charge, You keep (one-time and monthly).
   - Four inputs: setup price, monthly price, usage level and who builds it.
   - Everything else is in **Advanced economics**, still labelled Published, Illustrative or Your figure.
10. **Final review.**
    - Shows the client, the opportunity, a demo preview (it opens the share link), the estimate, milestones and Build → Test → Ship.
    - **Ship it to your client** is the only primary action and the only way to open sign-in. "Save in this browser" moved into the dialog.
    - Closing the dialog keeps all work and says so. The copy says nothing is deployed yet.

New module: `src/product/story.ts` holds per-template headlines, roles, journeys, layers and stack slots. `advisor.ts` gained `promptsFor`, `applyChanges` and `impactOf`.

## Acceptance test (every onboarding screen)

Each screen was checked against the eight questions:

1. Is the purpose clear in five seconds?
2. Is there one dominant hierarchy?
3. Is there one primary CTA?
4. Has anything been removed without loss?
5. Does it stay progressive?
6. Are the labels honest?
7. Does it work on mobile?
8. Is it consistent with the rest?

Remaining compromises:

- The opportunity page has a secondary "Next section" button per section. It's kept for orientation.
- The workspace solution pages were left as they were apart from the shared components.

## Persona walkthroughs (simulated, not human research)

These were scripted walkthroughs run by me against the screenshots. They are not usability validation.

- **Non-technical founder:** reaches a booked-appointment journey and three money answers without seeing MCP. The technical detail is one toggle away.
- **Technical founder:** the technical view shows real tool names, inputs and permissions, and the canvas allows simulating a failure.
- **Shopify agency owner** (Fernwood, `after/32`–`35`): the shopping-app opportunity comes first, the journey goes from ChatGPT to checkout, and the technical view shows `search_products` → `check_inventory` → widgets.
- **Established consultancy:** "How it's built" shows layers, stack slots and environments. Advanced economics exposes every cost input.

## Edge cases covered

- **Browser suite:**
  - an unreadable site (honest fallback, then no match);
  - changing answers through the history;
  - switching opportunities while keeping progress;
  - preview, apply and undo of a change, checked in storage and in the business view;
  - a simulated tool failure in the demo;
  - double-clicks on save, and a reload during sign-in (resumes at "One last thing");
  - cancelling sign-in (work kept);
  - mobile with no horizontal overflow, and reduced motion (the suite runs with `reducedMotion: 'reduce'`);
  - workspace, billing and deployment journeys.
- **Domain tests:**
  - proposals never mutate the configuration;
  - the impact matches `economics()`;
  - undo is exact;
  - core capabilities can't be removed;
  - each journey only references real capabilities and survives with core capabilities only;
  - the roles match the mandate;
  - the request desk carries its validation caution.

## Tests

`npm run typecheck`, `npm run build`, `npm test` (50 of 50) and `npm run test:browser` (19 of 19 journeys) all pass. Screenshots are regenerated with `SCREENSHOT_DIR=review/v11/after node tests/screenshots.mjs`, which is now the default output.

## Limitations and decisions for you

- **Template specification:** the specification the mandate refers to (configuration files, industry packs, risks) was not found in the repository, ~/Downloads or earlier chats. Layers and stack slots are derived from `catalogue.ts`, and no file names were invented. Please supply it if exact slots matter.
- **Lovable reference:** lovable.dev serves a Cloudflare verification page to headless Chrome. I did not bypass it, so the visual direction follows the mandate's description.
- **Customization switches:** the switches under "What can be customized?" still apply immediately. They are explicit controls rather than assistant suggestions. Routing them through Preview → Apply would be more consistent but adds a step; I recommend keeping them direct.
- **Undo:** it reverts the last helper-applied change to the configuration from before that change. Switch edits made in between are overwritten.
- **Walkthrough:** no recorded walkthrough video exists. The thumbnail plays the scripted tour.
