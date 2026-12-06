# WeKan AI Studios design rules

Every frontend change follows these rules. Tokens live in the `v16` and `v17` design-system blocks of `src/product/wekan.css`, with the onboarding experience tokens in the `v26` block at its end; extend them rather than adding one-off values. The aim is simplicity without sterility: keep colour, depth and meaningful visuals, remove only what adds nothing.

## Tokens
| Element | Value |
|---|---|
| Primary CTA | `--cta` #CF3F14 (warm red-orange, white text at 4.8:1), hover `--cta-hover`, pressed `--cta-press` |
| Secondary CTA | `btn-ghost`: white with a neutral border |
| Page padding | `--pad-page` 48px desktop, 20px mobile |
| Container padding | `--pad-container` 28px (24 to 32) |
| Section spacing | `--gap-section` 56px (48 to 64) |
| Related spacing | `--gap-related` 14px (12 to 16) |
| Inputs and primary buttons | `--h-control` 54px tall, 24 to 32px horizontal padding |
| Radius | containers `--r-container` 18px; inputs and buttons `--r-control` 12px; pills only for chips and tags |
| Type | hero 44 to 56px (`clamp`), body 15 to 16px |
| Motion | `--t-fast` 150ms, `--t` 200ms, `--t-slow` 250ms, `--ease`; onboarding (v26): `--m-micro` 150ms, `--m-reveal` 300ms, `--m-layout` 360ms, `--m-shared` 420ms, `--m-stagger` 110ms, `--ease-out` |
| Product accent | `--app` #2B59C3 with `--app-ink`, `--app-soft`, `--app-line`, `--app-ring` (v26) |

## Colour and depth
- The red-orange fill is reserved for the primary action, so it stays the most saturated thing on screen.
- The product accent `--app` (blue) belongs to the client's product inside an `.app-frame`: its buttons, selected chips and the client's brand chip. The WeKan shell and the narrator around it keep the warm palette and the red-orange primary, so the product and the guide never read as one surface.
- The brand gradient `--grad` carries personality in small marks: progress and completed-step markers, avatars, milestone checks, opportunity headlines and profit bars. Never use it on buttons or large surfaces.
- Depth comes from soft borders and restrained shadows (`--shadow-soft`). Avoid cards inside cards.
- The opening screen sits over slowly flowing warm orbs (peach, coral, orange, soft rose). They're atmospheric: low opacity, blurred, behind a frosted form, with text contrast unaffected.

## Brand
- The lockup is the official WeKan logo (`public/brand/wekan.svg`, drawn unchanged by `Brand.tsx` without its tagline) with “AI Studios” set beside it. Never redraw, recolour or generate another logo or wordmark.
- NitroStack is named only in technical and pricing contexts and in the intro’s “Built on technology trusted by teams at” line, above a monochrome, slow logo carousel with faded edges, a pause control and no motion under reduced motion. No testimonials, deployment statistics or badges.

## Workflow canvases
- The solution diagram and the execution trace share one look (the `v18` block): a light hatched board, pastel group notes with a short role label, white 60px tiles with a coloured icon and connection ports, the label beneath, and thin grey connectors with arrowheads.
- Controls float on the board: the view toggle top-left, zoom tools bottom-left, the hint bottom-right. Fit-to-screen leaves room for them.
- Business and technical views keep the same layout; only labels change.

## Hierarchy and copy
- One idea, one focal point and one primary action per screen.
- No heading that repeats navigation. Stage pages state their objective in one line.
- Copy is short, specific and in sentence case. No filler subtitles or decorative badges.
- Honesty labels (simulated, fictional, estimate, prototype, recorded simulation) are content. Never remove them to tidy a screen.

## Actions
- Onboarding forms put a full-width primary below the inputs (opening screen, account details).
- Sequential steps put progression in `<Dock>` (`ui.tsx`): a floating button bottom-right, secondary to its left, no footer bar. It steps aside over content marked `data-avoid-dock` (videos, chats, diagrams) and, when given `inline`, while the same action is visible in the page, so one primary CTA shows at a time.
- Flow progress renders in the top bar's single row through `<TopbarSlot>`; on small screens it reduces to icons and the current step's name.
- Template cards: primary **Start building**, secondary **Explore template**, beneath the title and one-line outcome.
- Labels name the outcome. Back and Skip are never primary.
- Buttons keep their size in every state. While working, the label stays and an icon of the same size becomes a spinner, with `aria-busy`.
- States: hover darkens and lifts the shadow, arrows nudge 3px, pressed scales to .98, focus shows a 2px `--cta` outline (inputs use a soft 4px ring), disabled is a pale fill rather than transparency.

## Template walkthroughs
- Each template card plays a real recording of its guided walkthrough, captured from the running simulated demo by `npm run record:walkthroughs` (needs the dev server and Chrome). That command writes `public/walkthroughs/*.webm` with posters and `src/product/walkthroughs.ts` with the measured start and length.
- Re-record whenever a template's conversation, widgets or demo layout changes. Recordings are labelled "Recorded simulation · sample data".
- The playground is on the template page via Explore template. The recorder captures `.pg` at 1280×720.

## Playground, inspector and overlay
- The playground (`.pg`, `Playground.tsx`) has a fixed height (`--pg-h`); inputs, execution and outcome scroll inside it. Its run button uses `--cta`, and its sandbox label is always visible.
- **Technical view** opens the dark inspector beside the playground; **Explore this solution** opens the overlay. Opening one closes the other.
- The inspector shows only what the sandbox produced. Simulated systems are tagged, and there are no credentials, fabricated logs or private reasoning.
- The reveal replay has a fixed height and clamps long requests, so different sessions never move the Save button.

## Projects
- The phase navigation expands only the active phase. Project-wide steps (context, questions, problem, economics, the sales kit) don't show the solution switcher.
- Design changes go through the solution editor: it proposes the change and states its effect on build hours, integrations and running cost before applying it. Only the last change can be undone.

## Layout stability
- Chats have a fixed height. The log scrolls, the composer is anchored, and messages, widgets and traces never resize the frame or the page. Absolutely positioned helpers inside a log are contained by it (`.chat-log` is `position: relative`).
- Async content reserves its final space. Skeletons match final dimensions.
- The dock floats, so `--dock-h` is 0; keep a page's last element clear of the bottom-right corner.
- Anything `position: fixed` that may sit inside an animated or transformed ancestor is portalled to `body`.
- Check class names for collisions before adding one (`.dock`, `.inspector` and `.thumb` already exist).

## Motion
- Micro-interactions run 150 to 250ms using transform and opacity; colour and shadow cross-fades on hover are allowed.
- Motion explains a change: entering content, progress, a completed step, a pressed control. The opening gradient and the logo carousel are the only ambient motion. Avoid bouncing, overshoot and artificial delays.
- Onboarding uses the v26 scale: micro feedback 120–180ms, reveals 250–350ms, layout changes 300–450ms, shared-element moves 350–500ms, staggered lists 80–150ms apart. The intro’s signature visual plays one cycle and stops.
- Shared-element transitions (the opportunity preview opening into the full-screen experience) use FLIP with the Web Animations API, never a library.
- `prefers-reduced-motion` disables animation globally, including the gradient, the carousel and the signature visual. The guided walkthrough still advances, without animated transitions, and can be paused.

## Accuracy
- Time shown to people is measured: onboarding uses elapsed time from timestamps while the tab is visible.

## Verification
- Check every changed screen at 1440×900 and 390×844 with no horizontal overflow, and play a conversation to confirm the chat frame doesn't change size.
- Run `npm run typecheck`, `npm run build`, `npm test` and `npm run test:browser`.
