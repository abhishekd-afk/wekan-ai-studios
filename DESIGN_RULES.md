> **Historical (superseded 6 Dec 2026).** This file describes the earlier NitroStack Agency Kit look (NitroStack blue, Geist). The product is WeKan AI Studios; its design system is [DESIGN.md](DESIGN.md) and its product context [PRODUCT.md](PRODUCT.md). Keep this file only as history.

# Design rules — NitroStack Agency Kit

Review every changed screen against these rules. Render it, look at it, then fix it. Source code is not evidence of visual quality.

## 1. No generic AI-generated design
Never ship: walls of rectangular text cards · cards inside cards · one layout reused for different activities · competing headings · badge confetti · arbitrary gradients · repeated explanatory paragraphs · generic AI illustrations · decorative charts with fake data · huge empty cards · more than one primary button · borders around everything · generic dashboard metrics · placeholder copy.
Hierarchy, spacing and alignment do the work containers used to do.

## 2. Typography (Geist)
| Role | Size / weight |
| --- | --- |
| Focused question (`.q-title`) | 32px / 650, tracking −0.03em, max 18ch–22ch per line |
| Page heading (`h1`) | 26–28px / 650 |
| Section heading (`.sec`) | 15–17px / 600 |
| Hero figure (`.figure-xl`) | 36–44px / 600, tabular numbers |
| Body | 14.5–15px / 400, line-height 1.55 |
| Label (`.label`) | 12–12.5px / 500, slate-500 |
Questions, money, recommendations, documents and help each get their own treatment. Emphasise one key word with `<em class="hl">` only when it helps comprehension.

## 3. Spacing & composition
Scale: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64. Focused screens are max 680px wide; analysis screens max 1040px.
Prefer open layouts: rows separated by hairlines, timelines, tables, flow diagrams, figure strips. A card is allowed only when the thing is a selectable or movable object.

## 4. Colour & depth
NitroStack blue `#2563EB` (rocket gradient `#1E6BF0 → #22A2F5`) for action and focus. Category hues are reserved for templates and illustrations:
Assistants blue/cyan · Automation teal/green · Applications violet · MCP Integrations amber.
Green = done, amber = needs attention, blue-outline = waiting on someone else, red = blocked/failed. Glass only on overlays (action bar, sheet). Neumorphic depth only inside illustrations. Keep WCAG AA contrast and a visible focus ring.

## 5. Motion
150–250ms, ease-out. Animate: press, selection, question enter, progress fill, completion tick, panel expand, saved. Never delay input. `prefers-reduced-motion` disables all of it.

## 6. Match the visual to the information
Money → big figures + bar comparison · ranking → leaderboard · architecture → flow diagram · work → checklist · dependencies → who/status rows · history → timeline · templates → symbolic illustrations · pitch → composed slides · agreement → formatted document · progress → milestones.
A text card is never the default.

## 7. Focused decision screens
One question or message · one decision · one primary CTA in the sticky action bar · progress indicator · optional ⓘ help (what we ask, why it matters, example). Back and Save & exit never compete with the primary. Reveal related inputs progressively; don't split obviously related inputs into pointless micro-steps.

## 8. Trust
No invented facts, logos, testimonials, research, endpoints or guarantees. Demo answers are labelled “Demo assumption”. Integration logos never imply a live connection. Agency cost, profit and margin never appear on client-facing views.

## 9. Reward real progress
Celebrate genuine milestones in one calm line (“All required tests passed.”). No points, streaks or badges.
