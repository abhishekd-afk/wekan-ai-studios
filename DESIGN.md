# WeKan AI Kit design rules

Every frontend change follows these rules. Tokens live in the `v16` and `v17` design-system blocks at the end of `src/product/wekan.css`; extend them rather than adding one-off values. The aim is simplicity without sterility: keep colour, depth and meaningful visuals, remove only what adds nothing.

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
| Motion | `--t-fast` 150ms, `--t` 200ms, `--t-slow` 250ms, `--ease` |

## Colour and depth
- The red-orange fill is reserved for the primary action, so it stays the most saturated thing on screen.
- The brand gradient `--grad` carries personality in small marks: the wordmark, progress and completed-step markers, avatars, milestone checks, the question card's top edge, opportunity headlines and profit bars. Never use it on buttons or large surfaces.
- Depth comes from soft borders and restrained shadows (`--shadow-soft`). Avoid cards inside cards.
- The opening screen sits over slowly flowing warm orbs (peach, coral, orange, soft rose). They're atmospheric: low opacity, blurred, behind a frosted form, with text contrast unaffected.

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
- The interactive demo, with its execution canvas, is on the template page via Explore template.

## Layout stability
- Chats have a fixed height. The log scrolls, the composer is anchored, and messages, widgets and traces never resize the frame or the page. Absolutely positioned helpers inside a log are contained by it (`.chat-log` is `position: relative`).
- Async content reserves its final space. Skeletons match final dimensions.
- The dock floats, so `--dock-h` is 0; keep a page's last element clear of the bottom-right corner.
- Anything `position: fixed` that may sit inside an animated or transformed ancestor is portalled to `body`.
- Check class names for collisions before adding one (`.dock`, `.inspector` and `.thumb` already exist).

## Motion
- Micro-interactions run 150 to 250ms using transform and opacity; colour and shadow cross-fades on hover are allowed.
- Motion explains a change: entering content, progress, a completed step, a pressed control. The opening gradient is the only ambient motion. Avoid bouncing, overshoot and artificial delays.
- `prefers-reduced-motion` disables animation globally, including the gradient.

## Accuracy
- Time shown to people is measured: onboarding uses elapsed time from timestamps while the tab is visible.

## Verification
- Check every changed screen at 1440×900 and 390×844 with no horizontal overflow, and play a conversation to confirm the chat frame doesn't change size.
- Run `npm run typecheck`, `npm run build`, `npm test` and `npm run test:browser`.
