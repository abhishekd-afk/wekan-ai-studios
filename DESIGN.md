# WeKan AI Kit design rules

Every frontend change follows these rules. Tokens live in the `v16 · design system` block of `src/product/wekan.css`; extend them rather than adding one-off values.

## Hierarchy and copy
- One idea, one focal point and one primary action per screen. If removing an element changes nothing for the user, remove it.
- No heading that repeats what navigation already says. Stage pages state their objective in one line; the stage name is in the lifecycle tabs.
- Copy is short, specific and in sentence case. No uppercase micro-labels, no filler subtitles, no decorative badges.
- Honesty labels (simulated, fictional, estimate, prototype) are content, not decoration. Never remove them to tidy a screen.

## Actions
- A guided step's progression lives in `<Dock>` (`ui.tsx`): a persistent footer, primary action bottom-right, secondary actions to its left, a short note on the far left. Onboarding steps and solution stages both use it.
- One primary style: solid ink. Secondary is `btn-ghost`; tertiary is `btn-link`. Back and Skip are never primary.
- Labels name the outcome ("Deploy to Production", "Preview the solution"), not "Next" or "Submit".
- Buttons keep their size through every state. While working, the label stays and an icon of the same size swaps for a spinner, with `aria-busy`.
- Every control has hover, pressed (`scale(.98)`), `:focus-visible` (2px accent outline) and disabled states.

## Layout stability
- Chats have a fixed height. The log scrolls, the input is pinned, and messages, widgets and traces never resize the frame or the page. Absolutely positioned helpers inside a log must be contained by it (`.chat-log` is `position: relative`).
- Async content reserves its final space. Skeletons match final dimensions.
- Content clears the dock: `html` has `scroll-padding-bottom`, and pages pad by `--dock-h`.
- Anything `position: fixed` that may sit inside an animated or transformed ancestor is portalled to `body`.
- Check class names for collisions before adding one (`.dock`, `.inspector` and `.thumb` already exist).

## Visual composition
- Radius: `--r-sm` 8 (controls), `--r-md` 12 (rows, small cards), `--r-lg` 16 (cards), `--r-xl` 20 (large frames), pill only for chips and badges.
- Spacing: `--s-1` to `--s-8` (4 to 64px). Prefer whitespace and type scale over borders and boxes; avoid cards inside cards.
- Colour: neutrals plus one accent (`--accent`, `--accent-ink` for text). The gradient `--grad` is reserved for the wordmark and profit bars. No gradient text, glows, orbs or decorative blobs.
- Icons only where they carry meaning, not repeated beside every heading.

## Motion
- 150 to 250ms (`--t-fast`, `--t`, `--t-slow`) with `--ease`. Animate transform and opacity only; colour cross-fades on hover are the exception.
- Motion explains a change: entering content, a completed step, a pressed control. No looping, bobbing, pulsing or overshoot, and no artificial delays.
- `prefers-reduced-motion` disables animation globally.

## Verification
- Check every changed screen at 1440×900 and 390×844 with no horizontal overflow, and play a conversation to confirm the chat frame doesn't change size.
- Run `npm run typecheck`, `npm run build`, `npm test` and `npm run test:browser`.
