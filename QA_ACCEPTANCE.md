# Acceptance — guided journey overhaul (2026-11-26)

Run against the dev server. **PASS** `npm run build` (typecheck + Vite build) · **PASS** `npm test` 21/21 domain tests · **PASS** `npm run test:browser` 12/12 Chrome journeys (screenshots in `review/after/`).

## Browser journeys (automated, real Chrome)
| Journey | Result |
| --- | --- |
| Launcher, Overview (one next step), account menu → sign out → sign in | PASS |
| Add clients: second "Fill demo data" gives a different business; duplicates blocked; no opportunity forced | PASS |
| Full journey on a fresh client: Discovery → Solution → Scope (self feasibility review) → Agreement (share, yes, create, mark sent, record signature) → Build → Launch (failed test, client sign-off, failed deploy + retry, check, go live) → Maintain; refresh mid-discovery resumes the same step; ≤1 primary button asserted on every screen | PASS |
| Scope change after confirmation flips Solution to Needs attention ("This changes your pricing") | PASS |
| Client asks for changes → guidance step, stage needs attention | PASS |
| Help sheet: grounded answer; developer consultation request; simulated reply | PASS |
| Live client: issue playbook resolves; justified expansion starts a separate opportunity; live solution unchanged | PASS |
| Templates: 4 classifications, platform filter, "Use for a client" lands in Solution stage | PASS |
| Mobile 390px: no horizontal scroll on Overview, client hub, pricing, templates | PASS |
| Client view contains no profit/margin/cost/hourly figures | PASS |

## Domain tests (selected)
Reference case $1,500 → $4,000 = $2,500 / 62.5% · discovery not final until confirmed and reopens on edit · scope change reopens confirmed solution, agreement blocked · two opportunities for one client progress independently · slides never contain economics · feasibility gate resumes agreement · re-acceptance after accepted-price change · duplicate clients blocked.

## Checked manually in the browser pane
Visual hierarchy at 1440px and 375px across all stages; keyboard: option cards, answers and action bar are buttons reachable by Tab, Enter selects; a "Skip to content" control bypasses the journey map; reduced-motion disables confetti and transitions (CSS media query).

## NOT TESTED / limits
- No screen-reader pass and no automated contrast audit.
- Persona simulations by independent agents were **not** rerun after this overhaul (the earlier persona results applied to the previous UI).
- Admin portal and Settings were not redesigned in the new visual language beyond shared tokens.
- Assistant answers are rule-based over the opportunity's data; consultation, implementation quotes, client access, tests and deployment remain labelled simulations.
