# v31 — Final targeted refinements: completion report

The work covers only the three issues in the brief. Screenshots are in `after/`. Decisions and their reasons are in `docs/DECISIONS.md` under "v31".

## What I found first

1. **The impact button appeared too early.** It showed on the first validated completion (for example, a booking with nothing qualified before it). Nothing defined what a complete session looks like.
2. **The impact and comparison screens were text-heavy.** The impact screen had three labelled sections. The comparison had four text blocks.
3. **Revisions skipped the agency's review.**
   - Confirm changes re-confirmed the scope on the agency's behalf, generated v2 and went straight to the proposal page.
   - The system check only recognised a capitalised name directly after a verb. "Sent into their Salesforce CRM" was recorded as an unsupported custom requirement.

## What changed

### 1. Predefined success scenarios (`src/product/scenarios.ts`)
- **Scenario definition.** Each template has one: context, required information, alternatives, ordered milestones and the artifact.
- **Milestones come from validated state,** never from message counts or keywords. `outcomeOf` returns nothing until the scenario is complete.
- **Star Health leads milestones:** need → preferences → options → a policy answer → time → confirmed booking. The enquiry form gives the need and the preferences in one message, so they count together.
- **Undoing a step reopens its milestone.** This covers a cancelled booking or ticket and an emptied cart; the impact button then disappears.
- **Non-chat sandboxes** keep a small session log. "Tailored" means the input was changed after the first run, not just a second run.
- **Progress hint.** While a scenario is incomplete, the footer shows a quiet "2 of 6 · Next: …". Free exploration is unchanged, and you can keep going after completion.
- **Guided walkthroughs play the full scenario** (screenshots `v31-sandbox-*`):
  - Star Health leads: enquiry, options, a waiting-period question, time, confirm.
  - Knowledge: a follow-up question, then a ticket, or a meeting when tickets are off.
  - Shopify: adds a product question.
  - Each sandbox tour: adds one adjustment step.

### 2. Impact and comparison
- **Impact screen:** headline → the session's artifact → one value sentence with one highlighted phrase → "See the comparison".
- **Comparison:**
  - conventional steps with waiting links;
  - against: enquiry → "Handled by the assistant" → result (for example, Qualified consultation);
  - one line on what people stay responsible for, one closing statement and an "illustrative" note.
- No savings claims. The footer is only Back to product and Close.

### 3. Revision downstream sync
- **System names are recognised anywhere in the request,** for every integration the template offers. If that integration isn't required yet, the capability that needs it is added. "Into their Salesforce CRM" now:
  - adds the CRM capability;
  - names Salesforce;
  - adds the access requirement, the acceptance test and the cost change.
- **Every change is classified:**
  - new functionality or modified functionality;
  - new software integration or new data source;
  - additional deliverable (joins scope, and the price question opens);
  - implementation assistance (preselected only when asked for by name);
  - delivery requirement;
  - custom requirement (quote pending);
  - commercial-only.
  The type is shown before confirming.
- **Confirm changes** applies the solution, requirements, scope and prices in one write. It no longer re-confirms anything for the agency. It opens the first affected section:

  | Change | Review order |
  |---|---|
  | Solution or integration | Solution → Scope → Economics → Proposal |
  | Scope only | Scope → Economics → Proposal |
  | Commercial-only | Economics → Proposal |

- **A small trail shows the order** on those pages (`desktop-32`). Steps count only in order. Economics and the proposal's Continue send the agency back to the first open step.
- **v2 is generated from Economics,** so its prices always match the confirmed scope.
- **Implementation stays locked** until the client approves.
- **Nothing else changes:** unaffected confirmations stay as they are, and a failed apply leaves the workspace untouched.

## Test results (6 Dec 2026, dev server at 127.0.0.1:5176)
- `npm run typecheck`: pass.
- `npm run build`: pass, with the existing chunk-size warning only.
- `npm test`: 116 / 116 pass. New tests cover:
  - every template × client × capability variant: incomplete at the start and after its first step, complete after its walkthrough;
  - repeated prompts and keywords don't complete;
  - a cancelled booking reopens its milestone;
  - each revision classification and its review order;
  - commercial-only skips solution and scope;
  - order enforcement;
  - an atomic failure.
- `npm run test:browser`: the full run passed 34 of 35 journeys. The failure was Path B, which still expected a commercial-only revision to land on the proposal. I updated it to go through Economics, and it then passed when re-run on its own. I did not repeat the full suite after that one change.

## Limitations
1. **Detection is a labelled word match, not language understanding.**
   - Revision detection: a system is recognised only if it is named in the template's examples (for example "HubSpot, Salesforce, Pipedrive"). Other names become custom connectors.
   - Deliverables: recognised from words such as report, dashboard, training or documentation.
2. **Some core-only scenarios are short.** With only core capabilities, the knowledge desk completes after two answers and the reactivation sandbox after two actions, because there is nothing further to act on. Every variant still needs more than one step.
3. **Recorded walkthrough videos are stale.** They predate the longer walkthroughs; re-record them with `npm run record:walkthroughs`.
4. **Nothing is committed.**
