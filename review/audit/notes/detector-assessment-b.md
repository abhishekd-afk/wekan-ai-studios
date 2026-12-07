I'm updating the current step and then running the help command.



----

I'm checking whether plain `detect` writes anything into the repo, since `--before` is the flag I know creates `.impeccable/wiring`. I'll compare `git status` before and after running it to confirm.



----

Four primary findings so far: three side-tab issues and one design-system-font issue. Next I'll pin down where each one sits, then rerun the analysis with --no-design-system for an unbiased pass, and possibly with --no-config too, grouping the results by rule.



----

I'm wondering whether the many color findings in wekan.css come from the token definitions in :root, so I'll check whether design.json lists those colors. I also want to run the static pass with --no-design-system to see the raw rules without DESIGN.md, and once more with --no-config, then get to the URL scans after the extra static passes.



----

Next I'll move on to the URL scans, starting with a check on whether Puppeteer is available. If it is, I'll run it on a single URL first to confirm it works before going further.



----

I'm worried the puppeteer run might see an empty #/demo, since it starts with a fresh browser and empty localStorage, though each run gets a fresh profile so that's fine. I still need to confirm the #/demo route exists, so I'll check App.tsx for it, and then just run everything.



----

I'm checking that the URL scans really rendered the demo pages and didn't bounce to onboarding. The findings name the workspace avatar and the billing section, so the workspace did render, and the templates and projects pages look populated. Next I'll grep the source for the side-tab lines, the bounce-easing lines, the Manrope font in Stationery, and the proto-btn color.

Next I'll check the source for the remaining items: the fill-demo and trusted-source hooks, the avatar and play-disc elements, the lc-track and placeholder colour, the body background, and the projects counts. I also want to see whether the design-system colours in wekan.css are just token definitions in :root, so I'll sample a few to rule out false positives.



----

I'm checking which of these CSS classes are actually used, starting with .q-card, .pg-kpi.flag, and .page-text .hit. I also want to confirm the fonts against DESIGN.md and see whether .scan-done and .m-node are still referenced, so I'll grep for them.



----

I'm finding that the `.q-card` and `.page-text .hit` rules are unused, since neither class appears in the TSX, and `.scan-done` is dead too, so the bounce at wekan.css:1893 is dead CSS. The `.m-node .hit` rule at line 1933 and `pe-finish` at onboarding28 lines 113 and 117 are live. Next I'm checking whether the design-system color sample flags the `:root` definitions in wekan.css.

Next I'm checking the DESIGN.md color tokens and pulling sample color findings for the `:root` definitions in wekan.css.



----

The design-system findings show real drift: 427 distinct hex colours and 26 font sizes outside the ramp. I'll check the DESIGN.md type ramp to see whether 14px is on it, and grep the frontmatter for fontSize and rounded.



----

I'm noting that the ink-faint token, #998b81, comes out at 3.2:1 contrast on warm-paper, so it fails AA for body text. I'm wondering whether proto-btn's text is that same color, and I'm about to check the other low-contrast sources on the page.

I'm also listing the remaining low-contrast candidates to check: the input placeholder, a few overlay and gradient text colors, and the small project-link labels on white.



----

I'm noting that the faint gray token is used for small text in many places, which fails contrast. I also see a pattern of small uppercase labels with letter spacing. No detector rule flagged them, so I'll mention them as my own observation and count how many there are.

I'm checking the avatar gradient, the dark background behind the play button, and the reduced-motion rules around line 3447 for the logo track. I also want to see whether the marquee has a pause control and confirm the small filter links on the projects page, which use the faint gray on white.



----

The play-disc's dark-brown drop shadow is just a neutral warm-black shadow rather than a real colored glow, so this is a false positive. The dark backdrop is really the gradient scrim over the video poster. Next I want to confirm whether the gradient text classes (.opp-title em, .wordmark b, .entry) are actually applied.

I'm going through the remaining items in the audit: the cream palette is a deliberate brand choice, and the low-contrast placeholder, small-text, and faint-button cases look like real issues. The ws-avatar case is borderline, and the marquee is a real detection but already mitigated by its pause and reduced-motion controls. Next I'll grep to see whether the gradient text classes are actually in use.



----

The git status checksum has changed from 1cdb529 to c5a56f, so something modified the working tree. I need to figure out whether my detect step wrote to it or whether the parent agent or another process did. I'll check what changed.



----

I've confirmed the new audit items come from a separate visual assessment pass rather than from detect, and the .impeccable timestamps predate my runs, so I made no writes. I'll note that in the report. Next I'm compiling the results, including the top 15 design-system findings for each category, and counting the sub-12px font sizes (10px, 10.5px, 11px) to call out in the report.

I'm tallying the sub-12px font sizes from the counter, 11.5px with 49 occurrences, 11px with 30, 10.5px with 14, and 10px with 6, and checking whether 9.5px adds anything to the total.



----

The detector found 4 primary issues in source plus 1,202 advisory findings. Almost all advisories are drift from DESIGN.md's colour, type and radius scales. On the live pages, the main problem is low-contrast small text built on the `--faint` token. No file in the repo was changed. The repo's git status did change during the run, but the new files are visual-audit leftovers from another process, and every detector-config file predates my scans.

## Commands run

All commands were run from the repo root. Raw output is in `/tmp/impeccable-audit/`.

| Command | Exit | Result |
|---|---|---|
| `detect --help` | 0 | URL scanning is supported. `--viewport WxH` works. |
| `detect --list-rules --json` → `rules.json` | 0 | Rule catalogue |
| `detect --json src` → `src.json` | **2** | 1,206 findings: 4 primary, 1,202 advisory |
| `detect --json --no-design-system src` → `src-nodesign.json` | 2 | 7 findings (bounce-easing 4, side-tab 3) |
| `detect --json --no-config src` → `src-noconfig.json` | 2 | 7 findings, same as above |
| `detect --json --report-unused-ignores src` → `src-unused.json` | 2 | Same 1,206. The repo has no inline `impeccable-disable` comments. |
| `detect --json index.html` → `index.json` | 0 | `[]` |
| `detect --json --no-design-system index.html public` → `index-public.json` | 0 | `[]` |
| 10 URL scans (5 URLs × 1440x900 and 390x844) → `url-<page>-<viewport>.json` | all **2** | See the URL section below |

Nothing failed to run. The live-server and overlay commands were not used. `.impeccable/config.json` only sets hook limits, so it doesn't suppress anything.

## Static scan of `src`: count per rule

| Rule | Severity | Count |
|---|---|---|
| design-system-color | advisory | 709 |
| design-system-font-size | advisory | 396 |
| design-system-radius | advisory | 93 |
| bounce-easing | advisory | 4 |
| side-tab | warning (primary) | 3 |
| design-system-font | warning (primary) | 1 |

No source rule fired for gradients, glow, uppercase/eyebrow labels, card nesting, emoji, generic copy, touch targets or layout. These heuristics appear to need rendered HTML, not CSS or TSX.

### side-tab (3), all in `src/product/wekan.css`
- **145**, `.q-card:before`, a 6px gradient band at the top. **False positive.** It's a top band, not a side tab, and `.q-card` isn't used in any TSX file, so the CSS is dead.
- **676**, `.page-text .hit`, a 3px left inset shadow. **True positive for the pattern, but dead CSS.** No TSX uses `page-text`; `.hit` is applied to `rd-text` and `m-node` instead.
- **2248**, `.pg-kpi.flag`, a 3px amber left inset stripe. **True positive and live**: `Playground.tsx:460` adds `flag` to flagged KPI cards. It's the classic side-stripe accent, even though it carries meaning here.

### design-system-font (1)
- `src/product/Stationery.tsx:264`, `fontFamily="Manrope, Inter, …"` on the client initial in `ProductEmblem`. **True positive.** Manrope isn't declared in DESIGN.md or bundled anywhere, so it always falls back to Inter or the system font. It's harmless but undeclared.

### bounce-easing (4, advisory)
- `onboarding28.css:113`, `.pe-finish`, `cubic-bezier(.3,1.3,.5,1)`. **True positive and live** (the reveal emblem).
- `onboarding28.css:117`, the same `.pe-finish` override. **True positive and live.**
- `wekan.css:1893`, `.scan-done`, `cubic-bezier(.3,1.5,.5,1)`. **True positive for the pattern, but dead CSS**: no TSX uses `scan-done`.
- `wekan.css:1933`, `.m-node.hit`, `cubic-bezier(.3,1.4,.5,1)`. **True positive and live** (`Opportunity.tsx:220`).

### design-system-color (709 findings, 427 distinct values)
By file: `wekan.css` 524, `onboarding28.css` 82, `refinement.css` 43, `product.css` 42, `workspace28.css` 18.

First 15 (all in `onboarding28.css`): 26 `#f6ebe3`; 37 `rgba(120,90,70,.16)` and `#8b7d71`; 110 `#8b7d71`; 139 `#c8cff0`; 141 `#dfe3f7`; 142 `#9fb0ef`; 147 `#f7f8fc`; 159 `rgba(16,24,40,.4)`; 183 `#f0f2f6`; 188 `#dde1ea`; 191 `#f6f7fb`; 204 `#9aa1ad`; 219 `#9aa1ad`; 225 `#f5f6fa`. That leaves 694 more.

Lines with the most hits: `refinement.css:12` (6), `product.css:87` (4), `refinement.css:8` (4). The most frequent values are `#22a06b` (15), `#f4ebe4` (14), `#000` (10) and `#4b403a` (10).

**True positive as drift.** The samples are raw hex values in component rules rather than tokens, for example `wekan.css:3 ::selection #ffd6c7`. There are many near-duplicate warm greys.

### design-system-font-size (396 findings, 26 distinct sizes)
By file: `wekan.css` 255, `product.css` 65, `onboarding28.css` 30, `refinement.css` 23, `workspace28.css` 14, `revision.css` 9.

First 15 (all in `onboarding28.css`): 48 `clamp(36px,6.2vh,54px)`; 178 14px; 192 11px; 199 10px; 204 11px; 213 14px; 217 10px; 220 11px; 229 11.5px; 255 11px; 256 28px; 267 11.5px; 276 11.5px; 289 10px; 296 11.5px. That leaves 381 more.

**True positive.** The ramp is 60, 36, 32, 18, 17, 16, 15, 13 and 12.5px. Two things stand out:
- 14px alone accounts for 150 hits, so either the ramp is missing a step or the code has drifted.
- 100 hits are below 12px (11.5px ×49, 11px ×30, 10.5px ×14, 10px ×6, 9px ×1). That's small-text evidence, much of it on uppercase labels.

### design-system-radius (93 findings, 13 distinct values)
By file: `wekan.css` 73, `onboarding28.css` 7, `workspace28.css` 6, `refinement.css` 4, `product.css` 3.

First 15: `onboarding28.css` 188, 219 and 305 (10px); 273, 346 and 467 (14px); 300 (9px). `product.css` 303 and 306 (4px), 541 (1px). `refinement.css` 8 (5px), 45 (10px), 76 (14px), 98 (13px). `wekan.css:323` (4px). That leaves 78 more.

**True positive**, mostly 10px (25) and 14px (19) against a scale of 8, 16 and 20px. The 1–3px values on meters and markers are borderline false positives, since a tiny radius on a tick is reasonable.

## URL scans

All scans exited 2. The workspace rendered with data in each case: `ws-avatar`, the billing page and 7 template cards all appear.

| Page | 1440x900 | 390x844 |
|---|---|---|
| `#/` (intro) | 5 | 4 |
| `#/demo` | 3 | 2 |
| `#/demo/projects` | 4 | 3 |
| `#/demo/templates` | 15 | 9 |
| `#/demo/billing` | 3 | 3 |

Findings by rule, with my judgment:

- **low-contrast (warning).** All true positives:
  - **`button.proto-btn`** (all workspace pages, both viewports): `#998b81` on `#fffaf6`, 3.2:1. Source is `wekan.css:1632`, `color: var(--faint)`. This is a systemic issue: `--faint` = `#998b81` is the DESIGN.md `ink-faint` token, and about 100 rules use it for 11–13px text (`.fine`, `.crumbs`, uppercase labels and others).
  - **`a:nth-of-type(2) > small`** (projects, both viewports): `#998b81` on white, 3.3:1 (`wekan.css:2392`, `.stage-filter a small`).
  - **`button.fill-demo.topbar-fill-btn`** (intro, 1440 only): effectively `#8b8079`, 3.7:1. Source is `wekan.css:2730`: `var(--muted)` plus `opacity: .8` at 12px.
  - **Website input placeholder** (intro, both viewports): `#a8998f`, 2.8:1 (`wekan.css:2873`).
  - **`span.st-trusted-src`** (intro, both viewports): `#a3958a` at 11.5px on the orb wash, 2.5:1 (`onboarding28.css:371`). This is the "Trusted by · NitroStack customers" label.
- **low-contrast (advisory), `span.ws-avatar`** (desktop workspace pages): white 14px text on a gradient whose lightest stop gives 2.9:1 (`product.css:380`, `linear-gradient(135deg,#ff7a45,#ff4f9a,#7a6bff)`). **True positive.** It's also an off-brand rainbow gradient.
- **cream-palette (warning), `body` `rgb(255,250,246)`** (every page and viewport). **True positive, but intentional**: DESIGN.md declares `warm-paper: #fffaf6`. It's a design-direction call, not a bug.
- **marquee (warning), `.lc-track` `lc-scroll` 46s infinite** (intro, both viewports). **True positive, but mitigated**: there's a pause toggle (`Onboarding.tsx:164`), it pauses on hover, and it stops under reduced motion (`wekan.css:3447`).
- **dark-glow (warning), `span.play-disc`** (templates, 7× per viewport). **False positive.** It's a white disc with a neutral warm-black drop shadow (`wekan.css:1220`, `0 12px 30px -10px rgba(40,15,5,.5)`) over a scrim on a light video tile. It isn't a coloured glow on a dark UI.
- **straggler (advisory).** **True positives, minor**: single-word last lines in template card descriptions ("actions", "appointment", "follow-ups", "documents", "ChatGPT" at 1440) and in billing `p.fine` ("project." at 390).

## Things no rule caught, from grep

None of these have detector evidence:
- **Uppercase labels:** 43 `text-transform: uppercase` rules across the CSS files (30 in `wekan.css`), mostly 11.5–12.5px `--faint` eyebrow labels.
- **Gradients:** 86 gradient declarations.
- **Gradient text:** `background-clip: text` at `wekan.css:8`, `:194` and `:1198`. `.opp-title em` is live (`Opportunity.tsx:263`).

I'm wrapping up the report with file:line lists. Two selectors look dead: q-card:before is a top gradient band rather than a side tab and q-card isn't used in the TSX, so it's a false positive. The .page-text .hit selector doesn't match anything either, since page-text isn't used, even though .hit appears on rd-text. The inset left 3px stripe still needs to be checked against the side-tab pattern.

Next I'm checking the .pg-kpi.flag rule, which is live in Playground.tsx and puts a 3px amber left stripe on the flagged KPI card, so it's a true side-tab case even if the flag state makes it semantic. The onboarding28 reveal overshoot and the live .m-node.hit in Opportunity.tsx count as true positives too, while .scan-done in wekan.css has no TSX use and is dead. I'm also noting the Manrope reference at Stationery.tsx:264, which is never bundled or declared, so it quietly falls back to Inter or the system font.

Next I'm checking the contrast figures, which the detector reported, against the colours I read in the source. I'm also comparing the type sizes in the docs with what the code uses, since 14px shows up far more often than the ramp lists.

