# UI and motion review: 2026-12-13 (commit 4e368cc plus the uncommitted shift-first sign-up)

Four independent read-only reviews:
- **Motion audit** against `.claude/skills/improve-animations/AUDIT.md`, by GPT 6.3 Astra and Opus 5.5.
- **UI review** using 21st-ui-review and ui-ux-pro-max:design, by Astra.
- **UI review** using unslop and ui-ux-pro-max:design, by Opus.

Every finding below was re-checked at its file and line. Where two reviewers found the same problem, it's merged into one finding, marked "both". **Status (2026-12-13):** every HIGH and MED finding (M1–M9, U1–U11) is fixed in the working tree. Each was checked with typecheck, unit tests, e2e and the QA auth loop. The LOW items (M10–M13, U12) are now fixed too, along with three "low-value" items: asymmetric press timing, the sheet measured once per open instead of every frame, and touch scrolling inside the sheet (the grab handle still drags). The three missed opportunities are still open.

## Motion (ranked by leverage)

| # | Sev | Location | Finding | Fix summary |
|---|---|---|---|---|
| M1 | HIGH | `assets/main.css:375`, `app-shell.tsx:380`, `auth.tsx` (pick step `<main className="animate-page">`) | `:root:active-view-transition .animate-page { animation: none }` only pauses the page fade. When the transition ends, the 200ms fade restarts from opacity 0. This happens on every sign-up chip tap, every Sign up or Cancel, every My hours refresh, and after card-to-page flights. | Delete the rule. Skip `animate-page` when the navigation carries `state.preview`. |
| M2 | HIGH | `journey.tsx:597` and `dashboard.tsx:315` | When the sheet closes, `onRest` calls `onClose`, which runs `opener.focus()` while `#root` is still `inert`. The effect cleanup clears `inert` afterwards, so focus is lost. | Set `root.inert = false` before calling `onClose` in `onRest`. |
| M3 | HIGH | `impact.tsx:329` | During the 260ms fly-off, ArrowLeft still opens "send back" for a card that's already approved. The button is disabled, but the key handler isn't. | Add the `leaving` and `review.pending` guard to the key handler. |
| M4 | MED (both) | `journey.tsx:771-776` | The "Who's going" tiles replay on every sheet open. With 40 spots they end at about 886ms. DESIGN.md:220 says once per login. | Play them on the first open only, or cap the delay at `Math.min(i, 10) * 14`. |
| M5 | MED | `auth.tsx:554` (chips, 0.95), `auth.tsx:206` (demo tiles, 0.99), `dashboard.tsx:160` (strip) | `active:scale` has no `not-focus-visible:` guard, so keyboard presses scale (DESIGN.md:217). The strip also uses `hover:-translate-y-0.5`, but DESIGN.md:213 says "never a lift". | Use `not-focus-visible:active:scale-[0.97]` everywhere, and a border-colour hover instead of the lift. |
| M6 | MED | `profile.tsx:193`, `:242` | The transition lists `transform`, but Tailwind v4's `scale-*` sets the `scale` property, so presses snap. Keyboard presses also scale. | Use `transition-[scale,background-color,border-color,color]` with `not-focus-visible:active:scale-[0.97]`. |
| M7 | MED | `app-shell.tsx:156` | `transition-colors` fades the sidebar selection when `aria-current` changes. DESIGN.md:213 says never. | Transition only on `:hover`, or drop the transition from the current-page style. |
| M8 | MED | `ui/select.tsx:55` | `item-aligned` Radix select gets no transform-origin variable, so the 0.95 zoom grows from the centre. | Use `position="popper"`, or drop the zoom for item-aligned. |
| M9 | MED, needs a check in the app | `auth.tsx:778`, `main.css` | The view-transition overlay may swallow a second chip tap within about 280ms. | `::view-transition { pointer-events: none; }`. Confirm in the app first. |
| M10 | LOW | `auth.tsx:964`, `:789` | The picked card's stroke, 1600ms flash and tick replay when you come Back to the plan step. | Make `fresh` true only for the first view after `pick()`. |
| M11 | LOW | `dashboard.tsx:179`, `:300`, `app-shell.tsx:380` | The strip legend and footer sit outside the entrance. On the welcome visit the page fade also stacks on the panel entrance, for a 10px total rise. | Give them `enter()`. Skip `animate-page` on the welcome visit. |
| M12 | LOW | `impact.tsx:295` vs `:371` | The fly-off waits 260ms against a 300ms transition. | Make both 260ms. |
| M13 | LOW | `DESIGN.md:220` | Says the entrance is "0, 50, 90ms; 12/8/6px", but the code uses an even 45ms and 6px. | Update the doc. |

Missed opportunities (all fixed):
- **The plan line:** "Your plan: …" now ticks in with `animate-tick` once the second answer completes it.
- **The picked card's tick:** only your +1 slot mark lands now (`Slots` `lastClassName`), not the whole row.
- **More options:** on New activity it now opens and closes over 200ms (grid rows 0fr↔1fr, `inert` while closed).

Low-value, left out: symmetric press timing; the sheet reading `offsetHeight` on every frame; `touch-none` on the sheet (this is a desktop app).

## UI (ranked by leverage)

| # | Sev | Location | Finding | Fix summary |
|---|---|---|---|---|
| U1 | HIGH | `profile.tsx:353`, `:540` | Stale copy: "rank higher in Dealt for you" and "shifts are dealt to you". That section no longer exists. | "rank higher in your suggestions" and "decides which shifts are suggested to you". |
| U2 | HIGH | `auth.tsx` pick step (`deck.data === undefined ? null`) | If the shift preview fails to load, the step shows nothing, the same as loading. | Loading, error and retry states, keeping the skip link. |
| U3 | HIGH | `auth.tsx` pick rows and `PickedCard` | Only the start time is shown, so people commit without knowing when the shift ends. | Show `fmtRange(startAt, endAt)`. |
| U4 | HIGH | `auth.tsx` goal step and `journey.tsx:813` | "Each mark is an hour" is wrong for goals over 50 (60 h draws 30 marks of 2 h). | Take the unit from the tally's own calculation. |
| U5 | MED | `auth.tsx` goal step | The `role="radio"` buttons have no arrow keys or roving focus, so there are four Tab stops. | Native radios, or arrow-key handling. |
| U6 | MED | `auth.tsx` pick step and progress | "Create an account without a shift" sits below eight rows, out of view even at 1280×800. Progress also jumps from "1 of 3" to "2 of 4". | Move the skip link up beside the intro. Show 4 steps from the start, and collapse Plan only when skipped. |
| U7 | MED | `auth.tsx` plan step | "Turnout reminds you when it's a week away" overpromises: reminders are created at sign-in during the 7 days before. | "You'll get a reminder when you sign in during the week before." |
| U8 | MED | `journey.tsx:862` | Empty tally groups draw 4 strokes and no fifth, so 40 h reads as 32. | Draw the fifth stroke in `--track` for open groups. |
| U9 | MED | `dashboard.tsx:159`, `App.tsx:199` | The Today tile is the loudest green on the page, even on empty days, and competes with Log hours. `richColors` toasts bring in a mint fill that isn't in the palette. | Mark Today with an ink ring and a bold label. Drop `richColors`. |
| U10 | MED | `auth.tsx:554`, `:642`, `:1040`, account grid | Sign-up selections turn solid ink and outweigh the green CTA, while Profile uses a surface step and a check. Four solid-green "Pick" buttons stack on screen. The picked card is squeezed at 960. | Use the Profile's selection style. Make Pick an outline button. Stack the card above the form below 1024px. (Later reversed: stacking pushed "Create account" below the fold at 960×640, so the card sits beside the form from 768px and its date wraps instead.) |
| U11 | MED | `dashboard.tsx:69` | Strip buttons scroll to a day but leave focus behind. | Focus the day heading (`tabIndex={-1}`). |
| U12 | LOW | various | "Full · waitlist open" wraps on Browse cards (`status.tsx:53`). "You'd be one of 3" sits beside 20 marks. The strength bar repeats the progress bar. The scrollbar-gutter jump. The Example data tag is missing on the sign-up org name. The pick row doesn't match the Agenda row. | Each is a small edit. |

Already right (both reviewers):
- No `transition: all`, `ease-in` or `scale(0)`.
- Menus and tooltips grow from their trigger, with instant neighbouring tooltips.
- The sheet spring can be interrupted.
- Reduced motion is handled, including view transitions.
- The Agenda's hierarchy works at 960.
- The plan is said back and repeated on the toast.
- The app reads as one product in light and dark.
