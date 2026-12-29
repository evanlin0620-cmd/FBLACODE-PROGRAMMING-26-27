# Turnout motion catalog

Source paths are relative to `app/src/renderer/src/`. Classes come from `assets/main.css` and its Tailwind and tw-animate imports. `motionMs` and `step` (`lib/motion.ts:6`, `lib/motion.ts:18`) read shared timing tokens. The design starts at `app/DESIGN.md:221`.

**Reduced motion:** “CSS off” means the global `prefers-reduced-motion` rules stop CSS animations and transitions, including named view-transition snapshots (`assets/main.css:541`). Spinners pulse in place. Times below are in milliseconds unless marked otherwise. `snappy` and `glide` are the app curves (`assets/main.css:174`, `assets/main.css:176`). Bare `transition` defaults to `feedback` (`assets/main.css:359`).

| Behaviour | What moves and when | Reuse point | Tokens | Reduced motion | Wiring |
|---|---|---|---|---|---|
| Page change | Work area fades in and rises 4px on pathname change. | `animate-page` (`assets/main.css:184`), `AppShell` outlet (`components/app-shell.tsx:419`) | 200, snappy | CSS off | Key the wrapper by pathname. Shell suppresses it for router `state.preview` or `state.welcome` (`components/app-shell.tsx:188`). |
| Login entrance wave | Agenda hours, week strip and schedule rise in order. Impact brings in the top pair together, then the stats. | `entrance` (`lib/utils.ts:72`), `useWelcome` (`lib/hooks.ts:142`), Agenda (`pages/volunteer/dashboard.tsx:34`), Impact (`pages/admin/impact.tsx:493`, `pages/admin/impact.tsx:555`) | `animate-enter` 240, `enter-gap` 45, snappy | CSS off | Login routes with `state.welcome` (`pages/auth.tsx:388`, `App.tsx:44`). Hook clears history state for Back. Spread helper props or merge its class and style. Agenda caps index at 8; day heading shares first row's beat. Impact stats use indices 4–6. |
| Count-up | Figure counts from zero on mount with `intro`; quartic ease-out. Dashboard and Impact gate it on welcome. Reports and Profile pass `intro` on mount. | `CountUp` (`components/count-up.tsx:11`); Reports (`pages/admin/reports.tsx:370`), Profile (`pages/volunteer/profile.tsx:147`) | `count-up` 700; caller delay such as `figure-gap` 40 or `meter-start` 120 | Duration zero on first animation frame, bypassing delay | Pass numeric `value`, `format`, optional `intro` and `delay`. Component exposes the final figure to screen readers. |
| Odometer | Changed characters roll up for increases and down for decreases. | `Odometer` (`components/count-up.tsx:63`), `RollChar` (`components/count-up.tsx:76`); sidebar (`components/app-shell.tsx:269`) | `animate-roll-in` and `animate-roll-out` 240, snappy | Skips outgoing digit; CSS off | Keep instance mounted. Characters are keyed from the right, with clipped per-character wrappers and opposing `--roll`. Supply separate accessible text when using `Odometer` directly. `CountUp` handles it. |
| Approved-hours tally | Approved upright marks draw down and the fifth stroke draws diagonally on Agenda welcome. | `TallyMarks` (`components/journey.tsx:371`), classes (`components/journey.tsx:398`) | `animate-tally` 420, `tally-start` 120 + `tally-gap` 32 × min(index, 10), snappy | CSS off | Pass `approved`, `pending`, `goal`, `intro`. SVG uses `transform-box:fill-box`; origins top and bottom-left with `--tally-from:0` on diagonal. |
| Month bars | Bars grow up from the baseline as Impact enters. | `MonthBars` (`components/month-bars.tsx:9`, `components/month-bars.tsx:39`) | `animate-grow` 480, `bar-start` 240 + `bar-gap` 60 per bar, snappy | CSS off | Pass `months` and `intro`; `origin-bottom [--grow-from:1_0]` on bars with final height set. |
| Ranked bars | Impact Top activities fills outward from the left on welcome. | `animate-grow` (`assets/main.css:246`), example (`pages/admin/impact.tsx:536`) | Same bar tokens, snappy | CSS off | Set final width, `origin-left`, and `step('bar', i)` delay. Default `--grow-from` is `0 1`. |
| Meter fill | Full-width fill slides inside a clipped track, from empty on intro or between values on updates. | `Meter` (`components/status.tsx:80`), fill (`components/status.tsx:53`); Reports (`pages/admin/reports.tsx:405`), Profile (`pages/volunteer/profile.tsx:153`) | `animate-fill` 600 with optional `meter-start` 120 + `meter-gap` 50 per index; `travel` 300 for updates, snappy | CSS off | Pass `value`, `max`, `label`, optional `introDelay` in ms. Keep fill mounted for updates. |
| Press and release | Pointer presses shrink controls to 0.97 and Agenda opener rows to 0.985. Menu items use immediate active fill. | `buttonVariants` (`components/ui/button.tsx:8`), `Checkbox` (`components/ui/checkbox.tsx:14`), `TabsTrigger` (`components/ui/tabs.tsx:64`), `SelectTrigger` (`components/ui/select.tsx:39`), Agenda (`pages/volunteer/dashboard.tsx:199`, `pages/volunteer/dashboard.tsx:285`), menu item (`components/ui/dropdown-menu.tsx:59`) | `feedback` 100, snappy | `motion-safe` gates scaling; CSS off | Keep `not-focus-visible` on active state; Agenda row uses `:has()` and a child `data-opener` (`pages/volunteer/dashboard.tsx:313`). Auth and profile choices use the same press pattern. |
| Pending button | Initiating button crops to a circle with a spinner while preserving its box and accessible label. | `Button` (`components/ui/button.tsx:58`), morph (`components/ui/button.tsx:47`), `AlertDialogAction` (`components/ui/alert-dialog.tsx:154`) | `change` 200 in, `feedback` 100 out, snappy | Clip snaps; spinner pulses | Pass `pending` even while false and use a native Button without `asChild`. `aria-busy` and disabled are automatic. For async confirm, prevent Radix auto-close and close controlled state after success. |
| Other pending spinners | Inline spinner during logout, demo login, notification action or Sonner loading toast. | `animate-spin` in `components/app-shell.tsx:409`, `pages/auth.tsx:256`, `pages/notifications.tsx:89`, `components/ui/sonner.tsx:21` | Tailwind `animate-spin`; `animate-pending-pulse` 1200 in reduced motion (`assets/main.css:237`) | In-place opacity pulse | Mount the spinner only for the pending action. |
| Loading skeleton | Page-shaped placeholders fade in after a short wait and pulse until data renders. | `Loader` and `LoadingSkeleton` (`components/page.tsx:67`, `components/page.tsx:88`), `Skeleton` (`components/ui/skeleton.tsx:3`) | `animate-appear` 200 with 150 delay, snappy; Tailwind `animate-pulse` | CSS off; placeholders appear immediately | Pass `query`, optional `skeleton` shape and a render callback. Delay belongs to the wrapper. |
| Card to activity page | Type band crossfades between Browse card and detail without a geometry morph. | `TypeBand` (`components/activity.tsx:25`), `ActivityCard` link (`components/activity.tsx:257`), `ActivityDetail` (`pages/volunteer/activity-detail.tsx:17`) | `vt-shared` 260, snappy (`assets/main.css:601`) | Snapshot animations off | Match `shared={id}` so both bands use `band-<id>` and class `shared`. Use router `Link viewTransition state={{ preview: activity }}`; detail draws from preview until fetch lands. |
| List refresh and re-rank | Named rows slide into gaps; removed rows fade and shrink; newcomers wait then fade and descend 6px. Resized rows travel at their final layout size. | `withViewTransition` and internal `flipGroups` (`lib/utils.ts:34`, `lib/utils.ts:51`), `useQuery` (`lib/hooks.ts:45`, `lib/hooks.ts:92`), picker re-rank (`pages/auth.tsx:899`) | `vt-move` 220 glide, `vt-leave` 150, `vt-arrive` 180 + 100 delay snappy, `view-transition-cap` 800 for update wait | Helper calls update directly | Unique stable `viewTransitionName` and React key per row. Wrap `q.reload` or commit with `flushSync` inside async callback. Helper sets `refresh` type. CSS swaps unnamed root instantly (`assets/main.css:568`). |
| New-row wash | Fresh hour-log cells show a faint green wash that fades away. | `flash-wash` (`assets/main.css:415`), My Hours (`pages/volunteer/hours.tsx:197`, `pages/volunteer/hours.tsx:234`) | `animate-flash` 1600, glide | CSS off; layer starts transparent | Set fresh ID when save succeeds. Apply on mount, `[&>td]:flash-wash` on table rows; the utility supplies isolation and the pseudo-element. |
| Shift sheet open and close | Panel springs up from bottom with coupled scrim opacity; Escape, close button or scrim click sends it back down. | `ShiftSheet` (`components/journey.tsx:73`, `components/journey.tsx:98`, `components/journey.tsx:116`), `Spring` (`lib/spring.ts:11`) | Open damping 1 / response 0.30s. Close 1 / 0.22s. | `Spring.to` snaps and calls `onRest` | Keep `ShiftSheet` mounted with nullable `activity`; clear it in `onClose` and restore opener focus. Component portals to body, keeps the exiting copy, and toggles inert on `#root`. |
| Shift sheet drag and flick | Grab mid-flight, follow pointer, resist above top, then close or spring back based on projected release. | Pointer handlers (`components/journey.tsx:156`, `components/journey.tsx:171`, `components/journey.tsx:179`); `project`, `rubberband`, `velocityTracker` (`lib/spring.ts:76`, `lib/spring.ts:80`, `lib/spring.ts:84`) | Projection rate 0.99; home response 0.30s, damping 0.8 above 300px/s otherwise 1 | Direct drag remains; release snaps | Capture one pointer on panel outside links/buttons. Compare projected Y to half sheet height. Pointer cancel returns to open. |
| Who's going tiles | First sheet's tiles fade and scale up from 0.92 in a diagonal sweep. | `WhoIsGoing` (`components/journey.tsx:294`, `components/journey.tsx:345`) | `animate-tile` 220; `tile-start` 120 + `tile-gap` 14 × min(column + row, 12), snappy | CSS off | Pass `a` and `settle`; a module flag gates the first play. Capacity above 40 renders `Slots` instead. |
| Agenda day jump | Clicking a day scrolls to its schedule heading and moves focus there. | `VolunteerDashboard` (`pages/volunteer/dashboard.tsx:82`) | Native smooth scroll | Instant for reduced motion or keyboard activation | Stable day target, focusable heading, `focus({ preventScroll: true })` after scrolling. |
| Review stack flight | Approved card flies right, sent-back card left, with rotation, stamp and late fade. Other cards rise into place during flight. New cards fade in. | Private `ReviewStack` (`pages/admin/impact.tsx:179`), flight gate (`pages/admin/impact.tsx:194`), card styles (`pages/admin/impact.tsx:278`) | `leave` 260; snappy transform and glide outgoing opacity | Flight and its wait skipped; CSS off | After successful review set `leaving`, preserve card keys, wait `motionMs('transition-duration-leave')` before reloading. Keyboard approval skips flight. |
| Review progress | Reviewed fraction fills from left as completed count updates. | `ReviewStack` progress (`pages/admin/impact.tsx:361`) | `travel` 300, snappy | CSS off | Stable clipped track with `role=progressbar`; set `transform:scaleX(done / total)` and `origin-left` on fill. |
| Recently reviewed row | New “Just reviewed” entry fades in and drops 4px. | `ReviewStack` log row (`pages/admin/impact.tsx:387`) | `travel` 300, snappy | CSS off | Use stable row IDs and `starting:-translate-y-1 starting:opacity-0` in the polite live list. |
| Certificate reveal | Newly issued certificate reads like a top-to-bottom print. | `CertificateView` (`components/certificate-view.tsx:11`), wrapper (`pages/volunteer/certificate.tsx:52`), counter-slide (`assets/main.css:400`) | `animate-reveal` 700, snappy | CSS off; wrapper also disables animation in print | Mount `wipe animate-reveal overflow-clip` with an equal-sized direct `.ink` child. Child inherits animation and counter-translates. |
| Sign-in clipboard settle | Clipboard fades in, rises 12px and scales up from 0.98. | Private `Clipboard` (`pages/auth.tsx:92`, `pages/auth.tsx:120`) | `animate-settle` 600 + 80 delay, snappy | Starts fully visible | Module `sheetPlayed` gates first appearance; play state waits for fonts and two animation frames. |
| Sign-in name writing | Names appear left-to-right one by one on first clipboard; the next sign-in after signup writes the new first name. | `animate-write` (`assets/main.css:186`), `Clipboard` (`pages/auth.tsx:138`), newcomer (`pages/auth.tsx:1069`) | 560 linear; `sign-start` 900 + `sign-gap` 640 per new line | Starts with every name landed | Use clipped, transformable `.wipe` and equal-sized block `.ink`; attach delay to wrapper and filter bubbled `animationend` by target. |
| Sign-in slot fill | Slot mark fills up as each name lands. | `Clipboard` (`pages/auth.tsx:162`) | `change` 200, snappy | CSS off; initialized full for landed names | Name wrapper completion updates `landed`; each clipped mark uses bottom-origin `scale-y`. |
| Sign-in tally slash | Green diagonal draws across filled marks when last name lands. | `animate-strike` (`assets/main.css:188`), `Clipboard` (`pages/auth.tsx:168`) | 420 + 160 delay, snappy | Drawn immediately | Mount left-origin rotated stroke when `landed === names.length`; gate animation with `play`. |
| Sign-in spots tick | Spots-left number fades in and drops 6px as each name lands. | `animate-tick` (`assets/main.css:200`), `Clipboard` (`pages/auth.tsx:181`) | 260, snappy | CSS off | Key inline-block number by `landed`. |
| Sign-up steps | New stage fades and slides 16px in from the right; old stage slides 8px out left. Back reverses both. Picked shift travels separately. | `SignupPage.go` (`pages/auth.tsx:1028`), stage wrapper (`pages/auth.tsx:1146`), `SignupShift` (`pages/auth.tsx:803`), CSS (`assets/main.css:624`) | `vt-move` 220, `vt-leave` 150, `vt-shared` 260, snappy | Helper calls update directly | Set `data-signup-direction` before `flushSync`; use stage-specific `signup-<stage>` and `signup-step` transition class. Match `signup-shift-<id>` and class `shared` across stages. Progress strip changes color immediately. |
| Sign-up confirmations | Fresh picked-row tick and completed-plan copy each fade and drop 6px. | `SignupShift` (`pages/auth.tsx:841`), plan text (`pages/auth.tsx:1214`) | `animate-tick` 260, snappy; row waits `vt-shared` 260 | `motion-safe` only | Row gates on `fresh` from pick → plan and uses backwards fill during delay; copy animates on mount. |
| Menus and submenus | Fade, scale from 95% and slide in from the anchor side; fade and scale out. | `DropdownMenuContent` and `DropdownMenuSubContent` (`components/ui/dropdown-menu.tsx:31`, `components/ui/dropdown-menu.tsx:222`) | `pop` 150 in, `exit` 100 out, snappy | CSS off | Radix `data-state`, `data-side`, transform origin and portal pattern; `turnout-in` / `turnout-out` (`assets/main.css:407`). |
| Select | Popup fades in from its side and fades out. | `SelectContent` (`components/ui/select.tsx:52`, `components/ui/select.tsx:64`) | `pop` 150 in, `exit` 100 out, snappy | CSS off | Radix portal with side/origin attributes; popper position also applies a static side offset. |
| Tooltip | Delayed tooltip scales and fades in with a side offset, then fades and scales out. Neighbor opens instantly. | `TooltipProvider` and `TooltipContent` (`components/ui/tooltip.tsx:8`, `components/ui/tooltip.tsx:33`) | `tooltip-delay` 250; `pop` 150 in, `exit` 100 out, snappy | CSS off; intent delay retained | Shared provider and Radix side/origin; `data-state=instant-open` suppresses entrance. |
| Dialogs and alert dialogs | Backdrop fades; centered panel fades and scales between 95% and full size. | `DialogOverlay` / `DialogContent` (`components/ui/dialog.tsx:34`, `components/ui/dialog.tsx:50`), alert equivalents (`components/ui/alert-dialog.tsx:31`, `components/ui/alert-dialog.tsx:47`) | `change` 200 in, `pop` 150 out, snappy | CSS off | Mount content inside the corresponding Radix root. Content includes portal and overlay. Keep distinct open and closed animation names for Radix presence. |
| More options | Chevron pivots and inner content fades and rises 4px when opened; outer height changes immediately. | In-place classes (`pages/admin/activities.tsx:379`, `pages/admin/activities.tsx:399`) | `change` 200, snappy | CSS off; chevron snaps | Use `aria-expanded`, `aria-controls`, an `inert` clipped outer panel while closed, and an inner opacity/translate transition. |
| Help and Outbox details | Selected answer or message body fades in when its ID changes. | `turnout-in duration-pop ease-snappy fade-in-0`; Help (`pages/help.tsx:26`, `pages/help.tsx:119`), Outbox (`pages/admin/system.tsx:125`) | `pop` 150, snappy | CSS off | Key the detail by item ID to replay on selection. |
| Toast stack and swipe | Newest toast comes in, old toasts shift; stack expands on hover/focus, drag tracks pointer and swipe exits. | `Toaster` (`components/ui/sonner.tsx:10`), Sonner overrides (`assets/main.css:458`) | `travel` 300 transform, `change` 200 opacity and swipe exit; `feedback` 100 under hover/focus and for buttons, snappy | CSS off and motion-only overrides bypassed | Mount Sonner wrapper once. Keep vendor `data-sonner-*`, `data-swiping`, and `data-swipe-out` attributes. |
| Profile interest selection | Type mark dims and check fades with selection. | Private `InterestTiles` (`pages/volunteer/profile.tsx:178`, `pages/volunteer/profile.tsx:204`, `pages/volunteer/profile.tsx:213`) | `feedback` 100 | CSS off | Keep mark and check mounted; set `aria-pressed` on the toggle. |
| Line-tab indicator | Underline fades with tab selection. | `TabsTrigger` (`components/ui/tabs.tsx:67`) | Default `feedback` 100 | CSS off | `TabsList` with `variant="line"`, orientation group and Radix active state. |
| Dialog close hover | Close button goes from 70% opacity to fully opaque on hover. | `DialogContent` close button (`components/ui/dialog.tsx:76`) | `feedback` 100, snappy | CSS off | Use built-in close control or reuse its opacity classes. |
| Help link press | Link briefly dims under pointer press. | Help link classes (`pages/help.tsx:156`) | `feedback` 100 | CSS off | `transition-opacity` and `not-focus-visible:active:opacity-70`. |
| Outbox selected-row hover | Selected row gains a faint overlay on hover. | `Outbox` row classes (`pages/admin/system.tsx:100`) | `feedback` 100 | CSS off | Positioned `::before` layer; keep it mounted while row is selected. |
| Notification row feedback | Button background interpolates on hover and pointer press. | `NotificationsPage` row classes (`pages/notifications.tsx:84`) | `feedback` 100 | CSS off | Uses `transition-colors` in current source. |
| Notification unread dot | Mounted dots fade on Mark all read. Individual opening swaps the dot for a spinner, and the dot returns at its saved opacity. | `NotificationsPage` (`pages/notifications.tsx:27`, `pages/notifications.tsx:93`) | `feedback` 100 for opacity | CSS off | Keep the dot mounted for a read-state transition; the individual pending branch replaces it. |
| Example-login chevron | Idle chevron nudges right on card hover. | `ExampleRoles` (`pages/auth.tsx:259`) | `feedback` 100, snappy | `motion-safe` only | Card supplies `group`; icon uses `group-hover:translate-x-0.5`. |

## Copy-paste patterns

**Staggered entrance** — `welcome` comes from `useWelcome()` at the login landing route.

```tsx
import { useWelcome } from '@/lib/hooks'
import { step } from '@/lib/motion'
import { entrance } from '@/lib/utils'

const welcome = useWelcome()
return <section {...entrance(welcome, step('enter', 2), 6)}>{content}</section>
```

**Counting figure** — leave it mounted across updates to roll digits.

```tsx
import { CountUp } from '@/components/count-up'
import { step } from '@/lib/motion'

<CountUp value={total} format={(n) => n.toLocaleString()} intro={welcome} delay={step('figure', 0)} />
```

**Named list refresh** — use a reload that resolves after DOM commit, such as `useQuery().reload`.

```tsx
import { withViewTransition } from '@/lib/utils'

<button onClick={() => withViewTransition(query.reload)}>Refresh</button>
<ul>{rows.map((row) => <li key={row.id} style={{ viewTransitionName: `row-${row.id}` }}>{row.label}</li>)}</ul>
```

**Shift sheet** — keep it mounted as selection becomes null. Save the opener in the click handler.

```tsx
import { ShiftSheet } from '@/components/journey'

<ShiftSheet activity={selected} onClose={() => { setSelected(null); opener.current?.focus() }} />
```

**Certificate wipe** — mount this when issuance succeeds.

```tsx
import { CertificateView } from '@/components/certificate-view'

<div className="wipe animate-reveal overflow-clip print:animate-none">
  <CertificateView cert={cert} className="ink" />
</div>
```
