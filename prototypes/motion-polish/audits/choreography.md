# Choreography audit: Turnout multi-element moments

Read-only audit; no source file was edited. Method: `choreograph` (cast, relate, timeline, budgets) with `animation-vocabulary` names. Budgets: sequence under 1000ms, product-UI group under about 300ms of stagger, nothing waits on an animation, reduced motion keeps opacity only, feedback at most 100ms. Timings below are **ms from the moment's trigger**. Existing tokens are in `main.css`; every new value is flagged **NEW** or **RETUNE**.

## Ranking

| # | Moment | Impact | Why |
|---|---|---|---|
| 1 | Review stack: throw and rise | Highest | The coordinator's most repeated gesture. Next card waits for the flight, buttons are dead for 260ms + reload, the "Approved" stamp is readable for about 100ms. |
| 2 | Impact entrance | High | Runs 1180ms, over budget. Stat cards (bottom) enter before the chart (top), the reverse of reading order. |
| 3 | Volunteer home entrance | High | First screen after every login. Count-up ends at 1100ms and a 25+ hour tally at 1388ms. All rises are identical (6px). |
| 4 | Shift sheet open/close | Medium | App is inert for about 450ms after dismiss, and the visible exit is about 200ms. Tiles stagger inside a moving panel. |
| 5 | Sign-up steps | Low-medium | Step slide and shared row are right. The new slot mark ticks while still hidden behind the transition. |
| 6 | Page change, list refresh | None | Correct as built. |
| 7 | Dialogs, menus, selects, tooltips | None | Correct as built; the Select has no zoom on purpose. |

---

## 1. Review stack: card leaves, next rises (Impact)

**Names:** the throw is a *swipe-to-dismiss* done by button (*Exit*, *Translate* + *Rotate*). The next card rising is a *Layout animation*.

**Cast.** Lead: the thrown card. Support: the two cards behind (each moves up one slot). Decoration: the stamp ("Approved"/"Sent back"), the "Just reviewed" row, the progress bar. Static: the panel, buttons, hint text.

**Current timeline** (`impact.tsx:293-304`, `:359-373`)

| Element | Starts | Dur | Note |
|---|---|---|---|
| Spinner on Approve | 0 | IPC | fine |
| Top card flies + fades | IPC done | 260 | `transition-[transform,opacity] duration-leave ease-snappy` |
| Cards behind | **IPC + 260 + reload** | 260 | wait for `setTimeout(leave)`, then `await waiting.reload()`, then `setLeaving(null)` |
| New back card | same | none | mounts at full opacity with no transition |
| Progress bar | after reload | 300 | fills after the next card lands, not with the throw |

**Problems**
- `impact.tsx:295-297`: sequence by timer. The flight (260) and the rise (260) run one after the other plus a reload, about 560ms+ for what should read as one gesture. They are not a sequence where order carries meaning; the rise should start with the throw.
- `:412`, `:419`, `:331`: `disabled={!!leaving}` and the key handler's `leaving` guard make Approve and Send back dead from IPC return until reload finishes (260ms + reload). That is the user waiting on an animation.
- `:372`: opacity shares `ease-snappy`. That curve is front-loaded, so the card is about 10% opaque at 100ms and the stamp (`:374-390`) is gone before it is read. The card also rotates about its centre, which looks like a flip rather than a throw.
- `:359`: `slice(0,3)` mounts the 4th card at depth 2 with no entrance. It pops under the stack.

**Proposed timeline** (all Together, one gesture, ends at 260)

| Element | Role | Starts | Dur | Motion | Relationship |
|---|---|---|---|---|---|
| Top card | Lead | 0 | `leave` 260 | translate 440px/-24px, rotate 14deg, origin bottom; opacity holds, then fades (`ease-in`) | — |
| Stamp | Decoration | 0 | rides the card | none (it is part of the card) | Carry |
| Card at depth 1, 2 | Support | 0 | `leave` 260 | move up one slot (translateY 12px steps, scale 0.05 steps) | Together with the throw |
| New depth-2 card | Decoration | 0 | `leave` 260 | opacity only (`starting:opacity-0`) | Together |
| Progress bar | Decoration | 0 | `travel` 300 | scaleX (already) | Together; `done` increments at the throw |
| "Just reviewed" row | Decoration | 0 | `travel` 300 | already `starting:` fade + 4px | unchanged |

Next card is actionable the moment the IPC returns. The thrown card is a ghost (`pointer-events-none`) until its transition ends.

**Implementation** (replace `leaving` with a list of thrown cards; thrown cards stay mounted *first* in the array so React never re-inserts their DOM node, which would cancel the transition)

```tsx
// impact.tsx, ReviewStack
const [out, setOut] = useState<{ e: HourLog; decision: Decision }[]>([]) // thrown, still flying
const list = (waiting.data ?? []).filter((e) => !out.some((o) => o.e.id === e.id)) // live cards
const top = list[0]
// total = done + list.length is unchanged: `done` and `out` move together at the throw.

const finish = async (e: HourLog, decision: Decision): Promise<void> => {
  setOut((o) => [...o, { e, decision }]) // card at the front of `cards` flips to its flying style
  setDone((n) => n + 1)
  setLog((l) => [{ e, decision }, ...l].slice(0, 5))
  await waiting.reload()
  onChange()
  refreshNavCounts()
}
// `if (!top || leaving)` guards become `if (!top)`; keep `review.pending` (it covers the IPC, so no double submit).
// Buttons: disabled={!top || review.pending}   (drop `|| !!leaving`)

const cards = [...out.map((o) => ({ ...o, depth: 0, flying: true })),
               ...list.slice(0, 3).map((e, depth) => ({ e, decision: undefined, depth, flying: false }))]
// render cards.map(({ e, decision, depth, flying }) => <article key={e.id} ...>)
```

Card styles (the only change inside the `<article>`):

```tsx
style={{
  zIndex: flying ? 20 : 10 - depth,
  transform: flying
    ? `translate(${decision === 'approved' ? 440 : -440}px, -24px) rotate(${decision === 'approved' ? 14 : -14}deg)`
    : `translateY(${depth * 12}px) scale(${1 - depth * 0.05})`,
  opacity: flying ? 0 : 1
}}
onTransitionEnd={flying ? (ev) => ev.propertyName === 'transform' && setOut((o) => o.filter((x) => x.e.id !== e.id)) : undefined}
className={cn(
  'absolute inset-0 ... transition-[transform,opacity] duration-leave',
  // transform keeps ease-snappy; opacity eases IN, so the card stays solid long enough to read the stamp
  '[transition-timing-function:var(--ease-snappy),ease-in] starting:opacity-0',
  flying && 'pointer-events-none origin-bottom'
)}
```

Notes: `flying` needs the first frame to render at rest and then flip, which holds because `out` takes over the same `key` in the same array slot (index 0) in the same commit. `origin-bottom` is applied together with the flip; at rest the transform is the identity, so nothing jumps. Reduced motion: `transition-duration` collapses to 0.01ms via the global rule, so `transitionend` still fires. Interruption: Approve three times quickly gives three ghosts flying and the next card already live; nothing queues.
**Smaller alternative (3 lines)** if the `out` refactor is too big: keep `leaving`, but compute `const d = leaving && depth > 0 ? depth - 1 : depth` and use it for `translateY/scale`, add the `ease-in` opacity and `starting:opacity-0`. The rise then runs with the throw; buttons stay gated for the flight.

---

## 2. Impact entrance (once per login)

**Names:** *Stagger* of panels; *Line drawing* (chart, via clip-path *Reveal*); *Number ticker* (count-up); bars are a *Scale in* from the left edge.

**Current timeline** (`impact.tsx:588`, `:629-685`, `:697-713`; `main.css:126`, `:336`)

| Element | Starts | Ends | Problem |
|---|---|---|---|
| Stat cards 1-3 (bottom row) | 0, 40, 80 | 320 (+900 count: 980) | arrive **before** the chart above them |
| Top row panels (stack + chart) | 120 | 360 | 120ms after the cards below |
| All-time figure count-up | 120 | **1020** | over budget |
| Chart line draw | 120 | **1020** | `--animate-draw` 900 + 120 |
| Chart point label | 900 | **1100** | `--chart-point-delay` 900 + 200 |
| Top-activity bars | 240 + 60i | **1180** (i=4) | 700ms grow |

**Cast.** Lead: the chart line and the all-time figure. Support: stat cards (rise 10/8/8), bars. Decoration: point label (fades only). Static: stack panel (it is the tool; the panel carries it), Skill gaps, Short shifts, gridlines.

**Proposed timeline** (reading order, top to bottom; every block ends under 1000)

| Element | Role | Starts | Dur | Motion | Relationship |
|---|---|---|---|---|---|
| Top row (stack + chart panels) | Lead | 0 | 240 | fade + 10px rise | carries its children |
| All-time figure | Lead | 120 | 700 | count-up | Together with the line |
| Chart line + area | Lead | 120 | 640 | clip-path draw, `ease-glide` | Overlaps the panel's rise |
| Point label | Decoration | 700 | 200 | fade only | Lands as the line arrives (about 98% drawn) |
| Stat 1 / 2 / 3 | Support | 180 / 225 / 270 | 240 | fade + 10/8/8px | Stagger 45ms (`--enter-gap`) after the top row; count-ups start with them, end by 970 |
| Bars 1..5 | Support | 240 + 60i | 480 | scaleX grow | Overlap; last ends 960 |

**Implementation**

```css
/* main.css RETUNE (3 values) */
--animate-draw: draw 640ms var(--ease-glide) 120ms backwards;   /* was 900 */
--animate-grow: grow 480ms var(--ease-snappy) backwards;        /* was 700 */
--chart-point-delay: 700ms;                                      /* was 900: the label lands with the line */
--count-up: 700ms;                                               /* was 900: ease-out quartic spends its last 200ms on the last 1% */
```

```tsx
// impact.tsx
const panels = entrance(w, 0, 10)                                 // :588  was step('figure', 3), rise 6
<CountUp ... delay={step('meter', 0)} />                          // :633  120ms, was step('figure', 3)
// stats (:666 :674 :682): delay={step('enter', 4)}, step('enter', 5), step('enter', 6)   // 180, 225, 270; was figure 0..2
```

`--count-up` also shortens the Reports and Profile count-ups, which is harmless. Reports keeps its own `step('figure', i)` delays; `--figure-start` is not touched.

---

## 3. Volunteer home entrance (once per login)

**Names:** *Stagger* of panels with *Fade in* + short *Slide in*; *Line drawing* (tally strokes); *Number ticker*.

**Current timeline** (`dashboard.tsx:30`, `:84`, `:93`, `:203-216`, `:304`; `journey.tsx:333-337`)

| Element | Starts | Ends | Note |
|---|---|---|---|
| Hours panel, "to log", strip + legend, day headings and rows | `step('enter', min(i,8))` = 0 to 360, 45ms apart | 600 | each heading and each row takes its own beat; every rise is 6px |
| Figure "10" count-up | 200 | **1100** | `step('figure', 5)` = 200, plus 900 |
| Tally strokes | 200 + 32i, i up to 24 | **908** for 10 approved, **1388** for 25+ | `min(i, 24)` |

**Problems**
- Count-up (1100) and tally (up to 1388) break the 1000ms rule. The figure and the pen finish at different times, so the figure's last digit lands alone.
- `dashboard.tsx:206` and `:216` give a day heading and its first row two beats. They read as one unit; one beat each doubles the stagger depth for no meaning.
- Uniform: same 45ms gap, same 6px, so rows move like a metronome. The Lead (hours) should travel furthest.
- `:304` the footer links rise like content; they are decoration.

**Proposed timeline**

| Element | Role | Starts | Dur | Motion | Relationship |
|---|---|---|---|---|---|
| Hours panel | Lead | 0 | 240 | fade + 10px | — |
| Figure | Lead | 120 | 700 | count-up to 820 | Together with tally |
| Tally strokes | Support | 120 + 32·min(i,10) | 420 | pen draw | Last stroke ends 860, with the figure |
| "Needs your hours" | Support | 45 | 240 | fade + 8px | Overlap |
| Strip + legend | Support | 90 | 240 | fade + 6px | Overlap |
| Day heading + its first row | Support | 135, 225, 315 (per day, shared beat) | 240 | fade + 4px | Together (one unit) |
| Later rows | Support | 45ms apart to a cap at 360 | 240 | fade + 4px | Overlap |
| Footer links | Decoration | last beat | 240 | fade only | — |

Everything ends by 860. All of it is clickable at once (`Log hours` is live at 0).

**Implementation**

```tsx
// dashboard.tsx
const enter = (i: number, rise = 4) => entrance(welcome, step('enter', Math.min(i, 8)), rise)
// :84 hours: enter(0, 10) . :121 to-log: enter(1, 8) . :149 and :183 strip + legend: enter(2, 6)
// :203  const h = enter(n)      <- heading takes the beat of its first row, no n++
// :216  const r = enter(n++)    <- first row of the day increments, later rows too
// :304  footer: className={cn(..., enter(n, 0).className)}  (rise 0 = opacity only, `--rise: 0px`)
<CountUp ... delay={step('meter', 0)} />     // :93  120ms, was step('figure', 5)
```
```tsx
// journey.tsx:337
style: { animationDelay: `${step('tally', Math.min(i, 10))}ms` }   // was min(i, 24)
```
```css
--tally-start: 120ms;   /* RETUNE, was 200: the pen starts with the figure */
/* --count-up: 700ms, see Moment 2 */
```
(The heading and its first row share `n`; sequence numbering stays inside the cap of 8.)

---

## 4. Shift sheet from the dashboard

**Names:** *Origin-aware* bottom sheet on a *Spring* (`lib/spring.ts`): *Interruptible animation*, *Swipe to dismiss*; tiles are a *Stagger* of *Scale in* items.

**Cast.** Lead: the panel (a spring rising from the bottom). Support: the scrim (opacity is slaved to the spring position, `journey.tsx:110`). Decoration: "Who's going" tiles, first sheet of the session only. Static: title, When/Where list, buttons, handle, the dimmed page.

**Current**

| Element | Starts | Ends | Note |
|---|---|---|---|
| Panel + scrim | 0 | looks home at about 300; formally rests at about 530 | critically damped, response 0.3 |
| Tiles (first sheet) | 120 + 14·min(i,10) | up to 480 | `journey.tsx:279-285`; `tile` keyframe also **rises 6px** inside a panel already travelling 500px |

**Problems**
- `journey.tsx:89-102`, `:117`: on dismiss `closing` is true and `root.inert` stays true until the spring rests (`onRest`, `|x - target| < 0.25px`). The spring is at 0.8 damping and its target is `height + 24`, so the panel leaves the screen in about 200ms and the app stays inert for roughly 450ms. A click on the next row in that window is dropped. This is the one place the app makes a user wait on an animation.
- Exit is as slow as the entrance (same 0.3 response). Exits should be shorter.
- `journey.tsx:285`: `min(i, 10)` on a 10-column grid. Row 1 is a left-to-right wave, but rows 2-4 start together at 260. That is a wave then a lump.
- Rule 1 (one entrance per container): the tile `translate` stacks a second rise on the sheet's rise.

**Proposed**

| Element | Role | Starts | Dur | Motion |
|---|---|---|---|---|
| Panel + scrim open | Lead | 0 | spring, home at about 300 | unchanged |
| Tiles, first sheet only | Decoration | 120 + 14·min(col+row, 12) = 120..288 | 220 | fade + scale 0.92 only (no translate); a diagonal wave, 168ms of stagger |
| Panel + scrim close | Lead | 0 | response 0.22 (about 200 visible) | damping 1, no overshoot; page is live from frame 0 |

**Implementation**

```tsx
// journey.tsx close(): release the page at the start of the exit, not at rest
const close = useCallback((velocity?: number) => {
  if (!spring.current || closing.current) return
  closing.current = true
  const root = document.getElementById('root')
  if (root) root.inert = false                 // the page answers clicks while the sheet leaves
  scrim.current?.classList.add('pointer-events-none')   // clicks pass the fading scrim; the panel stays grabbable
  spring.current.to(height() + 24, { velocity, damping: 1, response: 0.22, onRest: () => { ...unchanged... } })
}, [])
// a catch (onPointerDown) already sets closing=false; also re-add inert there so the modal is whole again:
//   (document.getElementById('root') as HTMLElement).inert = true; scrim.current?.classList.remove('pointer-events-none')
```
```tsx
// journey.tsx:285, tiles as a diagonal wave
style={play ? { animationDelay: `${step('tile', Math.min((i % 10) + Math.floor(i / 10), 12))}ms` } : undefined}
```
```css
@keyframes tile { from { opacity: 0; scale: 0.92; } }   /* main.css:202, drops the translate */
```
Trade-off: the sheet's own scrim stops absorbing clicks for about 200ms at the end. Intended; the click goes to the page.

---

## 5. Sign-up steps

**Names:** *Direction-aware transition* on a *View transition*; the picked row is a *Shared element transition*.

**Cast.** Lead: `<main>` (title, text, body), named `signup-<stage>`. Support: the picked row (`signup-shift-<id>`, class `shared`). Decoration: progress segments (colour transition, 200ms, `duration-change`). Static: header, Back button, brand, org line, the picked row between Plan, Goal and Account.

**Timeline today (right):** old main leaves 150ms (opacity + 8px, snappy) while the new one arrives 220ms (opacity + 16px from the right; from the left on Back, `main.css:451-472`). Both start at 0, so it is a crossfade with the exit shorter than the entrance. The picked row has its own group (260ms) and is removed from main's snapshot, so on Plan to Goal to Account it stays put while the text slides under it. That is *Carry*, done right. Progress segments fill together at 0.

**One problem.** `auth.tsx:720`: `lastClassName={... fresh && 'motion-safe:animate-tick'}`. The new slot mark ticks in at mount (0), but during a view transition the live DOM is hidden behind the snapshot until it ends (about 260ms). The accent plays unseen; the user sees a finished mark.

**Fix.** Land the accent with the row's settle (260 = `--vt-shared`):
```tsx
// auth.tsx:720
lastClassName={addMark ? cn('bg-primary', fresh && 'motion-safe:animate-tick [animation-delay:var(--vt-shared)]') : undefined}
```
Add `[animation-fill-mode:backwards]` so the mark is hidden until its delay ends. No other change: `rerank` on the shift list (`:775`) already runs leave 150, move 220, arrive 180 after 100, total 280.

---

## 6. Page changes and list refreshes: no change

Page change (`app-shell.tsx:384`): header and body fade and rise 4px together in 200ms, keyed by path, skipped when a card or login already moved (`calm`). Sidebar never animates. List refresh (`utils.ts:34`, `main.css:416-449`): only named rows move; leavers fade 150, survivors slide 220, newcomers wait 100 then drop in 180 (280 total, capped at 800). That is "the leaver stops taking space and siblings close the gap". The 800ms cap can freeze the old picture on a slow refresh; irrelevant at local-database speed.

## 7. Dialogs, menus, selects, tooltips: no change

| Surface | Enter | Exit | Origin |
|---|---|---|---|
| Dialog, AlertDialog (`dialog.tsx:42,66`, `alert-dialog.tsx:39,63`) | `change` 200, fade + zoom-95, backdrop together | `pop` 150 | centre (a modal) |
| Dropdown and submenu (`dropdown-menu.tsx:42,230`) | `pop` 150, fade + zoom-95 + 8px slide | `exit` 100, fade + zoom only | Radix transform origin (*Origin-aware*) |
| Select (`select.tsx:64`) | `pop` 150, fade + slide | `exit` 100 | `item-aligned` covers the trigger, so no zoom (popper adds it, `:66`) |
| Tooltip (`tooltip.tsx:45`) | `pop` 150; first waits 250, neighbours instant | `exit` 100 | trigger |

No stagger on any item list. Enter is longer than exit everywhere. The hand-built ShiftSheet (Moment 4) is the only surface that blocks during its exit.

## Part 2: what deliberately does not move

1. Review-stack panel, buttons and hint: the cards are the motion; Approve must not shift under the pointer.
2. Skill gaps and Short shifts panels on Impact: one entrance per container; only the Top activities bars animate.
3. Shift-sheet text and buttons: the panel carries them.
4. A day heading as its own beat: it shares one with its first row.
5. Menu, select and tooltip items, list rows after load, sidebar selection: high frequency.

## Part 3: feel check (cannot be judged from code)

- Stack: Approve on a stack of 3, frame by frame. The stamp should read for about 150ms, card 2 should lift while card 1 is still crossing, the new back card should fade in. Then press the right arrow three times fast: three ghosts, no queue.
- Home and Impact, first 900ms: the figure should land with the last tally stroke (about 860) and with the chart line (about 760-820). If 700ms feels rushed, `--count-up` can go to 800 and stay in budget.
- Home rises 10/8/6/4 should read as a wave. If the 10px lead jumps at 960px wide, use 8.
- Sheet: dismiss, then click the next row at once; it must register. Flick it, then catch it mid-flight; it must still be grabbable.
- Sign-up Plan step: the new slot mark should tick as the row settles. Check the first frame after the transition for a finished mark.
- Tiles: first sheet with 20+ spots should read as one diagonal sweep.

## Token proposals

| Token | Now | Proposed | Why |
|---|---|---|---|
| `--count-up` | 900 | 700 | counts end inside budget, with the line and pen |
| `--animate-draw` | 900 | 640 | Impact line ends at 760 |
| `--animate-grow` | 700 | 480 | last bar ends 960 |
| `--chart-point-delay` | 900 | 700 | label lands with the line |
| `--tally-start` | 200 | 120 | pen starts with the figure |
| `tile` keyframe | opacity, 6px rise, scale | opacity, scale | the sheet already travels |

No new tokens.
