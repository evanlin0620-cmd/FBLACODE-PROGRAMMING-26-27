# Turnout motion audit

**Hold release on motion.** Working tree at `5a40a81` plus local edits. Static review of the Electron renderer, installed dependency styles and an existing CSS build. No live frame trace. Paths start in `app/`. In the inventory, prepend `src/renderer/src/` for renderer files, expand `ui/` to `components/ui/`, and read CSS line numbers against `assets/main.css`. Repeated instances share a row.

- **Timing and easing 3/5** (target 4). The 100 ms feedback default, 150/100 ms anchored menus, snappy entrances and interruptible sheet are coherent. The 800 ms snapshot hold plus 100 + 180 ms arrival can consume 1,080 ms before overhead. Reports inherits a 400 ms pointer chase. Arrow approval waits 260 ms before even requesting the next record.
- **Interactive feedback 3/5** (target 4). Good visible focus baseline (CSS 374), pointer-only press intent, contextual skeletons, labelled busy buttons and immediate adjacent tooltips. The persistent scale under reduced motion, delayed toast focus/hover, chart lag and inconsistent press cues on custom controls keep it below target.
- All four assertions in `tests/unit/motion-timing.test.ts` passed against current files in a read-only, in-memory harness. They check declarations independently, miss vendor defaults and cannot detect interpolated geometry or a moving end state. Proposed edits are unimplemented. The stricter exit gate supersedes the documented grid, wipe and near-zero-duration exceptions.

## Inventory

Frequency estimates use **F** for repeated work, **O** for occasional actions and **R** for first-run or login. O in the properties column means opacity, T means transform. Times in ms. S = `--ease-snappy`, G = `--ease-glide`, D = Tailwind default cubic-bezier(.4,0,.2,1). Feedback 100, exit 100, pop 150, change 200, leave 260 and travel 300 are `--transition-duration-*`. Named keyframes use their matching `--animate-*` tokens. CSS 114–116 and 297–338 define the curves and timings. JS reads them through `lib/motion.ts:6,18`, with missing starts for enter and figure resolving to zero. References in the verdict point to replacements below.

|Source and CSS line|Frequency and effect|Interpolated properties|Timing / easing|Verdict|Severity|
|---|---|---|---|---|---|
|pages/admin/activities.tsx:385–389|O More options|grid-template-rows, O|change S|fix 1|high|
|App.tsx:199, ui/sonner.tsx:12, sonner/dist/styles.css:51,89,297–342|F toast stack, expand, dismiss|T, O, height, box-shadow|400 ease, shadow 200, rear exit 500/200|fix 2|high|
|components/activity.tsx:25,49,217,228, pages/volunteer/activity-detail.tsx:38, CSS 416,428|F card band h-16 → h-24|UA group width, height, T, image O|vt-shared 260 S|fix 3|high|
|lib/utils.ts:34–40, components/activity.tsx:121,145,215, pages/volunteer/hours.tsx:187,221, pages/auth.tsx:695,775,924|F refresh, rerank, picked shift|UA group T, size if changed, image O|cap 800 + vt-move 220 G or vt-shared 260 S|fix 3|high|
|assets/main.css:392–408, ui/button.tsx:8, pages/auth.tsx:221,236, pages/volunteer/dashboard.tsx:164, pages/volunteer/profile.tsx:194,243|F reduced presses and role arrow|scale .97, translate still applied|.01 override|fix 4|high|
|ui/button.tsx:47,87–91, ui/alert-dialog.tsx:165|F sending, restore|clip-path, color, background-color, border-color, box-shadow, T, scale|change / feedback S|fix 5|high|
|pages/admin/impact.tsx:293–311,330,367–388,502|F review, stamp rides card, stack advances|T, O|leave S plus JS wait|fix 6|medium|
|pages/admin/reports.tsx:386–394, recharts/es6/component/Tooltip.js:41–48|F tooltip follows bars, Bar itself disabled|T|400 ease, auto reduced|remove 6|medium|
|components/app-shell.tsx:181,210,384, CSS 124,149|F route including ? shortcut|O, translate 4px|page 200 S|fix 6|medium|
|pages/volunteer/dashboard.tsx:72–76,160|F agenda jump|scroll position|native smooth, reduced auto|remove 6|medium|
|components/count-up.tsx:22–49, pages/volunteer/dashboard.tsx:93, pages/admin/impact.tsx:56,629,666–682, pages/admin/reports.tsx:342, pages/volunteer/profile.tsx:145|R/F totals, Reports and Profile replay on mount|rAF text replacement, glyph paint and possible reflow|count-up 900 quartic + figure-gap 40 × i|remove 7|medium|
|components/count-up.tsx:63–98, components/app-shell.tsx:252, CSS 210–222|F changed digits|translate ±100%, outgoing O|roll-in/out 240 S|keep with 4|low|
|ui/button.tsx:8–21|F hover, focus, active|color, background-color, border-color, box-shadow, T, scale|feedback S|fix 5|medium|
|ui/input.tsx:10, ui/textarea.tsx:9, ui/select.tsx:39, ui/checkbox.tsx:14|F field focus and errors|color, box-shadow, checkbox shadow only|feedback D|fix 8|medium|
|ui/tabs.tsx:64–67|F switch, hover, focus, optional underline|color, background-color, border-color, box-shadow, after O|feedback D|fix 8|medium|
|components/app-shell.tsx:156,246,307|F nav and account hover, current row opts out|background-color, color|feedback D|fix 8|medium|
|components/activity.tsx:214, ui/table.tsx:59, pages/admin/reports.tsx:117|F card edge, table and ledger hover|border-color or background-color|feedback D|fix 8|medium|
|pages/auth.tsx:221,236,568|O demo role, arrow, sign-up choices|background-color, border-color, color, scale, translate|feedback S|fix 4,8|medium|
|pages/volunteer/dashboard.tsx:162–164, pages/volunteer/profile.tsx:194,243|F day, interest, skill press and selection|scale, border-color, profile background-color and color|feedback S|fix 4,8|medium|
|pages/volunteer/profile.tsx:202–212|O type mark and check|grayscale filter, O|feedback D|fix 8|low|
|pages/auth.tsx:1020|O stage progress|background-color|change D|fix 8|low|
|components/app-shell.tsx:277, pages/volunteer/hours.tsx:220, CSS 224–229|O fresh shift or log wash|background-color|flash 1600 G|fix 9|medium|
|pages/admin/impact.tsx:105, CSS 126,155|R chart sweep|clip-path|draw 900 G + 120|fix 10|medium|
|pages/volunteer/certificate.tsx:47, CSS 122,174|R certificate print|clip-path|reveal 700 S|fix 10|medium|
|pages/auth.tsx:125–128, CSS 128,138|R handwritten names|clip-path|write 560 linear + sign 900 + 640i|fix 10|medium|
|pages/auth.tsx:158, CSS 130–135|R final stroke|clip-path|strike 420 S + 160|fix 10|low|
|pages/auth.tsx:106, CSS 183,230|R clipboard|filter blur, O, translate, scale|settle 600 S + 80|fix 10|low|
|components/journey.tsx:336,379,392, CSS 194–199|R approved tally|stroke-dashoffset|tally 420 S + 200 + 32 × min(i,24)|fix 10|medium|
|ui/dialog.tsx:42,66, ui/alert-dialog.tsx:39,63|O scrim and modal|O, body T .95, generated blur(0)|change / pop S|fix 11|medium|
|ui/dropdown-menu.tsx:42,230, ui/select.tsx:64–68|F anchored menu, submenu, select|O, T slide / zoom, generated blur(0), item-aligned select fades|pop / exit S|fix 11|medium|
|ui/tooltip.tsx:9,45, App.tsx:206|F first hover, neighbouring triggers instant|O, T slide / zoom, generated blur(0)|tooltip-delay 250 then pop / exit S|fix 11|low|
|pages/help.tsx:25, pages/admin/system.tsx:120|O answer and email preview|O, identity T, generated blur(0)|pop S|fix 11|low|
|ui/sonner.tsx:12, sonner/dist/styles.css:202,241,304,349–427|F Undo, close, children, swipe|O, shadow, background, border-color, swipe T/O|100–400 ease, swipe 200 ease-out|fix 2|medium|
|CSS 420–449,455–472, pages/auth.tsx:1029–1030|F unmatched list items, forward/back steps|O, scale or translate, root images static|vt-leave 150 S, vt-arrive 180 S + 100, signup-in vt-move 220 S|keep with 3|low|
|components/journey.tsx:89–157, lib/spring.ts:25–59|O sheet, drag, flick, scrim|T, O|response .3 s, damping 1 open / .8 settle, direct drag|keep with 4|low|
|components/journey.tsx:279–285, CSS 201|R attendance tiles|O, translate, scale|tile 220 S + 120 + 14 × min(i,10)|keep|low|
|lib/utils.ts:47–49, pages/volunteer/dashboard.tsx:30,84–304, pages/admin/impact.tsx:48,588,612, CSS 118,163|R panels, day headings, rows, stats|O, translate|enter 240 S + enter-gap 45 × min(i,8) or figure-gap 40i|keep|low|
|components/page.tsx:86–104, ui/skeleton.tsx:7, CSS 120,169|F delayed loading placeholder and pulse|O|appear 200 S + 150, pulse 2000 Tailwind loop|keep|low|
|ui/button.tsx:91, ui/sonner.tsx:21|F busy spinner, optional loading toast|T rotate|Tailwind spin 1000 linear loop|keep with 4|low|
|ui/dialog.tsx:76, pages/admin/impact.tsx:171|F close hover and month guide|O|feedback D|keep|low|
|pages/admin/activities.tsx:369|O disclosure chevron|rotate|change S|keep|low|
|pages/admin/impact.tsx:145–150, CSS 120|R last point|O|appear 200 S + chart-point-delay 900|keep|low|
|pages/admin/impact.tsx:450,470|F review progress, starting-style history row|T scaleX, O, translate|travel S|keep|low|
|pages/admin/impact.tsx:707–711, CSS 187|R ranked bars|scaleX, width set once|grow 700 S + bar 240 + 60i|keep|low|
|components/status.tsx:41,82–83, pages/admin/reports.tsx:421, pages/volunteer/profile.tsx:155, pages/admin/volunteers.tsx:203|O goal and report meters|T translateX|travel S, optional fill 600 S + meter 120 + 50i|keep|low|
|pages/auth.tsx:146,164,720,1095, CSS 137,143|R/O slot fill, count, picked mark, plan|scaleY or O and translate|change S, tick 260 S|keep|low|

Countdown text at `components/journey.tsx:25` reports real time. The five-second Undo window at `components/activity.tsx:154` is a decision deadline. Neither interpolates. The static SVG splits in `pages/admin/impact.tsx:113–132` and the availability map’s assigned widths in `pages/volunteer/profile.tsx:280–284` are also outside the gate.
## Gate replacements in priority order

### 1. Stop per-frame form layout
At `pages/admin/activities.tsx:385–386` use `'grid transition-opacity duration-change ease-snappy', more ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'`. Keep the clipping child, inert and aria-expanded. Geometry commits once, opening fades in and closing collapses immediately. Retain the reversible chevron. A continuous push of siblings cannot be reproduced by fading the contents.

### 2. Constrain Sonner without breaking swipes
Add outside Tailwind layers in main.css. Vendor line numbers are relative to `node_modules/`. Sonner changes between front height and individual heights. Snap that change, keep translation and fade. Background, border and focus shadows should change instantly. Their smooth versions could fade a separate static surface as in 8. Preserve direct dragging and the library’s swipe directions.

```css
@media (prefers-reduced-motion: no-preference) {
  [data-sonner-toaster], [data-sonner-toast]:not([data-swiping=true]) {
    transition: transform var(--transition-duration-travel) var(--ease-snappy), opacity var(--transition-duration-change) var(--ease-snappy) !important;
  }
  [data-sonner-toast] > *, [data-sonner-toast] :is([data-button],[data-close-button]) {
    transition: opacity var(--transition-duration-feedback) var(--ease-snappy) !important;
  }
  [data-sonner-toast][data-swipe-out=true] {
    animation-duration: var(--transition-duration-change) !important;
    animation-timing-function: var(--ease-snappy) !important;
  }
}
```
For a strict 100 ms hover response on stack expansion add `[data-sonner-toaster]:is(:hover,:focus-within) [data-sonner-toast]:not([data-swiping=true]) { transition-duration: var(--transition-duration-feedback) !important; }` inside that media block. Undo’s lifetime stays intact.

### 3. Stop browser-generated size interpolation and budget the whole swap
CSS 416 sets timing but leaves Chromium’s generated group keyframes running, including width and height. Insert the following just before CSS 420 inside base, so the root and one-sided overrides below it win. This conservative fix trades matched-element flight for a crossfade at final geometry. It keeps the distinct one-sided row and step animations. Don’t disable the root snapshots’ existing instant-swap rule.

```css
::view-transition-group(*) { animation-name: none; }
::view-transition-image-pair(*) { isolation: isolate; animation-name: none; }
::view-transition-old(*), ::view-transition-new(*) {
  animation-name: appear;
  animation-duration: inherit;
  animation-timing-function: inherit;
  animation-fill-mode: both;
  mix-blend-mode: plus-lighter;
}
::view-transition-old(*) { animation-direction: reverse; }
```
Define `@keyframes appear { from { opacity: 0; } }` outside @theme if the utility is ever removed. At lib/utils:40 replace `motionMs('view-transition-cap')` with `motionMs('view-transition-cap') - motionMs('vt-arrive-delay')`. This reserves 100 ms of the old hold for arrival, leaving 700 ms to wait and 300 ms for the longest 280 ms tail plus overhead. The hold still races the refresh. Verify under a slow reload. Keep the instant fallback in `lib/utils.ts:35`.

### 4. Remove movement under reduced motion
A short transition still reaches a displaced state. At the five press sites (button:8, auth:221, dashboard:164, profile:194,243) substitute `motion-safe:not-focus-visible:active:scale-[0.97]`. At auth:236 use `motion-safe:group-hover:translate-x-0.5`. Auth:568 already gates the press. Replace CSS 396–400 with `animation: none !important; transition: none !important;` and retain the view-transition pseudo rules. Add `::view-transition-image-pair(*) { animation: none !important; }` there. Static focus, labels, busy icons and progress remain visible.

- Keep sign-in’s reduced initialization at auth:85. Before removing animations, handle a live preference flip. In Clipboard’s existing effect add `const mq = matchMedia('(prefers-reduced-motion: reduce)'); const finish = () => { if (mq.matches) setLanded(names.length) }; mq.addEventListener('change', finish); return () => mq.removeEventListener('change', finish)` and use `[names]` dependencies. At count-up:78–98 give the outgoing span `motion-reduce:hidden` and replace `setOld(cur)` with `setOld(matchMedia('(prefers-reduced-motion: reduce)').matches ? null : cur)`. This avoids relying on an animationend that never fires.
- In `lib/spring.ts` at the start of tick add `if (reduced()) { this.set(target); opts.onRest?.(); return }` to stop an in-flight spring. Sheet pointer tracking is direct input. To eliminate even drag displacement under the strict gate, at journey:132 return early with `if (matchMedia('(prefers-reduced-motion: reduce)').matches) return`. Keep its close button, scrim and Escape.
- Apply 6 so the reduced path never sets flying or waits for travel. For card links at activity:228 use `viewTransition={!matchMedia('(prefers-reduced-motion: reduce)').matches}`. Keep CSS protection for preference changes after render.

### 5. Keep busy actions identifiable
At button:8 use `transition-transform duration-feedback ease-snappy motion-safe:not-focus-visible:active:scale-[0.97]` instead of the property list through active scale. Change morph to `const morph = "relative data-[pending=true]:opacity-100!"`. Replace the children and conditional spinner inside the fragment at 87–93 with the following. Keep disabled, aria-busy and the asChild branch. The fixed footprint and label survive. The exact rounded inset morph cannot be achieved by scaling the button without distorting its contents and corners. This crossfade intentionally drops the circle.

```tsx
<span className={cn("inline-flex items-center justify-center gap-[inherit] transition-opacity ease-snappy", pending ? "opacity-0 duration-change" : "opacity-100 duration-feedback")}>{children}</span>
<span aria-hidden className={cn("pointer-events-none absolute inset-0 grid place-items-center transition-opacity ease-snappy", spinnerTone[variant ?? "default"], pending ? "opacity-100 duration-change" : "opacity-0 duration-feedback")}>
  <Loader2 className={cn("size-4", pending && "motion-safe:animate-spin")} />
</span>
```
Change the size variants’ `has-[>svg]:` to `has-[>svg,>span:first-child>svg]:` for the nested icon. Keep hover colors and focus rings immediate as in 8.

### 6. Respond immediately to unambiguous commands
- Reports:386 use `<ChartTooltip isAnimationActive={false} cursor={false} content={<ChartTooltipContent hideIndicator />} />`. Dashboard:73 use `behavior: 'instant'` with the existing focus call. At app-shell:210 use `navigate('/help', { state: { instant: true } })`, add `instant?: boolean` to nav and include `nav?.instant` in calm.
- At impact:305 use `const approve = async (instant = false): Promise<void> => {` and pass `instant` as argument three to finish at 311. Call `void approve(true)` at 334 and `onClick={(e) => void approve(e.detail === 0)}` at 421. At 293 add `instant = false` after decision. Replace 294–297 with the block below. Keep the leaving lock through reload. For instant commands avoid the fly-off by changing the leaving union to `Decision | 'instant' | null` and at 360 use `const flying = depth === 0 && !!leaving && leaving !== 'instant'`.
```tsx
const skip = instant || matchMedia('(prefers-reduced-motion: reduce)').matches
setLeaving(skip ? 'instant' : decision)
if (!skip) await new Promise((r) => setTimeout(r, motionMs('transition-duration-leave')))
```
For ArrowLeft remember the initiating key with `const keyboardReview = useRef(false)` in ReviewStack, set `keyboardReview.current = true` before 337 and set it to `e.detail === 0` on the Send back click at 413. Pass `keyboardReview.current` as finish’s third argument at 502. Import useRef. To skip the associated stack movement, add `data-instant={leaving === 'instant' || undefined}` to the stack group at 323 and append `[&[data-instant=true]>article]:transition-none` to its classes. The confirmation and its pending state stay in place.

### 7. Stop repainting formatted text every frame
At count-up:22–55 replace the intro path and effects with `return <><Odometer value={value} text={format(value)} /><span className="sr-only">{format(value)}</span></>`. Keep only value and format in destructuring, remove decimals, unused imports and the intro/delay props from CountUp and callers. Preserve the stat containers’ entrance delays. It costs the zero-to-value count. Retaining every intermediate number would require pre-rendered digit strips, not CSS on one changing string. The odometer keeps subsequent changes legible and avoids a one-frame zero on reduced mounts.

### 8. Separate feedback from paint
- At app-shell:156,307, activity:214, table:59 and reports:117, replace `transition-colors` with `transition-none`. At input:10, textarea:9, select:39, checkbox:14 and tabs:64 replace the entire transition utility with `transition-none`. Retain all hover, current, invalid, checked, focus-visible and ring classes and the tabs underline’s `after:transition-opacity`. This also stops theme colors tweening and the previously current sidebar row fading away.
- Replace each mixed scale/paint list at auth:221,568, dashboard:162 and profile:194,243 with `transition-transform duration-feedback ease-snappy` once per control. Keep arrow translate gated as in 4.
- Background, border and shadow can visually fade via a prepainted surface, e.g. replace card hover border with `relative after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-foreground/15 after:opacity-0 after:transition-opacity after:duration-feedback hover:after:opacity-100`. A shadow can use the same layer with `after:shadow-sm` replacing the border pair. Text and icon colors need two aligned copies, one aria-hidden, to crossfade. That approximation adds duplicate content and differs from true color interpolation. Prefer the immediate changes above, especially on fields where pseudo-elements are unreliable. Keep focus visible from frame one.
- Auth:1018–1023 use `<span className="relative mb-1.5 block h-1 rounded-full bg-track"><span className={cn("absolute inset-0 rounded-full bg-primary transition-opacity duration-change ease-snappy", i <= step ? "opacity-100" : "opacity-0")} /></span>`. This preserves the fill change.
- Profile:202 replace `transition-[filter,opacity]` with `transition-opacity`. Grayscale snaps, opacity still signals selection. A smooth approximation uses two fixed renders in a `relative grid`, each `col-start-1 row-start-1 transition-opacity duration-feedback`, one permanently grayscale with `on ? 'opacity-0' : 'opacity-45'`, one full color with `on ? 'opacity-100' : 'opacity-0'`. Mark the duplicate aria-hidden. This is not continuous filter interpolation.

### 9. Fade a static wash
Replace CSS 225–229 with `@keyframes flash { from { opacity: 1; } to { opacity: 0; } }`. At app-shell:277 replace `animate-flash` with `relative isolate before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:bg-primary/16 before:opacity-0 before:animate-flash`. At hours:220 use `[&>td]:relative [&>td]:isolate [&>td]:before:pointer-events-none [&>td]:before:absolute [&>td]:before:inset-0 [&>td]:before:-z-10 [&>td]:before:bg-primary/16 [&>td]:before:opacity-0 [&>td]:before:animate-flash`. This preserves the green cue and avoids creating a synthetic table cell.

### 10. Keep directional reveals without changing the clip
A straight wipe can retain its speed and direction. Translate an overflow-clipped window from offscreen while its equal-sized child translates in the opposite direction. Nothing inside stretches. Replace the three same-named keyframes in @theme and add the following child rules outside @theme. Keep all three animation tokens.

```css
@keyframes write { from { translate: var(--wipe-x,-100%) 0; } }
@keyframes draw { from { translate: var(--wipe-x,-100%) 0; } }
@keyframes reveal { from { translate: 0 var(--wipe-y,-100%); } }
.wipe > .ink { --wipe-x: 100%; --wipe-y: 100%; animation: inherit; }
```
- Auth:122–131 use `'wipe min-w-0 overflow-clip font-hand text-[17px] leading-none text-[#26387a]'` on the current span, retain conditional animate-write and delay, and wrap name in `<span className="ink block truncate">{name}</span>`. Guard the existing callback with `if (e.target === e.currentTarget)` to avoid counting the child’s bubbled event.
- Impact:102–140 wrap the SVG in `<div className={cn("wipe absolute inset-0 overflow-clip", intro && "animate-draw")}>`, set SVG class to `ink absolute inset-0 size-full overflow-visible`. Keep the grid, marker and hover controls outside that wrapper.
- Certificate:47 use `<div className={cn("wipe mx-auto max-w-[760px] overflow-clip rounded-xl print:animate-none", justIssued && "animate-reveal")}><CertificateView cert={cert} className="ink" /></div>` with cn imported from @/lib/utils. The static window clips external shadows. Keep any shadow on an additional stationary outer wrapper with `print:shadow-none`.
- Auth:157 append `origin-left`, replace CSS 131 with `@keyframes strike { from { transform: scaleX(0); } }`. Retain the independent rotation and translation. This draws the same straight stroke with slightly compressed end caps.
- At CSS 233 delete `filter: blur(4px)`. Transform and opacity retain the landing, not optical sharpening. Two pre-rendered sharp/blurred copies can approximate it at the cost of duplicating the clipboard. Reject that cost.
- Journey:336 use `className: 'animate-tally'` and CSS 195 `@keyframes tally { from { opacity: 0; } }`. Keep step delays. This preserves the sequence and loses the pen tip. A single scale distorts diagonal strokes and round caps. Exact directional tracing needs a separate aligned moving window for each stroke.

### 11. Remove implicit transitions and zero blur from tw-animate-css
The generated enter/exit frames include `filter: blur(0)`, visually neutral but outside the whitelist. Tailwind’s duration utilities also set transition-duration, leaving the default property list at all unless constrained. At each row marked 11 append `transition-none` on the animated element. Leave the Radix origins, slide, fade, zoom, state and duration utilities. Replace only the classes `animate-in` and `animate-out` (including state-prefixed instances) with `turnout-in` and `turnout-out`. Define these Tailwind v4 utilities at top level in main.css. Separate names preserve Radix exit detection. Keep `data-[state=instant-open]:animate-none` on tooltip, adding `!` at the end for priority.

```css
@utility turnout-in { animation: turnout-in var(--tw-duration) var(--ease-snappy); }
@utility turnout-out { animation: turnout-out var(--tw-duration) var(--ease-snappy); }
@keyframes turnout-in {
  from { opacity: var(--tw-enter-opacity,1); transform: translate3d(var(--tw-enter-translate-x,0),var(--tw-enter-translate-y,0),0) scale(var(--tw-enter-scale,1)); }
}
@keyframes turnout-out {
  to { opacity: var(--tw-exit-opacity,1); transform: translate3d(var(--tw-exit-translate-x,0),var(--tw-exit-translate-y,0),0) scale(var(--tw-exit-scale,1)); }
}
```
Use `data-[state=delayed-open]:turnout-in` instead of the tooltip’s bare entrance so closed and open never compete. Removing the generated filter here is visually lossless.

## Missing feedback worth adding
1. `pages/notifications.tsx:67–70` Keep the unread dot mounted with `bg-primary transition-opacity duration-feedback` and `n.readAt ? 'opacity-0' : 'opacity-100'` to confirm the read mutation independently of expanding text.
2. `pages/volunteer/profile.tsx:249` Reserve the check slot in each skill chip. Use `<Check aria-hidden className={cn('-ml-0.5 size-3.5 transition-opacity duration-feedback', on ? 'opacity-100' : 'opacity-0')} />` so selection leaves adjacent targets in place.
3. `pages/help.tsx:129` Add `hover:decoration-2 active:opacity-70 transition-opacity duration-feedback` to the example questions so the pressed query is identifiable before the answer appears.

Keep approvals removal instant as documented at `pages/admin/approvals.tsx:69`. Avoid staggering search, theme changes or keyboard navigation.

## Verification after implementation
Run `npm test -- tests/unit/motion-timing.test.ts` from app. In Electron record rapid disclosure reversals, stacked mixed-height toasts with Undo, a card opening into its wider detail band, and throttled log creation. Inspect pseudo-element keyframes as well as DOM animations. Require no interpolated layout or paint properties, at most 100 ms pointer response, and at most 1,000 ms total swap. Repeat with reduced motion set before launch and toggled during the clipboard, sheet and number changes. Verify correct final text, focus return, no displaced pointer states, no movement and no stalled callbacks.
