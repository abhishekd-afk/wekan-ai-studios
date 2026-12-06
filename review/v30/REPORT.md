# v30 — Final incremental refinements: completion report

Screenshots are in `after/`. The playground, illustrations and workspace screens were captured at 1728×900, 1440×900, 1280×720 and 390×844 (`NN-name-WxH.png`). Two revision pages were captured at 1440 wide (`desktop-30/31-*`). Decisions and their reasons are in `docs/DECISIONS.md` under the two v30 headings.

## What changed

**Intro and illustrations**
- **Trust line** (`01-intro`): it now reads "Trusted by · NitroStack customers".
- **Enquiry → app illustration** is rebalanced and loops every 9 s, with rests between passes. It stays the same size.
- **Researcher** (`02-understanding`) has a richer sequence: look up, think, write, smile, then review and nod, with blinking. Once the analysis finishes, her loop is decorative and writes nothing new.
- **Shared rules for all three illustrations:**
  - they pause off-screen and in a hidden tab;
  - each has a small pause button, and the choice is remembered;
  - they stand still under reduced motion;
  - they never take pointer events.

**Opportunities page** (`03-opportunities`)
- The content is centred vertically.
- Continue stays on screen from 1280×720 to 1728×900.
- Type is unchanged.

**Playground**
- **Context dialog** (`04-xp-context`): one sentence, "Let's begin" and a discreet close.
- **Clean start** (`05`): the greeting and starter prompts only.
- **Blank enquiry:** Send is disabled until every required answer is given.
- **Follow-ups** (`06`): after a partial answer, the assistant asks one follow-up question at a time, with chips.
- **Spotlight** (`07`): on the first validated completion, the product dims for about 1.1 s and the impact button gets a ring. Focus is not moved.
- **Session** is kept through impact and comparison until Restart.

**Impact and comparison**
- **Impact** (`08`): What happened → What the business receives → Why it matters. One action, and no savings claims.
- **Comparison** (`09`): conventional friction / what the solution handles / what the business receives / what people stay responsible for, then one value statement. It ends with Back to product and Close.

**Chat depth**
- The knowledge, leads and Shopify chats now hold 7-turn sessions:
  - follow-ups on the last answer;
  - modify and cancel, each with a confirmation;
  - comparisons where the sample data allows;
  - an honest reply to unsupported requests.
- Cancelled tickets and emptied carts no longer count as outcomes.

**Why this solution?** (`10`, `11`)
- The section navigation is gone.
- The header keeps Ask about this solution and Close.
- Back to opportunities sits at the end. Escape still closes it.

**Reveal and sign-in**
- **Reveal emblem** (`12`) gains a title bar, a status dot and a slow float and glint loop.
- **Sign-in** (`13`): the plus icon sits in a fixed 36×36 circle.

**Workspace**
- **Stage labels** are now Discovery, Proposal, Implementation and Operations. Routes are unchanged.
- **Client details after sign-in** (`14`): "Let's make this client-ready.", editable website and name, and the optional "Anything else we should know about your client?" with its helper text.
- **Gap after the stage navigation** is 32–40 px, and narrow pages are no longer centred.

**One solution per project**
- Saving onboarding makes one project per kept opportunity.
- **Solutions page** (`15`, `16`): single-select, and "Included in this project" is gone.
- Picking a different solution offers "Start a separate project" for the same client.

**Requested changes** (`desktop-30`, `desktop-31`)
- The revision page goes request → clarify → review. The review shows what changes for Solution, Requirements, Scope, Implementation, Economics and Proposal.
- Confirm changes applies everything in one write.
- Implementation stays locked until v2 is approved.

**Rejected proposals and the solution brief**
- **Rejected** offers Put on hold or Delete project. Delete has an explicit confirmation and removes only that project.
- **Solution brief:** Download Markdown is removed.

## Test results (run on 6 Dec 2026 against the dev server at 127.0.0.1:5176)

- `npm run typecheck`: pass
- `npm run build`: pass (existing chunk-size warning only)
- `npm test`: 110 / 110 pass
- `npm run test:browser`: 35 / 35 journeys pass

## Limitations and open items

1. **Existing multi-solution projects are not migrated.** Older projects that hold several solutions stay as they are, with a note. Splitting them needs a decision about which proposal version and approval each part keeps. That is a destructive change, so it waits for your approval.
2. **Recorded walkthrough videos are stale.** They still show the old starting state (the prefilled enquiry) and the old chips. Re-record them with `npm run record:walkthroughs`.
3. **Chat depth is bounded by the sample data:**
   - knowledge has no meaningful comparison (one figure per topic);
   - leads has no prices;
   - Shopify has no returns, shipping or quantity data, so those requests are declined plainly;
   - a policy question the guide doesn't cover can become a ticket in a sample "Service Desk" queue (SD-1201). That queue name is new sample data.
4. **The revision analysis is a labelled word match, not language understanding.** The "Try again" recovery path is covered by unit tests only.
5. **Workspace pages scroll on purpose.** Their Dock stays fixed. At 390 wide the opportunities, reveal and sign-in screens scroll a little.
