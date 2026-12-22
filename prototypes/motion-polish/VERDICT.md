# Verdict: volunteer home and shift sheet (motion-polish prototype)

Judge: independent design sub-agent, 2026-12-21. Read-only; evidence from `shots/`, `frames/<X>/`, `results-<X>.json`,
the variant source, `app/DESIGN.md` and `audits/choreography.md`.

**Outcome (2026-12-21):** all five folds applied to the real page (`pages/volunteer/dashboard.tsx`, `components/journey.tsx`, the tally keyframes in `main.css`, and the home skeleton in `components/page.tsx`). The variant source now lives in `source/`; to rerun, copy it back to `app/src/renderer/src/dev/prototype/motion/` and restore the `--mode prototype` route in App.tsx (see BRIEF.md).

**About the strips.** `frames.mjs` slows only the document timeline. JS-timed motion is not slowed: CountUp and both
spring sheets (A, B). Under screenshot load each rAF tick is also clamped to 1/30 s (`lib/spring.ts`). So in the
strips the A and B sheets look slower than they run, and the figures count late. Those timings are judged from the code. The CSS
motion (every entrance, C's sheet, D's sheet open/close) reads true in the strips. The jank lines in `results-*.json`
are noise, as briefed. All four variants are clean on errors, overflow and axe.

## 1. Scores

| | Visual Hierarchy | Spacing / Alignment | Interactive Feedback | Animation Timing / Easing | Total |
|---|---|---|---|---|---|
| **A** current | **4**: clear order, and Log hours is the only filled button (Sign up drops to outline while hours are due, `A-light-1440-home`). The suggested row puts its chip, button and reasons in three places. | **4**: even 24/16 rhythm on the 760 column. The reasons line leaves "Interest 0/20" orphaned at 1440, and at 960 the chip and button crowd a 2-line reason (`A-light-960-home-end`). | **3**: the opener is only the title text (about 200×24 in a 690×70 row). The row has no hover. The focus ring hugs the title (`A-light-960-home-end`). Press scale on a text button. | **4**: the 10/8/6/4 wave 45 ms apart ends by 860 ms. The sheet is an interruptible spring, opening at damping 1 / 0.3 and closing at 0.22 with no overshoot. The page is live from the first frame of the exit (`A/sheet-close` 36 ms: focus is already back on the row). | 15 |
| **B** Paper Lift | **4**: hours and owed hours share one card. The score sits on its reasons line, with the chevron at the row end (`B-light-1440-home`). The green 36px figure competes slightly with Log hours. | **4**: the suggestion stays one line at 1440 and 960 (`B-light-960-home-end`), and at 960 two agenda rows show above the fold (`B-dark-960-home`). A wide gap opens between the label and the right-aligned tally at 1440. | **4**: the whole row is the target, with a row-level focus ring, row hover and row press (`B-light-960-home-end`). But it overrides `Button` (`clip-path: none` kills the pending morph, plus colour transitions), and 0.97 on a 690px row is a 21px shrink. | **3**: the 3-beat settle is calm (done by about 330 ms, `B/entrance` 150 ms) but drops the count-up and tally entirely. The sheet morphs from the title with a crossfade that double-exposes over the list (`B/sheet-open` 36–71 ms, `B/sheet-close` 71 ms). The exit borrows `--vt-arrive` as a spring response. | 15 |
| **C** Quiet | **3**: "Next up" lifts the next shift well, but in primary green. Today is marked by weight only (DESIGN asks for an ink ring), and Log hours plus a filled Sign up make two loud buttons (`C-light-1440-home`). | **3**: airy but long. The agenda starts at y=450 vs 391 in B, the `-mx-4` rows hang outside the column, and "Interest 0/20" is still orphaned. | **3**: press is still on the text only, and the strip hovers by fill. Focus lands on Add to calendar, and the sheet carries an Esc hint. There is no row target. | **3**: the page fades in 150 ms and the strokes grow (`C/entrance` 202–452 ms), which is honest and quiet. But the sheet is a Radix CSS keyframe: no drag, not interruptible, and no spring, against DESIGN "Things you grab". The 100 ms exit is good (`C/sheet-close` gone by 71 ms). | 12 |
| **D** Choreographed | **3**: same as A, except Sign up stays filled while hours are due (two loud buttons, `D-light-1440-home`). | **4**: same as A. | **4**: whole-row target with row hover fill and a 0.985 press. The focus ring is a translucent 3px `ring-ring/50`, which DESIGN forbids ("no translucent halos"). | **2**: the FLIP from the row uses non-uniform scale (sx ≈ 1.2, sy ≈ 0.17), so a blank white slab flashes at the row (`D/sheet-open` 35 ms) and covers the next heading on close (`D/sheet-close` 71 ms). Open and close are CSS keyframes, so they can't be caught. The seven strip cells stagger one by one, decorating a nav control (`D/entrance` 201–301 ms). The tally draws before the figure moves (`D/entrance` 100 ms). | 13 |

## 2. Verdict

**Keep A. Fold in four ideas from B and one from C/D.** No variant beats A on motion. A is the only one whose sheet is a real
interruptible spring that releases the page at once, and whose entrance is both rich and inside budget. B has the better
layout details, and those transfer cleanly. C and D lose more than they add.

### Fold 1: the whole row opens the sheet (from B and D)

**What.** On your own shifts the row, not the title text, is the target. The row hovers and presses as one object, the focus
ring wraps the row, and the chevron moves to the row's end.
**Why.** DESIGN already says the row "opens the shift sheet", but A's target is the title only, about a sixth of the row
(Fitts). B shows the result: the focus ring wraps the row on return (`B/sheet-close` 106–175 ms, `B-light-960-home-end`),
and the chevron at the row end follows the HIG disclosure convention.
**How** (`app/src/renderer/src/pages/volunteer/dashboard.tsx`):
- `<li>` (line 232): `className={cn('relative flex items-stretch overflow-hidden rounded-xl border bg-card', !rec && 'transition-transform duration-feedback ease-snappy has-[[data-opener]:hover]:border-input motion-safe:has-[[data-opener]:active:not(:focus-visible)]:scale-[0.985]', r.className)}`.
  The press uses `scale` and the entrance uses `translate`, which are separate properties, so they never fight. Border colour stays instant (no colour transition).
- The opener `<button>` (lines 246–257): add `data-opener`, and change its class to
  `'text-left hover:underline after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring'`
  (no own press scale; the row presses instead). The outline is inset because the `<li>` is `overflow-hidden`; it is still the opaque 2px `--ring`.
  Keep `aria-label={`${a.title}, shift details`}`, which the harness and e2e use. Delete the `<ChevronRight>` inside the title.
- Action column (line 298): `a.mySignup && <><SignupPill … /><ChevronRight aria-hidden className="size-4 text-text-2" /></>`.
- `DESIGN.md` → "Press feedback": add "a row that opens something presses to 0.985 (0.97 is for buttons; on a 690px row it is a 21px shrink)".
  Reduced motion: `motion-safe:` keeps it still.

### Fold 2: the match score joins its reasons (from B)

**What.** Drop the "Suggested · N%" chip from the action column, and start the muted reasons line with it. Each factor pair
never breaks inside itself.
**Why.** A orphans "Interest 0/20" on its own line at 1440 (`A-light-1440-home`) and wraps to two lines at 960, with the chip and button
crowding (`A-light-960-home-end`). B keeps the score beside the reasons that explain it, on one line at both widths
(`B-light-960-home-end`). The title column gains about 110px, and the action column is just Sign up.
**How** (`dashboard.tsx`):
- Delete the chip `<span>` (lines 286–288).
- Replace the reasons `<p>` (lines 271–281) with:
  ```tsx
  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
    <span className="font-medium text-text-2">Suggested · {rec.score}%</span>
    {' · '}{[...rec.factors].sort((x, y) => y.points / y.max - x.points / x.max)[0]?.note}
    {rec.factors.map((f) => (
      <Fragment key={f.label}>{' '}<span className="whitespace-nowrap">· {f.label} {f.points}/{f.max}</span></Fragment>
    ))}
  </p>
  ```
  The space must sit outside the nowrap span, or it is not a break point. Import `Fragment` from react.
- `DESIGN.md` → Volunteer home, Agenda: "a suggested one shows Sign up, with a muted line under it: 'Suggested · N%', the
  strongest factor's note and all three factor scores".

### Fold 3: owed hours sit inside the hours card (from B)

**What.** One card divided by a hairline: the hours line on top, then the "hours not logged" rows.
**Why.** They are one topic (owed hours feed the tally), so a common region groups them. One card instead of two removes
the 24px gap and two borders (about 40px). At 960×640, two agenda rows show above the fold instead of one and a half
(`B-dark-960-home` vs `A-dark-960-home`). Log hours stays the only filled button. The entrance also loses a beat.
**How** (`dashboard.tsx` lines 86–154):
- Wrap both in `<div {...enter(0, 10)} className={cn('divide-y rounded-2xl border bg-card px-5', enter(0, 10).className)}>`.
- Service hours `<section>`: drop its own `enter`, `rounded-2xl border bg-card px-5`, and keep `flex flex-wrap items-center gap-x-6 gap-y-3 py-4`.
- Needs-your-hours `<section>`: drop `enter` and `space-y-2`, and add `divide-y`. Each row becomes `flex items-center justify-between gap-4 py-3`
  (no border, bg or rounded). The "and N more" link gets `inline-block py-2`.
- Strip and legend: `enter(1, 8)` (was `enter(2, 6)`). Then `let n = 2` (was 3), so day headings and rows move up one beat.
  The sequence still ends under 860 ms.
- Side note, already true before this fold: `LoadingSkeleton kind="home"` in `components/page.tsx:98` still draws the
  old card grid, not the Agenda. Its comment promises matching heights, so align it when touching this.

### Fold 4: the sheet's actions never scroll away (from B)

**What.** The sheet's handle, title and close stay fixed at the top, and Add to calendar and Full details stay fixed at the bottom.
Only When/Where and Who's going scroll.
**Why.** A scrolls the whole panel (`max-h-[90vh] overflow-y-auto`). Take a 40-spot shift (4 tile rows, about 200px)
at 960×640: the sheet needs about 580px against a 576px cap, so its two actions fall below the edge. B's footer stays in
reach (`B-dark-960-sheet`). The 3-spot demo shift doesn't show the problem, so this fold is argued from the arithmetic,
not a screenshot.
**How** (`app/src/renderer/src/components/journey.tsx`, `ShiftSheet` return, lines 204–260):
- Panel div: replace `overflow-y-auto` with `flex flex-col`. Keep `max-h-[90vh] touch-pan-y` and the pointer handlers on the panel,
  so drag works exactly as now.
- Wrap `<dl>` and `<WhoIsGoing>` in `<div className="min-h-0 overflow-y-auto overscroll-contain pb-5">`. The handle and header stay outside it.
- Actions div: `flex shrink-0 flex-wrap gap-2 border-t px-6 pt-4 pb-6` (a hairline, no fill: DESIGN's depth is hairlines).
- The Tab trap (`querySelectorAll` on the panel) and `height()` keep working unchanged. No motion change.

### Fold 5: tally strokes are drawn, not faded (from C and D)

**What.** Each approved stroke grows with the pen once per login: the four uprights downward from the top, and the fifth across from
its start. The approved strokes still run one after another, with the same timing.
**Why.** The tally is the brand's "counted in" gesture, and a stroke being made reads as counting, while a fade reads as
appearing. C and D (`C/entrance` 202–452 ms, `D/entrance` 100–201 ms) make the hours feel earned in a way that A's fade
(`A/entrance` 250–450 ms) doesn't. It is still scale only, so it stays on the compositor.
**How:**
- `app/src/renderer/src/assets/main.css` lines 192–198: `@keyframes tally { from { scale: var(--tally-from, 1 0); } }`, with the comment
  "Each approved tally stroke drawn once per login: uprights grow down from the top, the fifth across from its start. Scale only."
  `--animate-tally` stays the same (420 ms `ease-snappy`).
- `journey.tsx` `draw()` (lines 371–378): add a `slash: boolean` argument, and
  `className: cn('animate-tally [transform-box:fill-box]', slash ? 'origin-bottom-left [--tally-from:0]' : 'origin-top')`.
  Keep the `step('tally', Math.min(i, 10))` delay. Call it with `false` for the uprights (line 418) and `true` for the fifth (line 431).
  The now-unused `pathLength={1}` can go.
- Reduced motion: the global rule turns the animation off, so the strokes are static. In `DESIGN.md` → "Once per login",
  change "fade in one after another" to "are drawn one after another (scale from the pen's start)".

## 3. Rejected

- **B's floating sheet that morphs from the title**: the crossfade double-exposes the sheet over the list (`B/sheet-open` 36–71 ms), and lifting it off the bottom edge weakens the "drag down" affordance.
- **B dropping the count-up and tally intro**: it removes the one moment that shows progress, for no clarity gain.
- **B's `Button` overrides** (`clip-path: none`, colour transitions): they break the pending morph and DESIGN's "colour feedback is instant".
- **B's green hours figure**: taste, and it competes with Log hours.
- **C's borderless agenda**: a longer page (`C-light-1440-home`), today with no ink ring, and a hanging `-mx-4` row; it is a style change, not a clarity gain.
- **C's Dialog sheet**: CSS keyframes with no drag and no catch, so the spring the DESIGN mandates is gone.
- **C's "Next up" in primary green**: green is for actions. A's first row already carries "starts in 6 days".
- **C's focus landing on Add to calendar, and the Esc hint**: Enter would download a file from a peek, and the hint is clutter for a standard key.
- **C and D's filled Sign up while hours are due**: two loud buttons, against "Log hours is the one loud thing".
- **D's FLIP from the row**: non-uniform scale flashes a blank slab (`D/sheet-open` 35 ms, `D/sheet-close` 71 ms) and can't be interrupted.
- **D's staggered strip cells and tightening cascade**: they decorate a navigation control and add seven beats.
- **D's per-hour stroke sync**: complex timing maths to move strokes about 100 ms; A's pen and figure already end together at about 860 ms.
- **D's translucent `ring-ring/50` focus ring**: DESIGN forbids translucent halos.
