# WeKan AI Studios — Visual Layer Quantitative Audit (Read-Only)

**Scope:** `src/product/*.css` (6 files), `src/main.tsx` import order, `src/product/*.{tsx,ts}` UI layer. **Spec reference:** [DESIGN.md](DESIGN.md). **No files modified.**

---

## CSS load order (verified)

```4:9:src/main.tsx
import './product/product.css';
import './product/wekan.css';
import './product/refinement.css';
import './product/onboarding28.css';
import './product/workspace28.css';
import './product/revision.css';
```

| Order | File | Lines (approx.) |
|------:|------|----------------:|
| 1 | `src/product/product.css` | — |
| 2 | `src/product/wekan.css` | **3,834** |
| 3 | `src/product/refinement.css` | — |
| 4 | `src/product/onboarding28.css` | — |
| 5 | `src/product/workspace28.css` | — |
| 6 | `src/product/revision.css` | — |

Token definitions for motion appear in layered blocks, e.g. `--t-fast/--t/--t-slow` at `wekan.css:1088` and onboarding scale `--m-micro/--m-reveal/--m-shared/--m-layout/--m-stagger` at `wekan.css:2844`; ember tokens at `wekan.css:1149-1151`.

---

## 1. Typography tokens (CSS)

### 1.1 `font-size` — distinct values & occurrences

| Metric | Value |
|--------|------:|
| Distinct `font-size` values (all 6 CSS files) | **99** |
| Total `font-size` declarations | **1,173** |
| Declarations at DESIGN scale (60, 32, 36, 17, 18, 15, 16, 13, 12.5 px) | **~573** |
| Declarations at other px sizes | **~527** |
| `clamp(...)` / responsive display sizes | **62** |
| Via `var(` | **1** |

**Top occurrences (file-agnostic totals):**

| Value | Count | On DESIGN scale? |
|-------|------:|:----------------:|
| `14px` | 164 | No |
| `13px` | 139 | No (label is 13 — often used for UI chrome, but count includes non-label uses) |
| `12.5px` | 136 | Yes (mono) |
| `12px` | 121 | No (spec mono is 12.5) |
| `13.5px` | 92 | No |
| `15px` | 83 | Yes (body) |
| `14.5px` | 58 | No |
| `11.5px` | 50 | No |
| `16px` | 42 | Yes (button) |
| `17px` | 33 | Yes (title) |
| `18px` | 16 | Yes (lead) |
| `22px`–`44px`, half-steps (`10.5px`, `15.5px`, `16.5px`, `18.5px`) | many | No |
| `clamp(44px,5.4vw,60px)` etc. | 2+ each | Display **60** via clamp (acceptable pattern) |

**Off-scale highlights:** Half-pixel ladder (`13.5px`, `14.5px`, `11.5px`, …) is the dominant drift pattern; `14px` is the single most frequent size (164×), despite no explicit 14 in DESIGN scale (closest: label 13, button 16).

### 1.2 `font-weight`

| Value | Count | DESIGN? |
|-------|------:|:-------:|
| `600` | 163 | Yes |
| **`650`** | **103** | **No** |
| `550` | 42 | No |
| `500` | 38 | No |
| `700` | 32 | No |
| `400` | 14 | Yes |
| `760` | 14 | Yes |
| `750`, `780`, `720`, `800`, `740`, `730`, `560`, `450` | 1–10 each | No |
| `620`, `680` | 4 each | Yes |

### 1.3 `line-height`

| Value | Count | Notes |
|-------|------:|-------|
| `1.5` | 28 | Spec body lh |
| `1.45`, `1.4`, `1.35`, `1.3`, `1.25`, `1.2`, … | 4–27 each | Off-scale fractional ladder |
| `1`, `2`, `10px`, `.98` | 1–5 | Outliers |

### 1.4 `letter-spacing`

| Value | Count | Typical use |
|-------|------:|-------------|
| `-.02em` | 37 | Headlines / tight UI |
| `-.01em` … `-.045em` | 10–21 each | Negative tracking |
| **`0.04em`–`0.1em`** | **9–15 each** | **Uppercase eyebrows** (see §6) |
| `0` | 16 | — |

---

## 2. Color — hard-coded vs tokens; `--cta` / ember misuse

### 2.1 Hard-coded `#` / `rgb()` (not excluding lines that also use `var()`)

| File | Occurrence count |
|------|----------------:|
| `wekan.css` | **1,262** |
| `onboarding28.css` | 157 |
| `product.css` | 121 |
| `refinement.css` | 51 |
| `workspace28.css` | 38 |
| `revision.css` | 8 |
| **Total** | **1,637** |

**Most frequent hex (all files):** `#fff` (354), then greens/oranges for status UI (`#22a06b`, `#157a43`, …), warm neutrals (`#f4ebe4`, `#4b403a`, `#5b4f47`), `#ff6a3d`, `#cf3f14` family literals mixed with `var(--cta)`.

**Frequent off-token colours (not in DESIGN palette):** `#22a06b` (19), `#f4ebe4` (17), `#157a43` (11), `#4b403a` (11), `#e0603a` (9), `#d1432a` (8), `#ff6a3d` (6), etc.

### 2.2 `var(--cta)` usage (ember as accent)

| File | `var(--cta)` matches |
|------|---------------------:|
| `wekan.css` | 87 |
| `revision.css` | 10 |
| `workspace28.css` | 9 |
| **Other** | 0 direct |

**~101 rule bodies** use `--cta` / `--accent` outside `.btn-primary` (automation counted non-`.btn-primary` selectors). Categories with **file:line** evidence:

| Category | Example selector | File:line | Property |
|----------|------------------|-----------|----------|
| **Global focus ring** | `:where(a, button, input, …):focus-visible` | `wekan.css:1168` | `outline: 2px solid var(--cta)` |
| **Input focus** | `.input-field input:focus`, `.field input:focus-visible` | `wekan.css:1175`, `1252` | `border-color`, ring |
| **Progress / steps** | `.topbar-slot .progress .done .dot` | `wekan.css:1382-1383` | `background`, `border`, inset ring |
| | `.proc-steps li.done>span`, `li.on>span` | `wekan.css:1429-1431` | border/background |
| | `.q-steps i.now` | `wekan.css:1910` | `background` |
| | `.rp-dots i.on` | `wekan.css:2354` | `background` |
| | `.xp-acts li.done i`, `li.on i` | `wekan.css:3230-3232` | background + ring |
| **Icons / SVG** | `.problem-card .change svg`, `.wq-head>span svg`, `.method svg` | `wekan.css:1489`, `1591`, `1668` | `color` |
| | `.a-edges .pulse` | `wekan.css:2108` | `fill` |
| | `.discover .gains svg`, `.p27-group.inferred h2 svg` | `wekan.css:2653`, `3534` | `color` |
| **Badges / chips** | `.wq-head em` | `wekan.css:1592` | `background: var(--cta-soft)` + accent ink |
| | `.st-fav`, `.st-f-ico` | `wekan.css:2948`, `2953` | `color: var(--cta)` |
| **Links / nav (not primary CTA)** | `.versions li > a[aria-current=page]` | `wekan.css:3646` | `color: var(--cta)` |
| | `.st-opt.more` | `wekan.css:3550` | `color` |
| | `.showcase-link b`, `:hover` | `wekan.css:1860`, `1862` | color/border |
| | `.rv31-trail li.here a` | `revision.css:116` | `color` |
| **Selection / toggles** | `.q-option[aria-checked=true]` (multiple layers) | `wekan.css:1447`, `1689`, `1919-1921` | border, check fill, **gradient fill** |
| | `.assist-opt.on`, `.method.on` | `wekan.css:1527-1530`, `1671` | border/background |
| | `.canvas-tools button[aria-pressed=true]` | `wekan.css:1278` | soft fill + `color` |
| **Secondary “run” control** | `.btn-run` | `wekan.css:2172` | full ember button (not `.btn-primary`) |
| **Play / media** | `.play-disc`, `.pgx-play` | `wekan.css:1220`, `2614` | icon/play control filled with `--cta` |
| **Text emphasis** | `.q-card h1 .q-em`, `.reveal h1 em` | `wekan.css:1914`, `2636` | `color` |
| **Charts / accent-color** | `.pg-range input`, `.check-row input` | `wekan.css:2235`, `3661` | `accent-color: var(--cta)` |
| **Large surface tint** | `.applying` | `wekan.css:1740` | `radial-gradient(… var(--cta) …)` |
| **Workspace** | `.sol28-pick .st-opt.more`, `.sol28 .p27-combo > svg` | `workspace28.css:119-120`, `150` | color |
| **Revision** | `.rv30-steps li.now > span` | `revision.css:12` | step dot fill |

ember is functioning as a **system accent**, not **primary-action-only**.

---

## 3. Motion

### 3.1 Durations on `transition` / `animation` properties (top)

| Duration | Count | >450ms? |
|----------|------:|:-------:|
| `2s` | 41 | Yes |
| `15s` | 29 | Yes |
| `12s` | 10 | Yes |
| `260ms` | 10 | No |
| `25s`, `5s`, `1.4s`, `240ms`, `420ms`, `220ms`, `45s`, … | 4–9 | Mixed |
| `150ms`, `200ms`, `300ms` (via vars) | scattered | Spec-aligned when using `--t-*` / `--m-*` |

**>450ms on transition/animation declarations:** includes decorative loops (`15s`, `25s`, `45s`, `2100ms`, `5200ms`, etc.) — mostly illustration/onboarding, not micro-interactions.

### 3.2 Easing overshoot (`cubic-bezier` with control points **>1**)

| Easing | File | Count |
|--------|------|------:|
| `cubic-bezier(.3, 1.3, .5, 1)` | `onboarding28.css` | 2 |
| `cubic-bezier(.3, 1.5, .5, 1)` | `wekan.css` | 1 |
| `cubic-bezier(.3, 1.4, .5, 1)` | `wekan.css` | 1 |

### 3.3 `@keyframes` inventory

| File | `@keyframes` blocks |
|------|--------------------:|
| `wekan.css` | 59 |
| `onboarding28.css` | 26 |
| `refinement.css` | 12 |
| `product.css` | 2 |
| `workspace28.css` | 1 |
| **~100 unique names** (3 names duplicated across files: `blk-hit`, `shard-in`, `flow`) |

**Layout-property animation (flagged):**

| Keyframe | File:line | Animated property |
|----------|-----------|-------------------|
| `scan` | `wekan.css:675` | **`top`** (`to { top: 100%; }`) |
| `beam` | `wekan.css:1421` | **`top`** (beam sweep) |

Most other keyframes use `transform`, `opacity`, `box-shadow`, `background`, `stroke-dashoffset`, etc.

### 3.4 `prefers-reduced-motion`

| Metric | Value |
|--------|------:|
| `@media (prefers-reduced-motion: reduce)` blocks | **21** (all 6 CSS files) |
| String references `prefers-reduced-motion` | **21** |

**Global near-kill (one place):**

```1141:1143:src/product/wekan.css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
```

**Additional scoped blocks** (examples): `wekan.css:668-670`, `782-784`, `2570-2572`, `3440+`, `3831-3833`; `onboarding28.css:130`, `366-367`, `431`, `488`; `workspace28.css:107-108`, `173`, `303-304`; `refinement.css:201`; `revision.css:101`. Later layers add **component-specific** `animation: none !important` rules that supplement (not replace) the universal block.

---

## 4. Breakpoints & containers

### 4.1 `@media` (distinct conditions × count)

| Query | Count |
|-------|------:|
| `(prefers-reduced-motion: reduce)` | 21 |
| `(max-width: 880px)` | 14 |
| `(max-width: 960px)` | 8 |
| `(max-width: 600px)` | 8 |
| `(max-width: 760px)` | 6 |
| `(max-width: 640px)` | 6 |
| `(max-width: 520px)` | 5 |
| `(max-width: 900px)` | 4 |
| `(max-width: 720px)` | 4 |
| `(max-width: 1100px)` | 4 |
| `(min-width: 881px)` | 3 |
| Height combos `(max-height: 780px) and (min-width: …)` | 1–3 each |
| `(max-width: 860px)` (revision) | 1 |
| …plus single-use widths 700, 800, 1080, 1180, etc. | 1 each |

### 4.2 `@container`

| Query | File:line |
|-------|-----------|
| `@container cs (max-width: 900px)` | `onboarding28.css:156` |
| `@container cs (max-width: 480px)` | `onboarding28.css:164` |

---

## 5. Radius, shadow, stacking

### 5.1 `border-radius` — **41** distinct values

| Value | Count | DESIGN token? |
|-------|------:|:-------------:|
| `999px` | 123 | 999 ✓ |
| `50%` | 98 | circle |
| `var(--r-md/sm/control/xl/lg/container)`, `var(--radius)` | 50–46 each | ✓ |
| **`10px`** | **24** | No (between 8 and 12) |
| **`12px`** | **20** | ✓ |
| `8px` | 17 | ✓ |
| **`14px`** | **16** | No |
| `16px`, `20px`, `18px` | 3–8 | 16/18/20 ✓ |
| `22px`, `9px`, `6px`, `2px`, compound corners | few | Mixed |

### 5.2 `box-shadow` — **186** distinct values

Top: `none` (37), `0 0 0 4px var(--cta-ring)` (14), `var(--shadow-soft)` (13), `0 0 0 3px var(--cta-ring)` (11).

### 5.3 `z-index` — **15** distinct values

| Value | Count |
|-------|------:|
| `1` | 15 |
| `2` | 7 |
| `-1`, `-2` | 5 |
| `20`, `30`, `40`, `60`, `69`, `70`, `100` | 1–3 |

---

## 6. Sentence case & eyebrows

### 6.1 `text-transform: uppercase` — **43** occurrences

| File | Count |
|------|------:|
| `wekan.css` | 30 |
| `onboarding28.css` | 7 |
| `product.css` | 4 |
| `revision.css` | 1 |
| `refinement.css` | 1 |

**Representative selectors (file:line):**

- `product.css:216` — `.opp-grid h3, .facts-grid h3`
- `product.css:420` — `.client-facts h3`
- `product.css:458` — `.rail-card h3`
- `product.css:495` — `.test-group h3`
- `wekan.css:53` — `.floater small`
- `wekan.css:127` — `.found-card small`
- `wekan.css:240` — `.problem-grid h3`
- `wekan.css:310` — `.inspector dt`
- `wekan.css:940` — `.section-title`
- `wekan.css:1730` — `.ev-title`
- `onboarding28.css:405` — `.xp-eyebrow`
- `onboarding28.css:460` — `.tx31-label`
- `revision.css:39` — `.rv30-chips small`
- `refinement.css:87` — `.xp-context .xp-client-name`

### 6.2 Eyebrow pattern (`letter-spacing` + small type)

**~200+ `letter-spacing` declarations**; **43** co-locate with `uppercase`. Positive tracking (`.04em`–`.1em`) clusters on the selectors above — direct conflict with DESIGN “sentence case everywhere / no uppercase labels.”

---

## 7. Gradients & blur

### 7.1 Gradients — **86** total

| File | Total | On button-like control | Large / scenic surface | Other |
|------|------:|-----------------------:|-----------------------:|------:|
| `wekan.css` | 72 | 6 | 28 | 38 |
| `product.css` | 7 | 0 | 3 | 4 |
| `refinement.css` | 4 | 0 | 0 | 4 |
| `onboarding28.css` | 3 | 0 | 0 | 3 |

**No `linear-gradient` on `.btn-primary` rules** (grep clean).

**Gradients on interactive controls (spec: no gradient on buttons):**

| Selector | File:line |
|----------|-----------|
| `.method.on` | `wekan.css:1671` |
| `.q-option[aria-checked=true], .q-option.custom.on` | `wekan.css:1919` |

**Large-surface examples:**

| Selector | File:line | Notes |
|----------|-----------|-------|
| `.entry-bg` | `wekan.css:38` (+ `1180` radial) | Hero/onboarding |
| `.applying` | `wekan.css:1740` | Full-stage panel |
| `.browser-body`, `.canvas-stage`, `.opp-card`, `.inferred` | `wekan.css:96`, `273`, `204`, `245` | Cards / previews |
| `.video-play` overlay | `wekan.css:1218` | Large hit target |

### 7.2 `backdrop-filter` / blur — **35** usages

Examples: `product.css:82` (`.topbar`), `product.css:166` (`.dialog::backdrop`), `wekan.css:48-52` (`.entry-box`, `.floater`), `wekan.css:1099` / `workspace28.css:311` (`.step-dock`), `onboarding28.css:384` (`.xp-intro-veil`), `wekan.css:2306` (`dialog.xo::backdrop`).

---

## 8. Specificity & layering drift

### 8.1 `!important` per file

| File | Count |
|------|------:|
| `wekan.css` | 16 |
| `product.css` | 9 |
| `workspace28.css` | 8 |
| `onboarding28.css` | 6 |
| `refinement.css` | 2 |
| `revision.css` | 0 |
| **Total** | **41** |

### 8.2 Selectors defined in **multiple** CSS files (≥2 files, rule blocks)

| Selector | Files (count) |
|----------|----------------|
| `.btn-primary` | **5** — `product.css`, `wekan.css`, `refinement.css`, `onboarding28.css`, `workspace28.css` |
| `.btn-ghost` | **4** |
| `.st-preview` | **4** |
| `.btn-link` | **3** |
| `.sidebar`, `.sidebar nav a` | **3** each |
| `.step-dock`, `.step-dock-inner` | **2** |
| `.dialog`, `.dialog-inner` | **2** |
| `.topbar`, `.p27-hl`, `.segmented`, `.onboarding`, `.content.wide` | **2** |

**Evidence of cascade drift:** `.btn-primary` is re-authored in five layers after `wekan.css:1157-1165` baseline; `workspace28.css` and `onboarding28.css` add motion/width overrides (e.g. dock rules at `wekan.css:1135-1139` vs `workspace28.css:311`).

---

## 9. Orphaned CSS sample (`wekan.css`)

| Metric | Value |
|--------|------:|
| Unique class tokens parsed in `wekan.css` | **~1,172** |
| Sample size (evenly spaced) | **30** |
| **Unused in `src/product/*.{ts,tsx}`** | **10 (33%)** |

| Class | Used? |
|-------|:-----:|
| `q-lead`, `sec-num`, `proc-note`, `profit-split`, `fr-input`, `see-more`, `rule-grid`, `phase-compare`, `t-select`, `prop-sum` | **No** |
| `wordmark`, `inspector-head`, `step-dock-note`, `xp-foot`, `p27-sub`, … | Yes |

---

## 10. TSX UI layer (`src/product/*.tsx`)

### 10.1 Lucide

| Metric | Value |
|--------|------:|
| Files importing `lucide-react` | **27** (of 28 `.tsx`; `Brand.tsx` has 0) |
| **Total named icon imports** | **291** |
| `size={n}` usages (all files) | **463** |
| Sizes **14–18px** (in spec) | **345 (74%)** |
| Sizes **outside 14–18** | **118 (26%)** |

**Distinct `size={}` values:** `10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28` — outliers: `10×4`, `11×12`, `12×23`, `13×59`, `20×10`, `22×4`, etc.

**Top importers:** `Experience.tsx` 25, `Workspace.tsx` 24, `Onboarding.tsx` 23, `Discover.tsx` 19, `Sell.tsx` 19, `Diagram.tsx` 19.

### 10.2 Accessibility attributes (`.tsx` counts)

| Attribute | Approx. count |
|-----------|--------------:|
| `aria-label` | **204** |
| `role=` | **128** |
| `aria-live` | **23** |

### 10.3 Click targets

| Pattern | Count |
|---------|------:|
| `<button` | **327** |
| `<div|span|…>…onClick` | **0** |
| `role="button"` (non-button) | **1** — `Opportunity.tsx:231` (`<span role="button" … className="info-btn">`) |
| Custom `RunButton` with `onClick` | **5** — `Playground.tsx` (likely renders `<button>` internally) |

### 10.4 Copy hygiene

| Check | Result |
|-------|--------|
| Marketing terms (`seamless`, `powerful`, `unlock`, `supercharge`, `magic`, `AI-powered`, `effortless`, `revolutionize`, `leverage`) in `src/product/*.{ts,tsx}` | **0** |
| ALL CAPS UI strings | **4** — `Playground.tsx` sample IDs `'OPS-99'`, `'OPS-12'` |
| Emoji in UI strings | **3 files** — `Replay.tsx` (`✓`, `✕`), `Workspace.tsx` (`✓`) |

---

## 11. `src/product/ui.tsx` exports

`Headline` lives in **`Project.tsx:181-183`**, not `ui.tsx`.

| Export | One-line description |
|--------|----------------------|
| `Field` | Labelled form field wrapper with optional hint and `role="alert"` error. |
| `Toggle` | Boolean switch row with optional locked state. |
| `Segmented` | `role="radiogroup"` single-choice button group. |
| `Disclosure` | Styled `<details>` with chevron. |
| `Status` | Tone-coded status pill (`ok` / `warn` / `bad` / `idle` / `info`). |
| `Money` | Currency/value span with optional positive/negative tone. |
| `Dialog` | Modal `<dialog>` with focus return and optional close control. |
| `useFlash` | Hook for timed status message state (~3.2s default). |
| `Flash` | `role="status"` / `aria-live="polite` toast line. |
| `NumberInput` | Prefixed/suffixed decimal input with blur normalize. |
| `FillDemo` | Top-bar-safe “fill sample data” control (never submits). |
| `useUiPref` | `localStorage` UI preference hook (`wekan-ui:*`). |
| `useMedia` | `matchMedia` subscription hook. |
| `reduceMotion` | Sync check for `prefers-reduced-motion: reduce`. |
| `Dock` | Portalled fixed “next step” footer (`role="region"`). |
| `TopbarSlot` | Portal into `#topbar-slot`. |
| `TopbarFill` | Portal `FillDemo` into `#topbar-fill`. |

**Related (not in `ui.tsx`):** `Headline` — project page outcome header (`Project.tsx:181`).

---

## Executive summary (audit verdict)

| Area | Alignment with DESIGN.md | Severity |
|------|--------------------------|----------|
| Typography scale | Heavy use of **14px** and **half-steps**; weights **650/550/500** dominate | High |
| Ember / `--cta` | Widespread accent (focus, progress, icons, links, selects) | High |
| Sentence case | **43** uppercase labels | High |
| Motion tokens | `--t-*` / `--m-*` present; many long decorative durations | Medium |
| Gradients | None on `.btn-primary`; yes on **options** + large scenic surfaces | Medium |
| Layering | **5-file** `.btn-primary` overrides; **41** `!important` | Medium |
| a11y / Lucide | Strong button + ARIA usage; **26%** icon sizes outside 14–18px | Low–Medium |
| Copy | No banned marketing terms; minor emoji / demo ALL CAPS | Low |

This report is strictly quantitative with sampled orphan CSS; a full class-level dead-CSS pass would require build-time analysis (e.g. PurgeCSS against routed components).