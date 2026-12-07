# WeKan AI Studios: design audit (Phase 1 of 4)

Method: dual assessment, as the Impeccable critique playbook requires. Assessment A is the design review from this session, in the browser and in code. Assessment B is the Impeccable detector, run by a separate agent (`1efd00d5`). Two more separate agents supported them: a quantitative CSS and TSX audit (`e4eb6fae`) and reference and behavioural research (`4fe50bc2`).

Date: 6 Dec 2026. Scope: the whole served app, covering onboarding, the experience, “Why this solution?”, the reveal, sign-in, the workspace, all four project stages, revision, and the 390 px and 1280×720 viewports.

This phase is research only. No product code, styles or copy were changed. The only artefacts added are this file and the screenshots in `review/audit/`.

> **Product context check (requested).** `PRODUCT.md`, `DESIGN.md` and `CLAUDE.md` all name the product **WeKan AI Studios**, with the official WeKan logo. They name NitroStack only as the infrastructure, in technical and pricing contexts, and in the intro credit line naming its customers. The Impeccable context loader (`scripts/impeccable context`) returned these files unchanged. Two older documents still describe a NitroStack-era product: `DESIGN_RULES.md` (NitroStack blue `#2563EB`, Geist) and `docs/JOURNEY.md` (six stages, an inbox and a right-hand panel). They contradict the current direction and should be archived or marked historical (see §11.3).

> **Code state.** Another process edited `Experience.tsx`, `Artifacts.tsx`, `scenarios.ts`, the tests, `CLAUDE.md` and `DESIGN.md` between 22:11 and 22:15, while this audit was running. It added finish lines per journey and the “Goal: …” footer. All viewport captures (from 22:20) include those edits, and the findings describe that state.

---

## Contents

1. [Summary](#1-summary)
2. [Design health score and specificity verdict](#2-design-health-score-and-specificity-verdict)
3. [Frozen structure and functionality](#3-frozen-structure-and-functionality)
4. [Inventory: pages, components and interaction states](#4-inventory)
5. [Findings by dimension](#5-findings-by-dimension)
6. [Improvement opportunities mapped to locations](#6-opportunity-map)
7. [References and extracted principles](#7-references-and-extracted-principles)
8. [Signature visuals and interactions](#8-signature-visuals-and-interactions)
9. [Prioritisation](#9-prioritisation)
10. [Measurable acceptance criteria](#10-measurable-acceptance-criteria)
11. [Pre-mortem, coverage gaps, uncertainties and risks](#11-pre-mortem-coverage-gaps-uncertainties-and-risks)
12. [Personas, cognitive load and emotional journey](#12-personas-cognitive-load-and-emotional-journey)
13. [Appendix: evidence and measurements](#13-appendix-evidence-and-measurements)

---

## 1. Summary

The product's structure is strong: the journeys, gating and honesty rules, the scenario-gated impact moment, and the Test master-detail page. Its weaknesses are mostly in the **visual system** that carries that structure, and the problems are systemic rather than one-offs.

1. **The trust labels are the least legible text in the product.** The `--faint` ink (`#998b81`) measures **3.18:1** on paper and **3.3:1** on white. It carries 11.5–13 px text in about 100 rules, and that text includes nearly every honesty label: “Fictional sample data…”, “Estimated, before tax…”, “Usage figures are fictional…”, and the history timestamps. Every measured screen has 1–11 text runs below WCAG AA. A product whose promise is “honest and labelled” renders that labelling below the accessibility floor.
2. **Ember is a general accent, not the primary action.** About 101 rule bodies use `--cta` outside `.btn-primary`: progress dots, focus rings, selected options, icons, section numbers, play buttons, a second “Run” button, and seven “Start building” buttons on one page. The One Ember Rule in `DESIGN.md` is broken on most screens, so the primary action no longer stands out on its own.
3. **The type system has dissolved.** There are 99 distinct font sizes and 1,173 declarations. 14 px is the most used size (164 times) and has no token. Weight 650 appears 103 times and has no token either. 100 declarations are below 12 px. Each screen renders 6–12 distinct sizes. Headlines are 32, 34, 40, 42, 46 and 60 px where the scale defines only 32 and 60. `.btn-primary` is re-authored in five CSS layers.
4. **Generic AI design patterns remain**, though PRODUCT.md principle 4 bans them: drifting orbs behind the intro, sparkle and wand icons, a rainbow-gradient avatar, gradient text, 43 uppercase eyebrow labels, “01/02” section numbers in ember, generic KPI cards with decorative micro-bars, and a clip-art researcher.
5. **Several moments promise more than they show.** The “Your enquiry · Fills in as you go” panel stays empty while the form is filled. Evidence quotes are cut mid-word (“…This is not a”, “…Tre”). On example.com the read produces a finding that doesn't fit the site, then says “There's an interesting opportunity here.” anyway. The outcome scene's cross-fade has a frame where two scenes' text overlaps.
6. **The emotional peak is visually thin.** The outcome, comparison and reveal carry the most meaning, but they are the sparsest, lowest-contrast and most static screens. Their transitions fade instead of telling a story. The **enquiry becomes an outcome** idea, already drawn in `EnquiryToOutcome`, is the natural signature: it could become real product motion.

Nothing blocks task completion (no P0). There are **9 P1 findings** (three systemic, six local) and about 60 P2 and P3 findings. Most can be fixed by consolidating tokens and removing things rather than adding them, which fits the brief.

---

## 2. Design health score and specificity verdict

### 2.1 Nielsen heuristics (Assessment A)

| # | Heuristic | Score | Key issue and the next point |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Good: the stepper, the journey goal, honesty labels and the deploy states. Missing: the enquiry panel doesn't reflect the form; the hero fades in from about 30% opacity, so the CTA looks disabled at first paint; the status banner outlives its page. |
| 2 | Match between system and real world | 3 | The language is plain. Internal words leak through: “Resources” for the proposal step, “Sandbox”, and the “Technical view” control labels. A finding that doesn't fit the site, presented confidently, breaks real-world credibility. |
| 3 | User control and freedom | 3 | Restart, Back to product, Close and Escape all work. Sign-in is three chained dialogs, and the first has no visible close. |
| 4 | Consistency and standards | 2 | Ember on everything; 99 font sizes; secondary buttons in at least three styles; native ▶ disclosure markers next to Lucide chevrons; different active states in the sidebar and stage nav; “Experience the product ↗” uses an external-link arrow for an overlay. |
| 5 | Error prevention | 3 | The confirmation dialog, approval gating and explicit delete confirmation are good. Deploy opens on the blocked Production tab rather than the available environment. |
| 6 | Recognition rather than recall | 2 | The project rail is icon-only. Template colour dots and segmented progress bars have no legend. All four starter prompts use the same magnifier icon, including “Talk to an advisor”. |
| 7 | Flexibility and efficiency | 2 | Fill demo data and the guided walkthrough help. Two header bars take about 135 px, and two navigation systems sit side by side inside projects. Live has eight sub-steps. |
| 8 | Aesthetic and minimalist design | 2 | Repeated honesty lines (“· fictional” on every row, “Fictional example site · verified from the source” under every finding). Duplicated controls: Change and Cancel in both the chat and the panel; Ask in the header and in the panel. Two competing headings on Opportunities. |
| 9 | Recognition, diagnosis and recovery from errors | 3 | The unreadable-site copy is honest and helpful. On the intro error state the field border doesn't turn red, so the error is shown only by the line of text below. |
| 10 | Help and documentation | 3 | Help has a clear glossary of labels, and the guidance is contextual. The stage cards in Help repeat text that a journey map could show. |
| **Total** | | **26/40** | **Acceptable** (top of the band: a solid structure, with significant visual-system work needed) |

### 2.2 Design specificity verdict

**Assessment A (unanchored):** *partly authored.* The warm paper, ember, the WeKan stationery illustrations, the booked-consultation ticket and the honest copy feel specific to WeKan. The workspace and project pages are category-interchangeable SaaS: Linear-style rows, a KPI card grid, generic tables and a near-black hero card. Onboarding still carries the 2023–25 “AI product” tropes the product brief bans (orbs, sparkles, gradient avatar). The product's most distinctive idea, *an enquiry becoming a business outcome*, appears only as a small looping illustration on the intro. It is not the product's visual language.

**Assessment B (detector):** the static scan of `src` returned 1,206 findings: 4 primary and 1,202 advisory.

| Rule | Count | Verdict |
|---|---|---|
| design-system-color (427 distinct values) | 709 | True positive: drift from tokens; many near-duplicate warm greys |
| design-system-font-size (26 distinct sizes off the ramp) | 396 | True positive: 14 px ×150; 100 hits below 12 px |
| design-system-radius | 93 | True positive, mostly 10 px and 14 px. Hairline radii on ticks are borderline. |
| bounce-easing | 4 | 3 live (`.pe-finish` at `onboarding28.css:113` and `:117`, `.m-node.hit` at `wekan.css:1933`); `.scan-done` is dead CSS |
| side-tab | 3 | 1 live (`.pg-kpi.flag`, `wekan.css:2248`); 2 in dead CSS |
| design-system-font | 1 | True positive: `Manrope` is referenced at `Stationery.tsx:264` but is neither bundled nor declared |

URL scans covered 5 pages × 2 viewports:
- **low-contrast**: true positives, all on `--faint`, the website placeholder (2.8:1), the “Trusted by” source label (2.5:1), Fill demo data (3.7:1) and the white initial on the gradient avatar (2.9:1).
- **marquee** on the logo carousel: mitigated by its pause control, pause on hover and reduced-motion handling.
- **cream-palette**: intentional, since warm paper is the declared surface.
- **dark-glow** on the play disc: false positive.
- **straggler**: minor true positives (single-word last lines on template cards).

The detector **missed** the uppercase labels, gradient text and the ember overuse, because its CSS heuristics need rendered HTML. Assessment A and the CSS audit found those, so the two assessments complement each other. The detector's contrast findings match Assessment A's own measurements exactly (§13.2).

---

## 3. Frozen structure and functionality

None of the following may change in Phases 2–4. Refinement stays inside these boundaries. Sources: `CLAUDE.md`, `PRODUCT.md`, `src/product/App.tsx`, `model.ts:360-364`, `tests/browser.mjs`.

### 3.1 Areas and routes
- **Onboarding**: `#/`, then `#/start/<step>`. The steps are client, reading, understanding (the `extra` stage), opportunities, and save (the reveal, then simulated Google sign-in into the project). The old `questions`, `preview` and `economics` stages map forward.
- **Workspaces**: `#/saved` (onboarding's workspace), `#/workspace` (clean) and `#/demo` (populated). There are three isolated storage scopes, `agency-kit-v8:onboarding`, `:workspace` and `:demo`, switched from the Prototype menu. The demo scope stays in memory until its first edit.
- **Workspace destinations**: Home, Clients, Projects, Templates, Billing, plus Settings (`settings/<tab>`: profile, agency, branding, team, commercial, notifications, security) and Help.
- **Projects**: `projects/<id>/<stage>/<step>`. The stages are discover, sell, deliver and live, labelled Discovery, Proposal, Implementation and Operations.
  - discover: client, questions, understanding, solutions, scope
  - sell: economics, proposal, approval
  - deliver: setup, build, test, review, deploy, verify
  - live: overview, analytics, versions, monitoring, configuration, access, usage, history
  - `legacyPhase` maps the old eight-phase and Design/Deliver/Manage links forward.
- **Other routes**: `clients/new` (the same journey, from `state.intake`); `projects/new?first` (Path B); `projects/<id>/sell/revision` (revision); `#/share/...` (shared assets).

### 3.2 Journeys and rules
- **Two entry paths after sign-in.** Path A, a real client, resumes as a prefilled project with “Let's make this client-ready.” Path B, the sample client, saves nothing and opens `projects/new?first`.
- **Projects and proposals.** One solution per project, chosen from a single-select Solutions step. `saveDraft` makes one project per kept template. Production waits for the client's recorded approval of the current proposal, and that approval goes stale when scope or prices change. Development and Staging stay open.
- **The experience.** It runs in four acts (scene, try, outcome, compare) around the real sandbox.
  - The scene's single action is “Let's begin”.
  - “See the business impact” appears only when a journey's finish line is reached in validated state (`scenarioOf`). It disappears if the state stops supporting the outcome (`outcomeOf`). The first completion dims the product and rings the button without moving focus.
  - The outcome has one action, “See the comparison”. The comparison ends with exactly “Back to product” and “Close”.
  - The session survives impact and comparison until Restart.
- **Why this solution?** Six sections and no section navigation. The header keeps “Ask about this solution” and Close, and the page ends with “Back to opportunities”.
- **Onboarding constraints.**
  - Understanding shows at most three titled findings, the tabbed “Edit or add information” editor and the opportunity nudge.
  - The Researcher writes one mark per finding as that finding animates in, and never delays the findings.
  - The scanning line appears only for live reads.
  - The illustrations share `useLoop`: they rest between loops, pause off-screen, have a pause button, and stand still under reduced motion.
  - There is no questionnaire, economics, video or elapsed time in onboarding.
- **Revision.** Describe, clarify, review the before → after, then “Confirm changes” as a single write. The guided review runs Solution → Scope → Economics → Proposal.
- **Proposal.** The proposal is a versioned bundle of four assets (walkthrough video, interactive experience, solution brief, estimate) with the client's decision recorded by the agency. Nothing is sent from the app. There are no contracts, e-signature, negotiation or CRM.
- **Honesty.**
  - Estimated, fictional and production data stay separate and labelled.
  - Simulated sign-in, connections, traces, tests, deployments, usage and invoices are never presented as real.
  - Only published rates may be called published.
  - Fill demo data never submits.
  - Time shown to users must be measured.
  - Passing critical tests is required to deploy, and only verified live releases count in billing.
- **Brand.**
  - The official WeKan logo is drawn unchanged, with “AI Studios” set beside it. No other logo or wordmark may be generated.
  - NitroStack is named only in technical and pricing contexts and in the intro's credit line. The customer logos are NitroStack's customers.
  - The client's identity (Star Health only: colours and type, never its logo) appears only inside the simulated app.
  - No testimonials, deployment statistics or badges.
- **Fixed copy** that tests or `CLAUDE.md` pin: “Let's begin”, “See the business impact”, “See the comparison”, “Back to product”, “Close”, “Back to opportunities”, “Ask about this solution”, “Prepared preview · not run”, “Let's make this client-ready.”, “Edit or add information”, “Trusted by · NitroStack customers”.
- **Engineering gates**: `npm run typecheck`, `npm run build`, `npm test` and `npm run test:browser` must pass. Template videos must be re-recorded (`npm run record:walkthroughs`) whenever a playground changes visually.

---

## 4. Inventory

### 4.1 Pages and states captured
Every capture referenced below is in `review/audit/baseline-viewport/` (405 files) at 1440×900 unless marked otherwise. The browser suite's own full-page captures (28 files) are in `review/audit/baseline/`. The suite passed. Those full-page captures composite the fixed shell mid-page, so this audit uses them only for structure.

| Area | Page / state | Evidence |
|---|---|---|
| Onboarding | Intro: rest, CTA hover, focus, empty error, Prototype menu, filled, 0–5 s first paint | `ob-00-intro-film-*`, `ob-01…05` |
| | Reading: prepared demo (0–5 s); live read; sample read; unreadable site | `ob-06-reading-film-*`, `lr-live-*`, `lr-sample-*`, `lr-unreadable-*` |
| | Understanding: entry animation, editor tabs (found, client, add), credential warning | `ob-07-understanding-film-*`, `ob-08…11` |
| | Opportunities: entry, second template, preview hover, after the experience | `ob-12-opps-film-*`, `ob-13`, `ob-14`, `ob-27` |
| Experience | Open, scene, “Let's begin”, starter state, enquiry form empty and filled, after send, calendar, confirmation dialog, booked, technical view, guided walkthrough, outcome, comparison, back to product | `ob-15…26`, `ob-23/24-*-film-*` |
| Why this solution? | Sections, Ask panel, an answered question | `ob-28…30` |
| Reveal and sign-in | Reveal entry; sign-in; simulated Google; account chosen; Path A project | `ob-31-reveal-film-*`, `ob-32…35` |
| Workspace | Home, Clients, client detail, Projects, new project (Path B), Templates, template detail, Billing, client billing, Help, Settings (7 tabs), rail, rail tooltip | `ws-01…13` |
| Projects | Every step of all four stages for six demo projects (Lark, Fieldnote, Juniper, Northwind, Harbor, Fernwood), each scrolled through up to four viewports | `pj-<0..5>-<stage>-<step>-a..d`, `pj-<n>-resume` |
| Revision | Clarify, review, review solution (full page only) | `review/audit/baseline/desktop-30…32` |
| Responsive | 390×844 and 1280×720 for the onboarding path and eight workspace and project pages | `mobile-*`, `compact-*` |

### 4.2 Components (by module)

| Module | Components and states inventoried |
|---|---|
| `ui.tsx` | Field (label, hint, error), Toggle (on, off, locked), Segmented, Disclosure, Status (ok, warn, bad, idle, info), Money (positive, negative), Dialog (native, focus return), Flash (3.2 s), NumberInput, FillDemo, Dock (portalled; tucks over `[data-avoid-dock]`), TopbarSlot, TopbarFill |
| `Brand.tsx` | WeKan logo and “AI Studios” lockup |
| `Onboarding.tsx` | Website field, primary CTA, sample link, logo carousel and pause, stepper, findings, editor tabs, nudge, opportunity picker, three actions, `AppPreview` (inert), reveal |
| `Stationery.tsx` | `EnquiryToOutcome`, `Researcher`, `ProductEmblem`, `useLoop` (pause control) |
| `Experience.tsx` | Header (Guided walkthrough, Technical view, Restart, Close), the scene dialog, sandbox frame, footer (honesty line, Goal, impact CTA), outcome, comparison |
| `Widgets.tsx` | Enquiry form (who, people, amount, priorities, city, time), calendar, confirmation dialog, appointment ticket, cover cards, policy information with sources, live enquiry panel |
| `Inspector.tsx` | Technical view: trace and fail-next-call toggle |
| `Explore.tsx` | Why page: header, six sections, Ask panel, suggestion chips |
| `Workspace.tsx` | Sidebar and rail with tooltips, top bar, Prototype menu, sample note, status banner, rows for Home, Clients and Projects, template cards and posters, Billing, Help, Settings |
| `Project.tsx` | Project header, stage nav, `Headline`, the “Next: …” pill, Dock |
| `Discover.tsx`, `Sell.tsx`, `Deliver.tsx`, `Live.tsx`, `Solution.tsx`, `Diagram.tsx`, `Playground.tsx` | Question cards, finding rows, solution picker, workflow pipeline, scope toggles and selects, economics trio and inputs, proposal assets and versions, approval states, setup and access, test master-detail, deploy environments, verify, live KPIs, tables and history |
| `RevisionPage.tsx` | Describe, clarify chips, before → after review, confirm |

### 4.3 Interaction-state coverage

| State type | Covered | Not covered (see §11.4) |
|---|---|---|
| Hover | Intro CTA, opportunity preview, rail tooltip | Workspace rows, cards, secondary buttons, table rows |
| Focus | Intro field | A systematic keyboard traversal |
| Loading and progress | The reading film (live, sample, prepared), the experience's after-send film | Deploy in progress, test run in progress |
| Success | Booked, outcome, comparison, reveal, confirmed scope | Settings save feedback, the Flash toast |
| Error and empty | Intro empty error, unreadable site, the approval waiting state, Live with nothing deployed | Failed external call result in the technical view (toggle seen, failure not run) |
| Dialogs | Confirmation, sign-in chain, Why page | Delete-project confirmation, revision confirmation (full page only) |

---

## 5. Findings by dimension

Each finding carries an ID, a severity (P0–P3), and the dimensions it touches: **D1** UX and behaviour, **D2** information and communication, **D3** visual craft, **D4** motion and interaction, **D5** creative expression, **D6** generic patterns. Each is marked as **verified** (seen in a capture, measured, or read in code) or **hypothesis** (an expected user effect that still needs testing). Evidence paths are relative to `review/audit/baseline-viewport/` unless stated.

### 5.0 Systemic findings (whole product)

**SYS-01 · P1 · D3 D2 · The faint ink fails contrast and carries the honesty labels** (verified)
- *Problem:* `--faint` `#998b81` measures 3.18:1 on `#fffaf6` and 3.3:1 on white. That is below the 4.5:1 required for normal text, and it is used for 11.5–13 px text: honesty labels, crumbs, timestamps, the stepper's upcoming steps, and the Prototype button. The placeholder `#a8998f` measures 2.8:1, and “· NitroStack customers” 2.5–2.8:1.
- *Evidence:* §13.2 measurements (1–11 failures on every measured screen); the detector's low-contrast findings; `wekan.css:1632`, `wekan.css:2392`, `wekan.css:2873`, `onboarding28.css:371`.
- *Direction:* Keep faint only for non-text marks (or text 18 px and up). Raise small labels to `ink-muted` (`#6e625a`, about 5.6:1). **Reduce how many labels there are rather than only darkening them** (see SYS-06), so the darker labels don't add noise. Apply Stripe's level-distance rule to badge tints.
- *Benefit:* The honesty promise becomes readable for everyone, including founders presenting on projectors and users with low vision.
- *Verify:* Re-run `review/audit/scripts/measure.mjs`, which must report 0 failing text runs on all 16 routes. The detector's low-contrast count must be 0.

**SYS-02 · P1 · D3 D1 · Ember is used as a general accent** (verified)
- *Problem:* About 101 rule bodies use `--cta` outside `.btn-primary` (`wekan.css` 87, `revision.css` 10, `workspace28.css` 9). They cover focus rings (`wekan.css:1168`), progress dots (`:1382`), selected options (`:1447`, `:1919`, with a gradient), icons (`:1489`, `:1591`, `:2653`), section numbers, `.btn-run` (`:2172`), play discs (`:1220`), text emphasis (`:1914`, `:2636`), sliders and checkboxes (`:2235`, `:3661`) and revision step dots.
- *Visible results:*
  - Seven ember “Start building” buttons on Templates (`ws-06-templates-a`).
  - Ember finding icons and Fill demo data chips on Understanding (`ob-07-*`).
  - Three ember elements on the comparison (`ob-24-*-2800ms`).
  - Ember “01/02” numbers and an ember eyebrow on the Why page (`ob-28-why-a`).
  - A second ember Run button on Solutions (`pj-*-discover-solutions-*`).
- *Direction:*
  - Introduce a neutral “selected or progress” token: ink-strong with a warm hairline, or the coral-to-rose gradient for small progress marks, which `DESIGN.md` already allows. Use it for progress, selection, icons and section numbers.
  - Use a dark-ink focus ring with a white halo, so focus doesn't read as a CTA.
  - Repeated card actions (“Start building”) become secondary, and the page keeps one primary action.
- *Benefit:* The primary action is identifiable in under a second on every screen (hypothesis, Von Restorff). Brand colour regains meaning.
- *Verify:* A computed-style scan counts at most one visible element with an ember fill or ember text per viewport, ignoring focus rings. The `--cta` count outside `.btn-primary` goes from about 101 to at most 10, all of them documented.

**SYS-03 · P1 · D3 · The type ramp has dissolved** (verified)
- *Problem:* 99 distinct `font-size` values and 1,173 declarations. Only about 573 sit on the `DESIGN.md` scale. 14 px is used 164 times without a token, and there is a half-pixel ladder of 11.5, 13.5, 14.5, 15.5 and 16.5 px. Weights include 650 (103×), 550 (42×), 500, 700, 720, 730, 740, 750, 780 and 800. Each screen renders 6–12 distinct sizes (§13.2).
- *Headlines:* the intro is 60, understanding 40, opportunities 46 plus an h2 at 34, the reveal 42, workspace titles 34, and the project `Headline` 32.
- *CTAs:* 16.5 px at weight 550 against the 16/620 specification.
- *Direction:* Collapse to the documented ramp plus one explicit **14 px “UI” step**, because the product clearly needs it. Allow five weights at most (400, 600, 620, 680, 760). Onboarding scene headlines should use one shared size, chosen once (headline-L, for example 44 px), rather than four different ones.
- *Benefit:* A calmer hierarchy and quicker scanning, since fewer sizes mean clearer levels. The visual identity becomes something that can be maintained.
- *Verify:* Code-wide, at most 14 distinct font sizes and at most 6 weights. Per screen, at most 7 distinct sizes. No text below 12 px except mono identifiers at 12.5 px or more. The detector's `design-system-font-size` count drops by at least 90%.

**SYS-04 · P2 · D3 · Colour, radius and shadow drift** (verified)
- *Problem:* 427 distinct colour values were flagged (709 findings), 41 radius values (10 px ×24 and 14 px ×16 are off-scale), 186 distinct box shadows, and 86 gradients, 28 of them on large surfaces. Status greens appear as several literals (`#22a06b`, `#157a43`).
- *Direction:* Tokenise per `DESIGN.md`: one green, one amber and one red per role. Use radii of 8, 12, 16 and 20 only. Use three named shadows (paper, floating action, dialog).
- *Benefit:* Consistent surfaces, and a design system that can be changed in one place.
- *Verify:* The detector's `design-system-color` count drops by at least 80% and `design-system-radius` reaches 0, excluding ticks and meters.

**SYS-05 · P2 · D3 D6 · Uppercase eyebrow labels against the Sentence Case Rule** (verified)
- *Problem:* 43 `text-transform: uppercase` rules. Examples visible on screen: “WHAT THE WEBSITE SHOWS” and “WHAT WE INFER” on the Why page (`ob-28-why-a`), “CONVENTIONAL PROCESS” and “WITH THE PROPOSED SOLUTION” on the comparison (`ob-24-*`), “APPOINTMENT” in the enquiry panel (`ob-18`), “WHAT IT DOES” in revision (`baseline/desktop-31`), and the day names on the calendar (allowed, as dates).
- *Direction:* Use sentence-case labels at the label token (13/600, ink-muted). Uppercase is acceptable only inside the client's simulated app if its identity calls for it.
- *Verify:* 0 uppercase rules in the WeKan shell, confirmed by grep and a computed-style scan.

**SYS-06 · P2 · D2 D1 · Honesty labels are repeated until they become noise** (verified)
- *Problem:*
  - “· fictional” on every client row (`ws-02-clients-a`).
  - “Fictional example site · verified from the source” under every finding (`pj-2-discover-understanding-a`).
  - “Public pages, summarized for this demo” twice on the Why page (`ob-28-why-a`).
  - The workspace sample note, plus a status banner, plus row labels on the same screen (`ws-01-home-a`).
- *Direction:* Label once per scope. Put one provenance line per group or page, and per-item labels only where an item differs from its group. That follows Cosmos's “attribution as clear as the content” at the right level.
- *Benefit:* Labels get read rather than skimmed past. Clutter drops while honesty stays.
- *Verify:* At most one provenance line per group on each screen. Every exception is a differing item.

**SYS-07 · P2 · D6 D5 · Generic AI visual tropes** (verified)
- *Problem:*
  - Drifting orbs behind the intro (`ob-00-*`). PRODUCT.md principle 4 bans “glowing orbs”, while `DESIGN.md:333` prescribes them, which is a documentation conflict.
  - The WandSparkles icon on Fill demo data, the flask on the Prototype menu, a sparkles icon on the “Load populated demo workspace” menu item (`ob-04`), and sparkles on “Handled by the assistant” (`ob-24-*`).
  - A rainbow-gradient avatar (`product.css:380`, `#ff7a45 → #ff4f9a → #7a6bff`, 2.9:1 under its white initial).
  - Gradient text (`.opp-title em`, `wekan.css:194`).
  - KPI cards with a decorative two-bar micro chart (`pj-4-live-overview-a`).
  - A side-stripe on flagged KPI cards (`.pg-kpi.flag`).
  - A clip-art researcher (`ob-07-*`).
- *Direction:* Remove before replacing.
  - Replace sparkle icons with literal ones: a fill or clipboard icon, and a person or checkmark for “handled by”.
  - The avatar becomes a warm solid with ink initials.
  - Remove gradient text.
  - KPI cards show one number with its own measured comparison, or no chart.
  - Redraw the researcher in the same pen-on-paper line style as the stationery.
  - Remove the orbs (decided, §11.3).
- *Verify:* The detector reports 0 bounce, side-tab, gradient-text and low-contrast findings. A grep finds no `Sparkles` or `WandSparkles` imports in the WeKan shell.

**SYS-08 · P2 · D3 · Five CSS layers redefine core components** (verified)
- *Problem:* `.btn-primary` is authored in five files, `.btn-ghost` in four and `.st-preview` in four, and there are 41 `!important` declarations. A sample of 30 `wekan.css` classes found 33% unused. Because visual intent spreads across layers, each fix risks a regression elsewhere.
- *Direction:* Phase 2 should first consolidate each component into one definition at its final layer, then delete dead rules. This is a dependency for every other visual fix.
- *Verify:* Each core component (`.btn-primary`, `.btn-ghost`, `.btn-link`, `.dialog`, `.step-dock`, `.sidebar`) is defined in exactly one file. `!important` count is at most 10. The 405 baseline captures pixel-diff with only intended changes.

**SYS-09 · P2 · D4 · Motion breaks DESIGN.md's own rules** (verified)
- *Problem:*
  - Three live overshoot easings: the reveal emblem `.pe-finish` (`onboarding28.css:113/117`) and the opportunity node `.m-node.hit` (`wekan.css:1933`).
  - Layout-property keyframes: `scan` animates `top` (`wekan.css:675`), and so does `beam` (`:1421`).
  - About 100 keyframe blocks, with three names duplicated across files.
  - Opportunity buttons transition at 0.3 s and the intro CTA at 0.15 s.
  - Keyframe-based UI transitions can't be interrupted (Emil Kowalski).
- *Direction:* Use ease-out at 150–250 ms for UI. Allow only declared exceptions at sheet scale, 400 ms at most (opening the experience, the reveal). Animate transform and opacity only. Use transitions where interruption matters (scene changes, the stage nav). Reduced motion falls back to fades, not to nothing.
- *Verify:* A grep finds 0 overshoot cubic-beziers and 0 animations of `top`, `left`, `width` or `height`. A filmstrip at 0, 100 and 200 ms after every scene change shows no overlapping text.

**SYS-10 · P2 · D3 · The declared font is never loaded** (verified)
- *Problem:* `DESIGN.md` names Inter, but the bundle doesn't include it, so macOS renders SF Pro and Windows renders Segoe UI. `Manrope` is referenced at `Stationery.tsx:264` and never loaded. Tracking values such as −0.045em were tuned for one rendering engine.
- *Direction:* Decide in Phase 2 (the visual identity phase): bundle Inter variable (self-hosted) or formally declare the system stack. Remove Manrope.
- *Verify:* The computed `font-family` resolves to the declared face on macOS and Windows. Headline tracking is checked on both.

### 5.1 Onboarding: intro (client)

**ON-01 · P1 · D4 D3 · The first paint makes the CTA look disabled and shows a hard edge** (verified)
- *Problem:* At 0–500 ms the hero is at about 30% opacity, so “Find opportunities” reads as disabled. The orb layer shows a hard-edged rectangle before its blur settles.
- *Evidence:* `ob-00-intro-film-0000ms`, `-0500ms`.
- *Direction:* Paint the form and CTA at full opacity immediately. Let only the illustration and the background enter (opacity at most 250 ms). Render the background as a blurred gradient image or pre-blurred layer so no edge can show.
- *Benefit:* First impression and Doherty-threshold responsiveness: the first action is visibly available at once.
- *Verify:* In a filmstrip at 0, 100 and 250 ms, the CTA's opacity is 1 and no background element has a visible edge. Measured with Playwright and computed opacity.

**ON-02 · P2 · D1 D3 · The error is shown only by text** (verified)
- *Problem:* An empty submit shows “Add your client's website.” in red, but the field border stays neutral (`ob-03-intro-empty-error`, `ob-04`).
- *Direction:* Give the field a danger border, `aria-invalid`, and the message joined with `aria-describedby`.
- *Verify:* The field's computed border colour is the danger token when invalid, and axe raises no issues.

**ON-03 · P2 · D3 D1 · The illustration and its pause control are small** (verified)
- *Problem:* `EnquiryToOutcome` renders at about 180×60 px with low contrast. Its pause button is about 16 px, below the WCAG 2.5.8 minimum of 24 px. The carousel's pause button is also small.
- *Direction:* Give the illustration enough size to tell the story (it becomes the signature, §8). Give pause controls a hit area of at least 24×24 px while keeping the glyph small.
- *Verify:* Every interactive element measures at least 24×24 px in its bounding box.

**ON-04 · P2 · D3 D2 · The credit line is uneven and tiny** (verified)
- *Problem:* “Trusted by · NitroStack customers” is 11.5 px at 2.5:1. The logos are optically uneven: BAACK is heavy, KONFHUB tiny, and two marks carry no name (`ob-04`).
- *Direction:* Equalise logos optically by height and visual weight, monochrome at one ink level. Set the credit line at 13 px in ink-muted. The copy itself is fixed.
- *Verify:* Every logo's bounding-box area falls within ±15% of the median. The credit text has at least 4.5:1 contrast.

**ON-05 · P3 · D6 · Sparkle-style utility icons** (verified)
- *Problem:* Fill demo data uses a wand icon and the Prototype menu a flask, with sparkles on one menu item (`ob-04`).
- *Direction:* Use literal icons. Covered by SYS-07.

### 5.2 Onboarding: reading and understanding

**ON-06 · P1 · D2 D1 · Evidence quotes are cut mid-word** (verified)
- *Problem:* Quotes are cut at a character count: “…This is not a” (`lr-live-8000ms`), “…Book an appointment · Tre” (`pj-2-discover-understanding-a`), “holders · Owners…” (workspace understanding). Quotes also start mid-sentence.
- *Direction:* Cut at a sentence or clause boundary and end with an ellipsis. Prefer the shortest whole sentence that supports the finding. Breadcrumb-like navigation text (“New patients · Book an appointment”) should never be quoted as evidence.
- *Benefit:* Evidence looks deliberate, so the finding is believable (Brilliant: “a single wrong problem can shake a learner's confidence”).
- *Verify:* A unit test over `discovery.ts` output for both prepared scenarios and three live fixtures checks that no quote ends mid-word and none contains a `·` navigation run.

**ON-07 · P1 · D1 D2 · Confident framing on thin evidence** (verified)
- *Problem:* For example.com the read produces “Relies on internal knowledge or policies”, an inference that doesn't fit the domain. It is followed by “There's an interesting opportunity here.” and an ember CTA (`lr-live-8000ms`). The nudge copy is the same whatever the evidence strength.
- *Direction:* Make the framing follow evidence strength, which `discovery.ts` already ranks. Strong evidence gets the current line. Thin evidence gets an honest, still forward-moving line (for example, that the site shows little and the founder can add what they know). Copy only; the logic stays.
- *Benefit:* Trust. Mis-framing at the first touchpoint undermines every later claim (the peak–end rule's negative peak).
- *Verify:* Fixtures with thin evidence render the thin-evidence line, and the browser suite asserts on it.

**ON-08 · P2 · D4 D2 · The prepared demo skips the reading moment entirely** (verified)
- *Problem:* For Star Health the reading step resolves straight to findings (`ob-06-reading-film-*`). That honestly avoids the live-only scanning line, but nothing marks the transition from website to understanding, so the change of state is unexplained.
- *Direction:* Show a brief, honest “prepared summary” moment: the source card with its date stamp, and findings arriving from it. Do not scan, and never fake work (Buell & Norton's labour illusion, used honestly).
- *Verify:* There is no scanning line for prepared summaries (an existing rule; assert it). A source stamp is visible for at least 400 ms before the findings, and the findings are not delayed beyond their current entry.

**ON-09 · P2 · D3 D6 · Finding icons are ember tiles and generic** (verified)
- *Problem:* 42 px tinted tiles with ember icons (`rgb(207,63,20)`), one per finding: book, phone, a repeated storefront icon (`ob-07-*`, `pj-*-discover-understanding-*`). This is the icon-in-a-tile card pattern.
- *Direction:* Use ink icons without tiles, at 16–18 px, aligned to the title's cap height. Or drop them, since the titles already carry the meaning.
- *Verify:* No ember on Understanding except the CTA, per SYS-02.

**ON-10 · P2 · D5 D3 · The Researcher looks clip-art-like and floats in empty space** (verified)
- *Problem:* A flat cartoon figure next to the findings, while the lower half of the viewport is empty (`ob-07-*-6000ms`, `lr-live-8000ms`). It doesn't share the stationery's line language.
- *Direction:* Redraw it in the stationery style (ink line, paper, a single coral mark). Keep its behaviour (one mark per finding, then a nod) and anchor it to the findings column.
- *Verify:* Review against `EnquiryToOutcome` and `ProductEmblem` for line weight, palette and corner radius.

**ON-11 · P3 · D3 · The source label is low contrast** (verified)
- *Problem:* “Summary of starhealth.in's public homepage, prepared for this demo on 6 Dec 2026” is faint and small.
- *Direction:* Covered by SYS-01. Promote it to a source stamp (see ON-08).

**ON-12 · P2 · D1 D3 · Unreadable site: the stepper disappears and the domain breaks** (verified)
- *Problem:* The stepper disappears from the shell, and the domain is hyphen-broken inside the headline (`lr-unreadable-*`). The copy (“Nothing points clearly…”) is honest and good.
- *Direction:* Keep the stepper. Set the domain with `hyphens: none`, `overflow-wrap: anywhere` and the mono token.
- *Verify:* No hyphen in the rendered domain. The stepper is visible in every onboarding state.

### 5.3 Onboarding: opportunities

**ON-13 · P2 · D3 D1 · Two headings compete** (verified)
- *Problem:* The h1 “Here's what you could offer Star Health.” (46 px) and the h2 template name (34 px) are both large (`ob-12-opps-film-1200ms`, `ob-14`). This breaks the One Headline Rule.
- *Direction:* Keep one headline and set the template name at the title token (17–22 px, 680), with the picker pill already naming it.
- *Verify:* One element per screen at 32 px or larger.

**ON-14 · P2 · D2 D1 · “Experience the product ↗” uses an external-link arrow** (verified)
- *Problem:* ↗ means “opens elsewhere”, but the action opens a full-screen overlay in the same tab (`ob-14`).
- *Direction:* Use a play or enter icon, or none.
- *Verify:* Icon semantics: no ↗ icon on any in-app navigation.

**ON-15 · P2 · D1 D4 · The inert preview looks interactive, and its pill covers the send button** (verified)
- *Problem:* The `AppPreview` renders live-looking prompts with arrows. On hover, the “Explore the product” pill sits on top of the composer's send button (`ob-14-opps-preview-hover`). The preview's own hover gives no feedback.
- *Direction:* Show the preview as a still (quieter chrome, no arrows), with the pill centred over the whole preview and a clear hover lift. A click anywhere opens the experience (frozen behaviour).
- *Verify:* The pill's bounding box doesn't intersect any control in the preview, and hover changes elevation within 150 ms.

**ON-16 · P2 · D3 D2 · Every starter prompt uses the same magnifier** (verified)
- *Problem:* “Find cover for my family”, “Compare cover types”, “How waiting periods work” and “Talk to an advisor” all show a magnifier (`ob-14`, `ob-16-*`, `mobile-05`).
- *Direction:* Use an icon per intent (people, columns, clock, person with a phone), or no icons.
- *Verify:* Each starter prompt's icon matches its intent; reviewed in a capture.

**ON-17 · P3 · D1 · The emphasis shift is subtle** (verified)
- *Problem:* Emphasis moves from Experience to Why to Continue (`ob-27`), which is a good progress nudge. The change is visible only as a button fill, with no motion or note.
- *Direction:* A 200 ms fill transition, plus a one-line note under Continue once the experience is done.
- *Verify:* A filmstrip shows the emphasis change animating, and reduced motion swaps it instantly.

### 5.4 The experience (scene, try, outcome, compare)

**XP-01 · P2 · D2 D1 · The enquiry panel promises live updates and doesn't deliver them** (verified)
- *Problem:* The heading “Your enquiry · Fills in as you go” sits above an empty placeholder while the whole form is filled in (`ob-18-xp-enquiry-filled`). It populates only after “Send enquiry”.
- *Direction (approved):* Reflect draft values as they are chosen, marked as a draft until sent. This feeds the signature in §8 S2. Completion still reads only from the validated, sent state.
- *Benefit:* System status matches what the user expects (Nielsen #1).
- *Verify:* After each field changes, the panel shows that value within 200 ms, or the subtitle no longer says “as you go”.

**XP-02 · P2 · D3 · Selected states are inconsistent in the form** (verified)
- *Problem:* “My parents” and “₹25 lakh” get a filled tint with a border. “This week” only turns bold. The “What matters most” chips show little difference when selected (`ob-18`).
- *Direction:* Use one selected treatment for every choice control in the client app, in client blue inside the frame.
- *Verify:* Every `[aria-pressed=true]` or `[aria-checked=true]` control in the form shares the same computed background and border.

**XP-03 · P2 · D1 D2 · The booking decision appears twice** (verified)
- *Problem:* An inline “Book this consultation?” card and a modal confirmation dialog present the same decision (`ob-20-xp-confirm-dialog`).
- *Direction:* Keep the focused dialog, which the frozen rules name, and collapse the inline card into the record of what was confirmed. Follow the OpenAI Apps SDK rules: one primary action and at most one secondary; follow-up text doesn't repeat the card.
- *Verify:* Each decision is shown in one place before the user acts.

**XP-04 · P3 · D1 · Change and Cancel are duplicated** (verified)
- *Problem:* “Change my appointment” and “Cancel my appointment” appear in the chat, and “Change” and “Cancel” in the side panel (`ob-23-xp-outcome-film-0000ms` shows both).
- *Direction:* Keep the controls on the artifact in the panel, and turn the chat buttons into suggestions that appear only on demand. Behaviour stays the same.

**XP-05 · P2 · D3 · The header controls are tiny and their labels faint** (verified)
- *Problem:* “Interactive demonstration”, “Guided walkthrough”, “Technical view”, Restart and Close sit in a thin top bar with 12–13 px labels (`ob-17`, `ob-26`).
- *Direction:* 13–14 px at ink-muted or stronger, with targets of at least 32 px.

**XP-06 · P2 · D4 D2 · The guided walkthrough doesn't say what it's doing** (verified for the captured frame; hypothesis for the experience)
- *Problem:* During the walkthrough only “Walkthrough · 2 / 6” in the footer shows progress (`ob-26-xp-guided`). No caption is anchored to the element being operated.
- *Direction:* Show a short caption per step (Navattic: 25–30 words at most, 10–20 to open, six steps at most), anchored near the acting element, in a neutral dark bubble.
- *Verify:* Every `guideFor` and `sandboxTour` step has a caption of 30 words or fewer that is visible while the step runs.

**XP-07 · P1 · D4 · The outcome cross-fade overlaps two scenes' text** (verified)
- *Problem:* At 0 ms the outcome's headline, artifact and value line draw over the still-visible product (`ob-23-xp-outcome-film-0000ms`).
- *Direction:* Exit, then enter: the product dims and scales slightly (about 150 ms) before the outcome enters. Better still, the artifact travels from the panel to the centre as a shared element (§8 S2).
- *Verify:* In a filmstrip at 0, 50, 100, 150 and 200 ms, no frame shows text from both scenes.

**XP-08 · P2 · D3 · The outcome artifact breaks the Two Rooms Rule and weakens the celebration** (verified)
- *Problem:* The artifact in the WeKan-shell outcome scene keeps client blue (the “TUE” badge) and two green chips (“Confirmed”, “Ready for an advisor”), and it lists “Priorities: Not specified” (`ob-23-xp-outcome-film-0200ms`).
- *Direction:* In the WeKan room, render the artifact in neutral ink with one small client mark. Use one status chip. Omit empty fields from the celebratory view, since the full record stays in the product.
- *Verify:* No client-blue pixels outside `.app-frame` in a computed-style scan. No “Not specified” value on outcome scenes.

**XP-09 · P2 · D5 D3 · The comparison is sparse at the emotional end** (verified)
- *Problem:* Uppercase labels, a pale diagram, the sparkle “Handled by the assistant” pill, an ember end tile and an ember “Close”: three ember elements on one screen (`ob-24-xp-compare-film-2800ms`). The page is the end of the peak–end pair but reads as an afterthought.
- *Direction:* One drawn comparison. The conventional process appears as a broken, multi-hand-off line, and the proposed one as a single line through enquiry → assistant → result, with the human responsibility as a marked checkpoint (Attio: “approve and run”). The labels stay fixed: “Back to product” and “Close”. Which of the two is primary isn't fixed. Keep ember off the diagram, so the single primary is the only saturated element. Choosing which button is primary needs product approval.
- *Verify:* At most one ember element. The line draws once in 600 ms or less, and stands still under reduced motion.

**XP-10 · P3 · D3 · Technical view: one label is low contrast** (verified)
- *Problem:* The technical view is otherwise strong. “Make the next external call fail” is faint (`ob-22-xp-technical`).
- *Direction:* Covered by SYS-01.

### 5.5 Why this solution?

**WY-01 · P2 · D1 D3 · The Ask entry point is duplicated and heavy** (verified)
- *Problem:* The header's “Ask about this solution” is a dark filled button, and it stays while its own panel is open (`ob-29-why-ask`).
- *Direction:* A quiet secondary button in the header that shows a pressed state while the panel is open (`aria-expanded`). The label is fixed.
- *Verify:* One visible Ask control while the panel is open, with `aria-expanded="true"`.

**WY-02 · P2 · D3 · Ember eyebrows, numbers and uppercase labels** (verified)
- *Problem:* The “The business opportunity” eyebrow is ember. The section numbers “01” and “02” are ember. “WHAT THE WEBSITE SHOWS” and “WHAT WE INFER” are uppercase (`ob-28-why-a`).
- *Direction:* Covered by SYS-02 and SYS-05.

**WY-03 · P3 · D3 · Misaligned section edge** (verified)
- *Problem:* Section 03's left edge sits about 6 px left of section 02.
- *Verify:* All section left edges are equal (±1 px) in a bounding-box check.

**WY-04 · P2 · D2 · “What changes” repeats the comparison in another visual language** (verified)
- *Problem:* The Why page's “What changes” section explains the same before and after as the experience's comparison, in different visuals.
- *Direction:* Reuse one comparison component and visual language in both places (§8 S3).

**WY-05 · P2 · D1 D3 · Ask input problems** (verified)
- *Problem:* The placeholder is cut (“Ask a question or sug”). A Fill button sits inside the input. Suggestion chips stay after being asked, against `DESIGN.md` (`ob-29`, `ob-30`).
- *Direction:* Use a shorter placeholder, move Fill to the top-bar utility as everywhere else, and remove each asked chip.
- *Verify:* The placeholder fits at 390 px and 1440 px, and an asked chip is gone after it is asked.

### 5.6 Reveal and sign-in

**RV-01 · P2 · D5 D4 · The reveal emblem is modest, and it overshoots** (verified)
- *Problem:* The `ProductEmblem` is small and static after entry, the page is mostly empty, and `.pe-finish` uses an overshoot easing (`ob-31-reveal-film-*`). The copy is good (“Your first AI solution preview is ready.”, “Now, make it client-ready.”).
- *Direction:* A larger emblem. The client's initial is “stamped” once in about 250 ms with ease-out and no overshoot, and “Prepared preview · not run” reads as a paper stamp. Leave the space; it suits a ceremonial moment.
- *Verify:* There is no bounce, the emblem is at least 160 px, and the stamp honours reduced motion.

**RV-02 · P2 · D1 · Sign-in is three chained dialogs** (verified)
- *Problem:* Sign in, then choose an account, then “One last thing”. The first dialog has no visible close, a weak 17 px title, and Fill demo data inside an already prefilled form (`ob-32`, `ob-33`, `ob-34`).
- *Direction:* Keep the simulated steps, which are frozen, but present them as one dialog that changes content in place (a shared container with a 200 ms cross-slide) and has a visible close. Remove Fill from the prefilled form.
- *Verify:* One `dialog[open]` element for the whole chain, a close button on every step, and the number of steps unchanged.

### 5.7 Workspace shell and destinations

**WS-01 · P2 · D1 D3 · Two header bars and two navigation systems** (verified)
- *Problem:* The global top bar plus the project header take about 135 px. Inside projects, the global rail (icon-only), the stage nav, a “Next: …” pill and the Dock all compete (`pj-*-*-a`, `ws-12-rail`).
- *Direction:* Merge the breadcrumb and project title into one header row. The “Next: …” pill and the Dock primary say the same thing, so keep the Dock as the single place for the next action and the pill as a quiet status (or remove it). Within the frozen navigation, give the rail labels on first use (an expanded default for new users) and keep the rail for returning users.
- *Verify:* Chrome above the `Headline` is at most 96 px at 1440×900, and there is one next-action element per screen.

**WS-02 · P2 · D3 · Active states and secondary buttons are inconsistent** (verified)
- *Problem:* The stage-nav active item is white with a border, while the sidebar active item is sunk. Secondary buttons appear in at least three styles: outline-white, ghost, and link-with-arrow. Native ▶ disclosure markers sit beside Lucide chevrons (`ws-03-client-detail-*`).
- *Direction:* One active-item treatment, one secondary button, and Lucide chevrons only.
- *Verify:* A computed-style comparison of all active nav items and all secondary buttons.

**WS-03 · P2 · D3 D2 · Unlabelled encodings** (verified)
- *Problem:* Template colour dots and segmented progress bars on Home and Projects have no legend or text alternative (`ws-01-home-*`, `ws-04-projects-*`).
- *Direction:* Show the stage name as text beside the bar (for example, “Proposal · 2 of 4”), and either keep colour dots with the template name or drop them.
- *Verify:* Every encoding has a visible text equivalent, and progress bars carry an `aria-label`.

**WS-04 · P2 · D3 D1 · Templates: seven primary buttons and blurry posters** (verified)
- *Problem:* Seven ember “Start building” buttons. Blurry posters with an overlapping “Recorded simulation · sample data” label. Ember play triangles (`ws-06-templates-a`, `-b`, `-c`).
- *Direction:* Make “Start building” secondary, with the page's single primary action in the top bar. Use sharp poster frames (recorded at 2× from the walkthroughs), the label placed as a caption under the poster, and ink play discs.
- *Verify:* At most one ember element per viewport. Posters are sharp at 2× DPR, measured as a Laplacian variance threshold on crops.

**WS-05 · P3 · D2 · Template detail chat starts empty** (verified)
- *Problem:* The detail page's chat shows no starter prompts, and the avatar is a generic ember “A” (`ws-07-template-detail-*`).
- *Direction:* Reuse the experience's clean start (greeting and starter prompts) and use a neutral avatar.

**WS-06 · P2 · D3 D6 · The billing hero is a near-black card** (verified)
- *Problem:* A large near-black hero card (`ws-08-billing-a`). Night Canvas is reserved for the inspector. Otherwise Billing is clear.
- *Direction:* A paper card with the headline number at display-adjacent size.

**WS-07 · P3 · D2 · Help repeats text that a picture could show** (verified)
- *Problem:* The numbered stage cards repeat copy. The labels glossary is good (`ws-10-help-*`).
- *Direction:* One visual journey map of the four stages and their outcomes, reusing the project spine (§8 S4).

**WS-08 · P2 · D1 D3 · Settings: double navigation and small Save buttons** (verified)
- *Problem:* Tabs plus the side nav, and small Save buttons against the full-width form rule (`ws-11-settings-*`).
- *Direction:* One tab list, and a full-width Save per form or a Dock save.

**WS-09 · P3 · D1 · The status banner persists** (verified)
- *Problem:* “Demo workspace loaded with fresh fictional sample data.” stays across page changes, with a 7 s auto-dismiss (`ws-01`, `mobile-ws-*`).
- *Direction:* Dismiss on navigation, and pause the timer while the tab is hidden (as Sonner does).

**WS-10 · P2 · D3 · Client detail: misindent and a confusing radio chip** (verified)
- *Problem:* “No other clear opportunity” is misindented and followed by a radio-like chip; the “+” suggestion text is cut (`ws-03-client-detail-*`).
- *Direction:* Align it to the list grid, render it as plain text, and wrap the suggestion text.

### 5.8 Project: Discovery

**PD-01 · P2 · D3 · Workflow pipeline chips wrap into broken connector rows** (verified)
- *Problem:* Pipeline chips with arrow connectors wrap onto new lines, which breaks the flow reading. This happens on Solutions and on Review (`pj-*-discover-solutions-*`, `pj-*-deliver-review-*`).
- *Direction:* A diagram that reflows by design: a vertical list on narrow widths, or an integration-hub layout (assistant at the centre, systems around it) for “what it connects to” (§8 S6).
- *Verify:* No connector starts or ends on a different row from its pair, at 1280 px and 1440 px.

**PD-02 · P2 · D3 · Solutions: a second ember Run button and a long Dock label** (verified)
- *Direction:* Run becomes secondary. Shorten the Dock label to verb + object (“Confirm the solution”).

**PD-03 · P3 · D3 · Scope: punctuation, wrapping and native selects** (verified)
- *Problem:* Headline punctuation is inconsistent (with and without a full stop), the “(estimate to confirm)” tag wraps, and native selects are unstyled (`pj-3-discover-scope-*`).
- *Direction:* One punctuation rule for headlines (the One Headline Rule uses sentence case with a full stop, as onboarding does). A non-wrapping tag. Styled selects matching `Field`.

**PD-04 · P3 · D2 · Understanding repeats source labels and icons** (verified)
- *Direction:* Covered by SYS-06 and ON-09.

### 5.9 Project: Proposal (sell)

**PS-01 · P2 · D3 · Economics inputs lack thousands separators** (verified)
- *Problem:* Inputs show “4400” and “4000” while the surrounding cards show “$2,160” and “$5,179” (`pj-1-sell-economics-a`, `mobile-ws-economics-b`). The spend / charge / keep trio and the published and illustrative badges are good.
- *Direction:* `NumberInput` formats on blur with the locale separator, and editing stays raw.

**PS-02 · P2 · D3 D2 · Proposal: misaligned baseline, colour meaning drift, row rhythm** (verified)
- *Problem:* “Valid for 30 days” sits off the baseline. The monthly price is green while setup is black, and green otherwise means profit. “Copy Markdown” breaks the row rhythm (`pj-2-sell-proposal-*`).
- *Direction:* Prices in ink, and green only for profit. Copy Markdown joins Read PDF and Download PDF in one action group.

**PS-03 · P2 · D5 D2 · The four assets are a list, not a bundle** (verified)
- *Problem:* Video, interactive experience, brief and estimate are listed as rows. The concept of a “versioned bundle” (and its staleness) isn't visible (`pj-2-sell-proposal-*`).
- *Direction:* §8 S5: a stacked “pack” with a version stamp, a stale state, and a decision stamp. Follow Lovable and Pitch: one unmistakable current version, with older versions demoted and labelled.

**PS-04 · P2 · D1 D2 · Approval: a barren waiting state, and “Continue” names no outcome** (verified)
- *Problem:* `pj-2-sell-approval-*` is mostly empty while waiting, and the Dock label is “Continue”.
- *Direction:* Show what is waiting, what was shared and when (from the agency's record only), and the one action the founder can take. The Dock label names its result.

### 5.10 Project: Implementation (deliver)

**PV-01 · P1 · D1 · Deploy opens on the blocked environment** (verified)
- *Problem:* The deploy page selects the Production tab, which is blocked until approval, instead of the environment that is available (`pj-0-deliver-deploy-a`, `mobile-ws-deploy-*`).
- *Direction:* Default to the furthest environment that is actually available. Show Production's lock with its reason and a link to Approval (Vercel: concrete consequences per environment).
- *Verify:* When Production is gated, the selected tab on load is Development or Staging, and Production shows its reason.

**PV-02 · P3 · D4 · The deploy-in-progress state wasn't captured** (coverage gap)
- *Direction:* In Phase 2, capture and review the deploy and test-run animations against the motion budget.

**PV-03 · Strength · D1 D3** (verified)
- Test's master-detail layout (`pj-0-deliver-test-*`) and Setup (`pj-0-deliver-setup-*`) are the most mature pages in the product. Use them as the pattern for Live.

### 5.11 Project: Operations (live)

**PL-01 · P1 · D3 D2 · Tables are unstyled and their headers collide** (verified)
- *Problem:* On Analytics and Versions, headers and values run together, for example “requests vs estimate Errors” and “live · verified 5”. There are no row rules and the column alignment is wrong (`pj-4-live-analytics-a`, `pj-5-live-versions-a`).
- *Direction:* One table component: right-aligned numbers, column gutters of at least 24 px, header labels at 13/600 ink-muted, and hairline rows. Status becomes a `Status` pill rather than text.
- *Verify:* No header cell's bounding box touches its neighbour's (gap of at least 16 px), and numeric columns are right-aligned.

**PL-02 · P2 · D3 · History: tag overflow and machine dates** (verified)
- *Problem:* The “Implementation” tag overflows into the event text. Dates are in machine format with seconds (“10/12/2026, 3:30:00 PM”), in faint ink (`pj-5-live-history-a`).
- *Direction:* Fixed-width tag column. Human dates (“12 Oct, 15:30”) grouped by day.

**PL-03 · P2 · D6 D2 · Generic KPI cards** (verified)
- *Problem:* KPI cards carry a meaningless two-bar micro chart, “requests to date” is lowercase among capitalised siblings, and the value statement is buried in fine print (`pj-4-live-overview-a`, `pj-5-live-overview-a`).
- *Direction:* Lead with the one or two numbers that matter (Fey's drill-in principle), each against its own measured comparison or estimate. Bring the value statement up to the lead line. Use sentence case throughout.

**PL-04 · P3 · D1 · Live has eight sub-steps** (verified)
- *Note:* The structure is frozen. Visually group them (Overview and Analytics / Versions and Monitoring / Configuration, Access and Usage / History) with spacing, not new navigation.

### 5.12 Revision

**RX-01 · P2 · D3 D2 · Before and after aren't shown as before and after** (verified, from full-page captures)
- *Problem:* An uppercase “WHAT IT DOES” chip, an italic “/mo”, and changes listed rather than set side by side (`review/audit/baseline/desktop-31`, `-32`).
- *Direction:* Two aligned columns per area, with changed values highlighted and grouped by area (Railway: “group change diffs”).

### 5.13 Responsive (390 px and 1280×720)

**MB-01 · P2 · D3 · Mobile enquiry form: the “Still needed” text is squeezed into a one-word column** (verified)
- *Problem:* At 390 px, “Still needed: who needs cover, cover amount, city…” wraps one word per line beside the disabled Send button (`mobile-06-xp-form`).
- *Direction:* Stack it under the button at full width.
- *Verify:* No text column narrower than 120 px at 390 px.

**MB-02 · P2 · D3 · Mobile tables and nav strips clip without any cue** (verified)
- *Problem:* The Billing table's “Projected setup” column is cut at the edge (“$4,8”), the workspace nav strip clips its last item, and the opportunity picker clips “Policy Kno…” without a fade (`mobile-ws-billing-b`, `mobile-ws-home-a`, `mobile-03-opps-a`). Horizontal page overflow is 0 everywhere measured, which is good.
- *Direction:* Collapse tables into stacked rows under 600 px, or add an edge fade and a scroll hint. Picker and nav strips get edge fades.

**MB-03 · P3 · D3 · The composer placeholder is cut at 390 px** (verified)
- *Problem:* “Ask about cover, or tell me what's chang” (`mobile-05-xp-product`).
- *Direction:* A shorter mobile placeholder.

**MB-04 · Strength** (verified)
- Compact 1280×720 keeps every primary action above the fold on the onboarding path (`compact-*`).

---

## 6. Opportunity map

| Location | File(s) | Findings | Wave (§9) |
|---|---|---|---|
| Tokens and global CSS | `wekan.css` (v16, v17, v26, v27), `product.css`, `refinement.css`, `onboarding28.css`, `workspace28.css`, `revision.css` | SYS-01, -02, -03, -04, -05, -08, -09, -10 | 0 |
| Intro | `Onboarding.tsx`, `Stationery.tsx` (`EnquiryToOutcome`), `onboarding28.css` | ON-01…05, SYS-07 | 1 (ON-01), 2 |
| Reading and understanding | `Onboarding.tsx`, `discovery.ts`, `Stationery.tsx` (`Researcher`) | ON-06…12 | 1 (ON-06, ON-07), 2 |
| Opportunities | `Onboarding.tsx`, `Opportunity.tsx`, `AppPreview` | ON-13…17 | 2 |
| Experience | `Experience.tsx`, `Widgets.tsx`, `Artifacts.tsx`, `story.ts`, `Inspector.tsx` | XP-01…10 | 1 (XP-07), 2, 3 (S2, S3) |
| Why page | `Explore.tsx` | WY-01…05 | 2 |
| Reveal and sign-in | `Onboarding.tsx`, `Stationery.tsx` (`ProductEmblem`) | RV-01, RV-02 | 2, 3 (S7) |
| Workspace shell | `Workspace.tsx`, `App.tsx` (status banner, Prototype menu) | WS-01, -02, -03, -09 | 2 |
| Templates and Billing, Help, Settings | `Workspace.tsx`, `Video.tsx` | WS-04…08, WS-10 | 2 |
| Discovery | `Discover.tsx`, `Diagram.tsx` | PD-01…04 | 2, 3 (S6) |
| Proposal | `Sell.tsx`, `ui.tsx` (`NumberInput`), `proposal.ts` (read only) | PS-01…04 | 2, 3 (S5) |
| Implementation | `Deliver.tsx`, `Solution.tsx` | PV-01, PV-02 | 1 (PV-01), 2 |
| Operations | `Live.tsx` | PL-01…04 | 1 (PL-01), 2 |
| Revision | `RevisionPage.tsx`, `revision.css` | RX-01 | 2 |
| Responsive | the CSS layers above | MB-01…03 | 2 |
| Documentation | `DESIGN.md`, `DESIGN_RULES.md`, `docs/JOURNEY.md` | §11.3 | 0 |

---

## 7. References and extracted principles

Accessing a reference means a page was fetched and its text read. Visual and motion qualities of WebGL or animation-heavy sites could not be verified from text. Those principles come from the studio's own case study or an award jury's written rationale, and are marked. Full citations are in the research notes summarised here.

### 7.1 UX and functional precision

| Reference | Access | Principle extracted | Application in WeKan |
|---|---|---|---|
| **Linear** (Method; 2024 and 2026 UI refreshes) | Accessible | “Don't compete for attention you haven't earned.” The sidebar was dimmed so the work leads. Coloured icon backgrounds were removed. “Structure should be felt, not seen.” Header actions sit in predictable places. | SYS-02, ON-09, WS-01: dim the chrome, drop icon tiles, keep one next-action position. |
| **Stripe** (accessible colour; Stripe Apps) | Accessible | Perceptual colour levels: contrast is guaranteed when colours are five levels apart. FocusView only for start-to-finish tasks. Brand colour limited to the app indicator. | SYS-01 badge tints. The experience and revision are FocusViews. The Two Rooms Rule (XP-08). |
| **Things 3** | Accessible | Detail is “tucked away until you need it”. Progress pies. Unfolding animation “keeps your place”. | The editor and acceptance criteria stay folded. The stage spine (§8 S4). Motion that keeps place (SYS-09). |
| **Lovable** (Plan mode) | Accessible | Concrete example prompts instead of a blank box. Plans are versioned, an older version can't be approved, and there is a “Back to latest” banner. | Starter prompts (ON-16). The proposal bundle's current and stale states (PS-03). |
| **Emergent** | Partial (marketing) | Outcome-phrased steps (“Describe → Shape → Go live”). Counter-example: unsourced counts and a testimonial carousel. | Outcome phrasing for headlines. WeKan's ban on testimonials and statistics is correct. |

### 7.2 Visual creativity

| Reference | Access | Principle | Application |
|---|---|---|---|
| **Analogue** (Awwwards SOTD; Vitra case) | Accessible | Extend the existing brand rather than adding new type, and hold a fixed palette (seven named colours). The jury's weakest score was accessibility (6.60). | Borrow the restraint, not the accessibility standard. Phase 2 identity: a fixed, named palette. |
| **Temper Studio** (Framer Award, visual design) | Accessible | “Light, calm, visually effortless; each product has room to stand on its own.” Copy that is concrete, situational and a little wry. | One solution per screen with room around it. The bar for scene copy in `story.ts`. |
| **Lusion** | Text only | Label the craft (“concept • web • 3d”). “Make people remember what they saw.” | Label what each visual is (“Prepared preview · not run”). Don't import 3D spectacle. |
| **Awwwards** evaluation | Accessible | Design 40, usability 30, creativity 20, content 10. Scoring per named element. Outliers are dropped. | Phase 4 review rubric, reweighted for a product (usability 40, honesty and content 20, design 25, creativity 15), scored per element. |
| **Framer Gallery and Awards** | Accessible | Miro: “a big site that never feels heavy.” “Each section unfolds in a way that keeps you curious.” | The test for four stages and 22 steps: never heavy. |

### 7.3 Motion

| Reference | Access | Principle | Application |
|---|---|---|---|
| **Animations.dev / Emil Kowalski** | Accessible | Frequency decides whether to animate at all. Ease-out under 300 ms for UI; sheets may go to about 500 ms. Transitions, not keyframes, where interruption matters. Transform and opacity only. Reduced motion means a fade, not nothing. | SYS-09, XP-07, RV-01. The budget in §10. |
| **Bohdan Skripka** (Framer Award, interactions) | Partial (site text and jury rationale; motion values unverified) | “Every hover, tap and transition has real intention behind it.” A tutorial for novice investors (reported +24% completion; self-reported). | Audit every hover: no intention, no animation. Novice founders ≈ his novice investors. |
| **Vitra Panton** (Analogue case; Framer jury) | Partial (the campaign site is gone) | “Choose one card and you enter its world.” “Transitions that feel less like loading and more like melting.” “Motion is best when it pushes a story forward.” | Opportunity → experience as entering a world from the card (§8 S2). Transform, don't swap. |

### 7.4 Visual communication

| Reference | Access | Principle | Application |
|---|---|---|---|
| **Brilliant** (and Alex Rainert's essay) | Accessible | “Understanding clicks through doing, not reading.” One reserved colour for primary CTAs. “A single wrong problem can shake a learner's confidence.” | Experience-first is right. One ember (SYS-02). Evidence accuracy (ON-06, ON-07). |
| **Pitch** (agency rooms) | Accessible (agency pages via search excerpts) | Branded rooms per client. Modular proposals. Know what was shared and what is out of date. | The proposal bundle and its stale state (PS-03). No viewer analytics, since nothing is sent. |
| **Fey** | Live product inaccessible; principles from secondary sources | Summaries first, then drill into only the details you want. Start a search from one attribute. Sourced AI summaries. | Live overview (PL-03). Economics starting from one input. Sources on summaries. |
| **Attio** | Accessible | AI work shown as artifacts with measured traces (“2 tools used · 1452 rows in 6.2s”). Agents draft, humans approve and run. | The technical view's one-line summary. Human responsibility in the comparison (XP-09). |

### 7.5 Visual discovery and pattern research

| Reference | Access | Principle | Application |
|---|---|---|---|
| **Cosmos** | Partial | “The brand almost has to be invisible; the work is the main event.” AI used “for attribution and clarity, not generation”. | The WeKan chrome recedes in the experience. Provenance at the right level (SYS-06). |
| **Refero** | Partial (taxonomy public; flows need a login) | Organised by flow (Onboarding, Booking) and pattern, not single screens. | Benchmark the booking flow as a sequence. **Login required: not done.** |
| **Mobbin** | Partial (category counts public; library needs a login) | “Evidence of how real products are designed, not proof a pattern improved performance.” | Adopted as this audit's evidence rule. **Login required: the three-example comparisons for Success and Guided Tour are not done.** |

### 7.6 Added references (filling gaps)

| Gap | Reference | Principle | Application |
|---|---|---|---|
| Widgets in chat | **OpenAI Apps SDK design guidelines** (accessible) | Cards have at most two actions with one primary, no tabs, no nested scrolling, and follow-up text that doesn't repeat the card. Brand accents on buttons and badges only. | `Widgets.tsx` rubric (XP-03). |
| Generative UI states | **Vercel AI SDK** (accessible) | Each tool call renders loading, output and error states explicitly. | Every widget gets designed loading and error states, even simulated. |
| Teaching by doing | **Navattic 2026 report** (accessible; vendor data) | 1–6 steps complete best; 25–30 words per dialog; one button on step one; CTAs after major moments. | XP-06. The scene's single “Let's begin” is already right. |
| Proposals | **Qwilr** (accessible, marketing) | One live, current version, not several documents to compare. | PS-03. |
| Calm deploys | **Vercel deployments and Instant Rollback** (accessible) | Per-environment consequences listed before confirming; obvious, reversible states. | PV-01; Live Versions. |
| Calm status | **Railway** (partial) | Collapsed groups with one status line; complexity “just in time”; grouped diffs. | PL-04, RX-01. |

### 7.7 Behavioural evidence (cited carefully)

- Progressive disclosure: two levels at most (Nielsen, NN/g 2006; verified).
- Recognition over recall, with contextual tips instead of up-front tours (Budiu, NN/g 2024; verified).
- Endowed progress, 34% vs 19% (Nunes & Drèze 2006; verified). Path A should show real completed steps as done, and progress must never be invented.
- IKEA effect, which holds only when the labour succeeds (Norton, Mochon & Ariely 2012). Every editing path must end in a visible success.
- Choice overload: cite **Chernev et al. 2015** (its moderators, complexity, difficulty, uncertainty and effort-minimising goals, all apply to WeKan's audience), not the jam study alone. The 2010 meta-analysis found an average effect of about zero.
- Peak–end (Kahneman et al. 1993, via NN/g): the outcome and comparison are the peak and the end. Fix them first among the moments.
- Doherty threshold (under 400 ms acknowledgement). WeKan's rule that findings are never delayed **overrides** Laws of UX's “deliberate delay raises value”.
- Labour illusion (Buell & Norton 2011): show real work for live reads only. Never fake it for prepared summaries (ON-08).

### 7.8 Attached images and the `design-references` folder

- **14 attached images** (`~/.cursor/projects/…/assets/`) were reviewed as a contact sheet:
  - **Cosmos (Airnauts):** content-first masonry, with the brand invisible.
  - **Analogue SOTD:** an expressive object world. A counter-reference for a busy tool, useful for its fixed palette.
  - **Animated list (Syauqiz):** stacked event cards with staggered entry. A pattern for History, Live activity and Understanding findings.
  - **Framer CTA example (“For the Aftermath”):** one object, generous space, a small CTA. A pattern for the reveal.
  - **Framer portfolio index (Atlas):** hovering a list reveals a preview. A pattern for the opportunity picker and Templates.
  - **Miro on Framer:** a central prompt with outcome-phrased copy (“Flow from idea to outcome in seconds”).
  - **Integration hub (Luc):** a central node with radial connections. The pattern for PD-01 and S6.
  - **Brilliant:** “Learn by doing” with an interactive diagram as the hero.
  - **Lovable:** a prompt as the entry point. Counter-reference for the gradient-blob backdrop.
  - **Vercel Academy:** multi-step generative UI, with a typed tool result card in chat.
  - **Pitch:** a template library with category navigation.
  - **Product-demo platform:** a hotspot tour bubble anchored to the UI (XP-06).
  - **n8n-style canvas (screenshot, 2 Dec):** grouped workflow nodes on a dotted grid (S6).
  - **iOS 26 Liquid Glass:** translucent material controls. Use with caution, since blur on paper conflicts with “paper on a desk”.
- **`review/references/reference-board.png`** (Linear, Stripe, Vercel, Geist, Framer): restraint, hairline structure, a single accent.
- **There is no `design-references` folder in this repository.** The only `design-references` folders on disk belong to a separate product, NitroStack Cloud (`~/Downloads/nitrocloud-main/design-references/` with 75 images, and `NitroStack_Cloud_Revamp_Kit/design-references/`). They were **not studied as WeKan references**, because the brief says this product is WeKan, not NitroStack (see §11.4).

---

## 8. Signature visuals and interactions

These refine moments that already exist. None adds a feature, step or route. Each one reuses a single visual idea, **an enquiry becoming a business outcome**, which the product already draws in `EnquiryToOutcome`.

| # | Signature | Where | What changes (refinement only) | Principle | Guardrails |
|---|---|---|---|---|---|
| S1 | **The read** | Reading → Understanding | Live reads: quotes visibly lift from the page snapshot into findings, in ink on paper, and the scanning line stays live-only. Prepared summaries: a dated source stamp, then findings arrive from it. | Labour illusion, used honestly; Cosmos attribution | Never delays findings. No scanning on prepared summaries. Reduced motion shows the final state. |
| S2 | **The enquiry becomes the ticket** | Experience → outcome | The enquiry panel fills as the form is answered (XP-01, approved). On confirmation it folds into the booked ticket. On “See the business impact”, the ticket travels as a shared element into the centre of the outcome scene instead of cross-fading (XP-07). | Vitra (“enter its world”, “melting, not loading”); Kowalski (shared direction) | 400 ms or less, interruptible, a fade under reduced motion. Never moves focus unexpectedly. |
| S3 | **One drawn comparison** | Comparison and Why → “What changes” | One comparison component. The conventional path is drawn as hand-offs; the proposed path is one line through enquiry → assistant → result, with a marked human checkpoint. | Attio (approve and run); Brilliant (show, don't tell) | Draws once (600 ms or less). Fixed labels. No ember except one primary. |
| S4 | **The project spine** | Project header, Projects and Home rows, Help | One progress object: four stage segments (Discovery, Proposal, Implementation, Operations) with labels, reused everywhere progress appears (WS-03, WS-07). | Things (progress pies); endowed progress (real steps only) | Shows only real state. A text equivalent always. |
| S5 | **The proposal pack** | Proposal, Approval | The four assets appear as one stacked paper pack with a version stamp. Stale shows as a stamped “out of date — scope changed”. The recorded decision is a stamp with its date. | Pitch and Lovable (one current version) | Agency-recorded decisions only. Nothing implies sending. |
| S6 | **What it connects to** | Solutions, Review, Scope | An integration-hub layout: assistant at the centre, systems around it, connection state shown as line style (confirmed, to confirm). It replaces the wrapping chips (PD-01). | Integration-hub reference; n8n canvas | Static by default. Reflows to a list at 600 px or less. |
| S7 | **The stamp** | Reveal | `ProductEmblem` larger. The client's initial and “Prepared preview · not run” are stamped once with ease-out and no overshoot (RV-01). | Framer CTA example (one object, space) | 250 ms. Stands still under reduced motion. |

---

## 9. Prioritisation

Ranked by user impact (H, M or L) and implementation dependency. **Wave 0 must come first**, because most visual fixes depend on consolidated tokens and component definitions (SYS-08).

| Wave | Contents | Impact | Depends on | Why this order |
|---|---|---|---|---|
| **0 · Foundations** | SYS-08 (one definition per component, dead CSS removed); SYS-03 type ramp with a 14 px step; SYS-01 contrast tokens; SYS-02 neutral selection and progress token plus focus ring; SYS-04 colour, radius and shadow tokens; SYS-10 font decision; documentation drift (§11.3) | H | n/a | Every later change touches these. Doing them first prevents five-layer regressions. |
| **1 · Trust and clarity (P1)** | ON-01 first paint; ON-06 quote truncation; ON-07 evidence-appropriate framing; XP-07 outcome overlap; PV-01 deploy default; PL-01 Live tables | H | Wave 0 tokens (ON-01, PL-01) | These are the points where users are misled or a moment visibly breaks. |
| **2 · Consistency and calm (P2)** | SYS-05, -06, -07, -09; ON-02…05, 08…10, 12…16; XP-01…06, 08…10; WY-*; RV-02; WS-*; PD-*; PS-01, PS-02, PS-04; PL-02, PL-03; RX-01; MB-* | M–H | Waves 0 and 1 | Removes noise, duplication and generic tropes. Most items remove things. |
| **3 · Signature (P2 creative)** | S1–S7 (XP-01 behaviour approved; the primary button on XP-09 still needs a decision) | M (H at the peak) | Waves 0 and 2 (a quiet base is needed for a signature to read) | Distinctiveness lands only once the base is calm. Peak and end (S2, S3) first. |
| **4 · Polish (P3)** | ON-11, ON-17, XP-04, WY-03, WS-05, WS-07, WS-09, PD-03, PD-04, PL-04, MB-03 | L | Any | Fix if time permits. |

**P1 findings (9):** SYS-01, SYS-02, SYS-03, ON-01, ON-06, ON-07, XP-07, PV-01 and PL-01. The three systemic ones appear on almost every screen, so fixing them has the widest effect.

---

## 10. Measurable acceptance criteria

All criteria are measured on the same routes and viewports as this baseline (§13.1), with the same scripts, so before and after compare like for like.

| Area | Criterion | Baseline | Target | How measured |
|---|---|---|---|---|
| Contrast | Text runs below WCAG AA (4.5:1 normal, 3:1 large) | 1–11 per screen | **0** on all 16 measured routes | `measure.mjs`, detector `low-contrast` |
| One Ember | Visible ember fills or ember text per viewport (focus rings excluded) | Up to 7 (Templates), 3 (comparison) | **≤ 1** | Computed-style scan |
| Ember in code | `--cta` outside `.btn-primary` | ~101 rule bodies | ≤ 10, each documented | grep |
| Type, code | Distinct `font-size` values / weights | 99 / 15+ | ≤ 14 / ≤ 6 | CSS audit script |
| Type, screen | Distinct sizes rendered per screen | 6–12 | ≤ 7 | `measure.mjs` |
| Headlines | Elements ≥ 32 px per screen | 2 on Opportunities | Exactly 1 (intro display excepted) | Computed-style scan |
| Small text | Declarations below 12 px | 100 | 0 (mono ≥ 12.5 excepted) | Detector, grep |
| Sentence case | `text-transform: uppercase` in the shell | 43 | 0 | grep and computed scan |
| Generic tropes | Sparkle or wand imports, gradient text, rainbow avatar, overshoot easings, side stripes | Present | 0 | grep and detector |
| Components | Files defining `.btn-primary` / `!important` count | 5 / 41 | 1 / ≤ 10 | grep |
| Motion | UI transition durations | 0.15–0.3 s plus outliers | 150–250 ms; declared sheet exceptions ≤ 400 ms | grep and filmstrips |
| Motion | Scene-change frames with text from two scenes | Present (outcome at 0 ms) | 0 | Filmstrip at 0/50/100/150/200 ms |
| First paint | CTA opacity at 0 ms / visible hard edges | ~0.3 / yes | 1 / none | Filmstrip and computed opacity |
| Evidence | Quotes ending mid-word or containing navigation runs | Present | 0 | Unit test on `discovery.ts` |
| Targets | Interactive elements under 24×24 px | Pause buttons ~16 px | 0 | Bounding-box scan |
| Mobile | Horizontal page overflow; text columns under 120 px; clipped tables without a cue | 0; present; present | 0; 0; 0 | Playwright at 390×844 |
| Chrome | Height above `Headline` in projects at 1440×900 | ~135 px | ≤ 96 px | Bounding box |
| Detector | `design-system-color` / `-font-size` / `-radius` | 709 / 396 / 93 | −80% / −90% / ~0 | `impeccable detect --json src` |
| Journeys | Clicks from intro to first experience message; sign-in dialogs | Current / 3 chained dialogs | Not higher / one container, same steps | Browser suite instrumentation |
| Regression | `typecheck`, `build`, `test`, `test:browser` | Pass | Pass | CI commands |
| Fidelity | Pixel-diff against these 405 captures | n/a | Only intended changes | Image diff per capture |

**Behavioural hypotheses to validate in Phase 4.** These are directional and can't be proven by inspection alone.
- With one ember element, first-time founders find the primary action faster (a five-second test, n ≥ 5).
- Evidence-appropriate framing raises trust ratings on thin-evidence sites. Use a paired comparison.
- The shared-element outcome improves recall of the outcome (ask afterwards, “what did the assistant produce?”).

---

## 11. Pre-mortem, coverage gaps, uncertainties and risks

### 11.1 Pre-mortem: “Phase 4 shipped and it failed. Why?”

| Failure story | Likelihood | Prevention |
|---|---|---|
| Token consolidation caused regressions across 400 screens, because the five layers depended on each other's overrides. | High | Wave 0 is done one layer at a time, with a pixel-diff against `review/audit/baseline-viewport/` after each step. |
| Removing ember from progress and selection made state harder to see. | Medium | Introduce the neutral selected-and-progress token **before** removing ember, then test recognition (§10 hypotheses). |
| Darkening faint text made the honesty labels loud, and the screens felt busier. | Medium | Remove repetition first (SYS-06), then darken what remains. |
| Signature motion slowed busy founders or broke “never delay findings”. | Medium | A motion budget, interruptible transitions, a filmstrip check that the findings' timing is unchanged, and full reduced-motion parity. |
| Removing the orbs (decided, §11.3) left the intro sterile (“simplicity without sterility”). | Medium | Replace with meaning (a larger `EnquiryToOutcome`, S1), not with nothing, and review the intro at first paint and at rest. |
| Copy refinements changed fixed strings, and the browser suite failed. | Medium | Treat §3.2 fixed copy as untouchable. Update tests only for deliberate copy changes. |
| Walkthrough videos showed the old experience. | High once the experience changes visually | Re-record with `npm run record:walkthroughs` (including extension clips) in the same change. |
| Neutralising client blue in the outcome artifact disconnected it from the product. | Low–Medium | Keep one small client mark. S2's shared-element transition makes the continuity explicit. |
| Concurrent agents edited the same files (observed during this audit). | Medium | Sequence work by module and re-baseline captures before each wave. |
| The polish added complexity against the brief. | Medium | The rule for every change: it must remove an element, a token or a duplicate, or name the user benefit it buys. |

### 11.2 Verified versus assumed

- **Verified:** every finding marked verified was seen in a named capture, measured by a script (`review/audit/scripts/measure.mjs`, `capture.mjs`), read in code with a file and line, or reported by the detector and checked. Contrast ratios, counts and sizes are measured values.
- **Assumed (hypotheses):** effects on users (speed of recognition, trust, recall) and behavioural mechanisms applied to WeKan. Each has a verification method in §10. Vendor statistics (Navattic, Qwilr, Bohdan Skripka's +24%) are directional, not peer-reviewed.
- **Inferred from code, not seen running:** the 33% dead-CSS estimate (a sample of 30 classes); keyframe interruptibility; Windows font rendering.

### 11.3 Documentation drift and decisions

**Decisions recorded with the user (6 Dec 2026):**
- **Orbs: remove.** A larger `EnquiryToOutcome` carries the intro instead (S1). `DESIGN.md:333` and `:359` must be updated in Phase 2 to match `PRODUCT.md:70`.
- **The NitroStack Cloud `design-references` folders: not used.** The attached images and the website references are the reference set.
- **Enquiry panel: fill live** as fields are chosen, marked as a draft until sent. This is an approved behaviour change for XP-01 and S2. The validated sandbox state and `scenarioOf` gating stay unchanged.

**Drift still to resolve:**

1. **Orbs.** `DESIGN.md:333` and `:359` prescribe “slowly drifting warm orbs”, while `PRODUCT.md:70` bans “glowing orbs”. Resolved above: remove them.
2. **Credit line copy.** `DESIGN.md:332` says “Built on technology trusted by teams at”, while the UI and `CLAUDE.md` say “Trusted by · NitroStack customers”.
3. **Stale documents.** `DESIGN_RULES.md` (NitroStack blue and Geist) and `docs/JOURNEY.md` (six stages, inbox, right-hand panel) conflict with the current product. Mark them historical.
4. **Type ramp.** `DESIGN.md` lacks the 14 px step the product uses everywhere, and lacks a size for onboarding scene headlines. Add both, or remove the usage.
5. **Font.** Inter is declared but not bundled (SYS-10).

### 11.4 Coverage gaps (explicit)

| Gap | Reason | Effect on the audit |
|---|---|---|
| The `design-references` folder | It doesn't exist in this repository. The folders that do exist belong to NitroStack Cloud. | Not studied. The user confirmed they are out of scope. |
| Template “Explore template” playground | The click timed out in the capture script (`template-explore`). | Playground visuals inside template detail aren't audited, beyond what the experience shares with it. |
| Workspace hover states (rows, cards, secondary buttons) | Not captured systematically. | Hover findings cover the intro CTA, the preview and the rail only. |
| Deploy and test runs in progress, Settings save feedback, Flash toast, delete confirmation | Not triggered. | Their motion and feedback are unaudited. |
| Revision in the viewport | Seen in full-page captures only. | Layout findings only (RX-01). |
| `#/share/...` page | Not opened. | Unaudited. |
| Keyboard-only traversal and screen readers | Not run end to end. | Accessibility findings are limited to contrast, targets, ARIA counts and focus colour. |
| Windows and Android rendering | Only macOS Chrome was used. | Type findings assume SF Pro. |
| Refero and Mobbin libraries | Both require a login. | Three-example pattern comparisons weren't made. |
| Fey (live), Arcade (product changed), Lusion, Bohdan Skripka and Vitra motion | Inaccessible, or text only. | Their principles come from case studies and jury text, and are marked. |

---

## 12. Personas, cognitive load and emotional journey

### 12.1 Personas walking the primary journey (intro → experience → project)

**Jordan (first-timer).**
- The CTA looks disabled for the first half second (ON-01).
- Inside projects, the icon-only rail gives no words (WS-01).
- Template dots and stage bars mean nothing without a legend (WS-03).
- “Experience the product ↗” suggests leaving the site (ON-14).
- During the walkthrough Jordan can't tell what the guide is doing (XP-06).

**Sam (low vision, keyboard).**
- Every honesty label and timestamp is at 3.2:1 (SYS-01).
- The focus ring is ember, so focus looks like a CTA (SYS-02).
- Pause controls are about 16 px (ON-03).
- An error is shown only as red text with no field state (ON-02).

**Casey (mobile, 390 px).**
- The enquiry “Still needed” text is one word per line (MB-01).
- Billing's table is cut at “$4,8” with no scroll cue (MB-02).
- The picker hides a second template with no fade (MB-02).
- The composer placeholder is cut (MB-03).

**Project-specific persona: Maya, a busy, non-technical agency founder** (from PRODUCT.md's users).
- Three ember elements on the comparison make her ask what she is supposed to do next (XP-09).
- On a thin-evidence site she is told “There's an interesting opportunity here.”. If her client knows the business better, she loses face (ON-07).
- Seven “Start building” buttons don't help her choose (WS-04).

**Project-specific persona: Daniel, the founder's client in the room** (the second audience).
- He sees quotes cut mid-word from his own website (ON-06).
- He sees the outcome scene flash two layers of text (XP-07).
- He sees the proposal as a list of files rather than one current package (PS-03).
- Each one costs a little credibility in front of the buyer.

### 12.2 Cognitive load

The checklist failures in the Impeccable rubric:
- **Inside projects, more than four competing navigation and action elements:** the global rail (8 items), the stage nav (4 stages plus up to 8 steps), the “Next: …” pill, the Dock, and the Prototype menu.
- **Live has eight sub-steps** (more than four options at one level).
- **Settings has seven tabs plus a second navigation.**
- **The enquiry form presents 6 decision groups at once.** It works as a form, and the selected states should be consistent (XP-02).
- **Duplicated controls** (Change and Cancel, Ask, the booking decision) add decisions without adding choice.

What already works:
- The single-select picker with two options.
- At most three findings.
- The scene's one action.
- The Questions page's one question per card.

### 12.3 Emotional journey

| Moment | Intended feeling | Current state | Fix |
|---|---|---|---|
| Intro | Curiosity, confidence | Weak first paint; tiny story illustration | ON-01, S1 |
| Reading | Anticipation | Live reads are good. The prepared demo skips the moment. | ON-08, S1 |
| Understanding | “They get my client” | Good, but truncated quotes and confident framing on thin evidence | ON-06, ON-07 |
| Opportunities | Choice without effort | Good structure; competing headings | ON-13 |
| Experience (try) | Agency, play | Strong: the booking ticket and confirmation | XP-01…03 |
| **Outcome (peak)** | Pride, “this is valuable” | Overlapping cross-fade; “Not specified”; client blue | **XP-07, XP-08, S2** |
| **Comparison (end)** | Clarity, conviction | Sparse; three ember elements; uppercase labels | **XP-09, S3** |
| Reveal | Ownership | Good copy; static, overshooting emblem | RV-01, S7 |
| Sign-in | Momentum | Three dialogs | RV-02 |
| Workspace | Control | Dense chrome; unlabelled encodings | WS-01…03 |

### 12.4 What's working (keep it)

1. **Honesty as a design material.** “Prepared preview · not run”, “Simulation · supported scenarios, no live AI or external actions”, published versus illustrative badges, the credential warning in the editor. These are rare and distinctive; they only need to be legible (SYS-01) and deduplicated (SYS-06).
2. **Scenario-gated impact.** “See the business impact” appears only when validated state supports it, and it follows the peak–end rule and Navattic's CTA-after-the-moment pattern exactly.
3. **The most mature pages:** Test (master-detail), the booked-consultation ticket and its confirmation dialog, the economics trio, the Projects and Home rows, the Questions page, the technical view. Phase 2 should use these as the pattern library.

---

## 13. Appendix: evidence and measurements

### 13.1 How the evidence was produced
Everything below is in `review/audit/`, which holds audit artefacts only and no product code.

- Ran `SCREENSHOT_DIR=review/audit/baseline npm run test:browser`; it passed and produced 28 full-page captures.
- `scripts/capture.mjs` (Playwright, Chrome, 1440×900, plus 390×844 and 1280×720) produced 405 viewport captures and filmstrips in `baseline-viewport/`, with the log at `baseline-viewport/_log.json`. Contact sheets are in `sheets/`.
- `scripts/measure.mjs` measured contrast, ember usage and distinct sizes on 16 routes. Raw output is in `notes/measure.json`.
- Impeccable detector, Assessment B: static scan of `src` and URL scans of 5 pages × 2 viewports. Raw JSON is in `detector/`, and the agent's assessment is in `notes/detector-assessment-b.md`.
- The quantitative CSS and TSX audit (`notes/css-quantitative.md`) and the reference and behavioural research (`notes/reference-research.md`) were each run by a separate agent.
- The scripts expect the dev server at `127.0.0.1:5173` and use absolute paths from this machine. To re-run them, adjust the output directories at the top of each script.

### 13.2 Contrast and type, measured per screen (1440×900)

| Route | Text runs below AA | Distinct sizes | Typical failing text (colour, ratio) |
|---|---|---|---|
| `#/` intro | 1 | 9 | “· NitroStack customers” `#a3958a` 2.8:1 at 11.5 px |
| `#/start/extra` | 3 | 8 | Stepper's upcoming steps `#998b81` 3.18:1 at 12.5 px |
| `#/start/opportunities` | 3 | 6 | Stepper `#998b81` 3.18:1 |
| Why dialog | 5 | 11 | “A possibility to discuss…” `#8c7d71` 3.83:1 at 12 px |
| `#/demo/` Home | 2 | 9 | “Fictional sample data…” 3.18:1 at 12 px |
| `#/demo/clients` | 2 | 7 | Prototype, sample note |
| `#/demo/projects` | 6 | 8 | Stage filter counts 3.3:1 at 13 px |
| `#/demo/templates` | 2 | 8 | Prototype, sample note |
| `#/demo/billing` | 2 | 11 | Prototype, sample note |
| `#/demo/help` | 2 | 9 | Prototype, sample note |
| Economics (Fieldnote) | 6 | 12 | “Estimated, before tax…” 3.18:1; “Illustrative” `#7a6a5f` 4.4:1 at 11 px |
| Proposal (Juniper) | 2 | 12 | Faint metadata |
| Scope (Northwind) | 4 | 10 | “Always included” 3.18:1; summary `#6e625a` on tint 3.54:1 |
| Test (Lark) | 5 | 12 | Group labels 3.3:1 at 11.5–13 px |
| Live overview (Harbor) | 5 | 10 | “Usage figures are fictional…” 3.18:1; “Open billing” |
| Live history (Harbor) | 11 | 8 | Every timestamp 3.18:1 |

### 13.3 Quantitative code summary
- **Font sizes:** 99 distinct values in 1,173 declarations. 14 px ×164, 13 px ×139, 12.5 px ×136, 12 px ×121, 13.5 px ×92.
- **Weights:** 600 ×163, 650 ×103, 550 ×42, 500 ×38, 700 ×32, 760 ×14, 620 ×4, 680 ×4, plus eight one-off values.
- **Colours:** 1,637 hard-coded literals. The detector flagged 427 distinct values.
- **`--cta` use:** about 101 rule bodies outside `.btn-primary`.
- **Radii and shadows:** 41 distinct radii and 186 distinct shadows.
- **Gradients:** 86 in total, 28 of them on large surfaces. Two sit on option controls (`wekan.css:1671` and `:1919`) and three are gradient text.
- **Keyframes:** about 100 blocks. 2 animate `top`, and 3 names are duplicated across files.
- **Reduced motion:** 21 `prefers-reduced-motion` blocks, including a global kill at `wekan.css:1141`.
- **Specificity:** 41 `!important`, and `.btn-primary` is defined in 5 files.
- **Breakpoints:** about 20 distinct width breakpoints, and 2 container queries.
- **Icons:** 291 Lucide imports and 463 `size` props. 26% of the sizes fall outside 14–18 px.
- **Markup:** 327 `<button>` elements and 1 `span role="button"` (`Opportunity.tsx:231`).
- **Copy:** 0 banned marketing terms.
