---
name: Turnout
description: The paper sign-up sheet at a community hall, for any nonprofit's volunteer program; every shift is a card you handle.
colors:
  brand-green: "#1d6a42"
  on-green: "#ffffff"
  success-fg: "#18452b"
  approved-bg: "#dbead6"
  waiting-amber: "#94470a"
  waiting-bg: "#f8e5c0"
  error-red: "#b42318"
  page: "#f6f2ea"
  card: "#fffdf9"
  ink: "#1e1b16"
  text-2: "#4a4439"
  muted-ink: "#645e52"
  frame-green: "#143121"
  frame-step: "#29523b"
  frame-ink: "#f3f6f1"
  soft: "#ebe6db"
  surface-step: "#e8e2d7"
  track: "#dfd8cc"
  line: "rgb(60 45 25 / 0.14)"
  input-line: "rgb(60 45 25 / 0.55)"
  slot-filled: "#373228"
  slot-open: "#958c7c"
  paper: "#143121"
  paper-ink: "#f3f6f1"
  paper-ink-2: "#c3d3c8"
typography:
  display:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.625rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "'tnum'"
  headline:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  serif-headline:
    fontFamily: "Sitka Heading, Sitka Text, Georgia, Times New Roman, serif"
    fontSize: "3rem"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "'tnum'"
  title:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Allo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.01em"
  hand:
    fontFamily: "Ink Free, Segoe Print, Bradley Hand, cursive"
    fontSize: "1rem"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  page: "32px"
components:
  button-primary:
    backgroundColor: "{colors.brand-green}"
    textColor: "{colors.on-green}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  button-outline:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  panel:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.2xl}"
    padding: "24px"
  nav-item-active:
    backgroundColor: "{colors.frame-step}"
    textColor: "{colors.frame-ink}"
    rounded: "{rounded.md}"
    height: "36px"
  slot-mark:
    backgroundColor: "{colors.slot-filled}"
    rounded: "2px"
    height: "12px"
    width: "6px"
---

# Design System: Turnout

## Overview

**Creative North Star: "The sign-up sheet at the community hall"**

Turnout (called ServeHub until 2026-11-25) is for any nonprofit's volunteer program, not one organization. The look borrows from the paper sheet pinned up at a community hall: neighborly, steady, plainspoken. The palette is **Community Hall** (chosen 2026-12-07 from a live prototype over Graphite, Ballpoint and Evergreen; it replaced the Graphite dark default of 2026-11-19): paper and ink through the whole app. Since 2026-12-24 a deep green frame (the sidebar and the sign-in panel, #143121) holds the paper, which got lighter; tan on cream read as dingy and generic (`docs/history.md`). Light is the default theme: a #f6f2ea paper canvas, #fffdf9 panels, warm ink #1e1b16, warm hairlines, no glows. Dark is the same world at night: warm charcoal #161412 canvas, #1f1c18 panels. Brand green is kept for the primary action and one key figure per screen. Amber means waiting. Red means something is wrong.

The signature is **slot marks**: a shift's capacity drawn as the lines of a sign-up sheet, filled or open. They appear wherever spots appear and nowhere else.

The second idea (direction "The deck", chosen 2026-11-17): **every shift is a card you handle**. Each activity type has its own colour band, so a shift is recognisable from the corner of a card. Sign-up opens on a list of real shifts you pick from in one tap, each upcoming shift opens in a sheet you can drag, and hour logs are reviewed as a stack.

The organization's name is a setting (admin Settings → Your organization), stored in SQLite and shown on sign-in, under the brand in the sidebar, reports and certificates. A demo reset keeps it.

The screens are calm and fairly dense, built for a 1280x800 laptop window, with 960x640 as the smallest size.

**Key Characteristics:**
- Panels one surface step above the canvas, with hairline borders (`border`: 14% ink in light, 8% in dark) and 16px corners, flat at rest.
- Green for the main button, approved hours and the month charts. Activity types carry their own tint, only on card bands and type marks.
- Headlines on the sign-in screen and the certificate in a system serif (Sitka, falling back to Georgia). No font packages beyond Allo.
- Medium (500) weight for titles and big numbers; no semibold headlines.
- Every status has a word, not just a color.

## Colors

### Primary
- **Brand Green** (brand-green, civic green #1d6a42 in light, #74cf98 in dark): primary buttons, the app icon, approved hours in the tally, count badges, the month bars, focus rings. Never a page wash.
- **Frame Green** (frame-green #143121, light theme only): the sidebar and the sign-in panel, nowhere else. It is far darker than Brand Green on purpose, so it never looks like a button. Put the `on-green` class (main.css) on such a surface and everything inside reads light-on-dark values through the same tokens. The dark theme keeps its charcoal sidebar.
- **Approved Fill / Success ink** (approved-bg, success-fg): "Confirmed" and "Approved" pills, and the goal-reached note.

### Secondary
- **Waiting Amber** (waiting-amber, waiting-bg): waitlist, pending, "Full · waitlist open" (a muted "Full" on a shift you already hold a spot on). Hours waiting for approval are mid-green tally marks (`--pending-a`, 3:1 on the card), with the number in words beside them.

### Activity tints
One per activity type, in `lib/activity-style.ts` (`TYPE_STYLE`, `typeGradient`), each with a Lucide mark: Food Bank #984726, Tutoring #434f94, Environmental #366847, Animal Care #79571f, Senior Care #73477d, Fundraising #953c53, Event Support #385f78, Health #196973: earthy, poster-like tints that sit on the paper. Every tint keeps white text at 6:1 or better. Used for the band at the top of a shift card, the shift sheet, `TypeMark`, card-edge stripes, sidebar dots, and bars that stand for a type or an activity (Hours by activity type, Top activities). Bands and marks look the same in light and dark; stripes, dots and bars go through `typeInk()`, which raises only the lightness on dark surfaces (`--tint-min`: 0.66 in the dark theme, 0.76 on the green frame), so it keeps its hue and 3:1. The type is always written next to the band, so colour never carries the meaning alone.

### Tertiary
- **Error Red** (error-red): error messages, invalid fields, "Not approved", destructive buttons. Nothing else.

### Neutral
- **Page** (page) behind everything; **Card** (card) for panels and popovers.
- **Ink** (ink) for main text, **Text 2** (text-2) for secondary text and nav labels (7:1), **Muted Ink** (muted-ink) for helper lines and icons.
- **Soft** (soft), **Surface step** (surface-step) and **Track** (track) for quiet fills and empty bars.
- **Line** (line) for every border and divider; **Input line** (input-line) one step darker for fields.
- **Slot filled / open** (slot-filled, slot-open) for slot marks; neutral, not green. Open marks are outlined and hold 3:1 on the card in both themes. The unfilled part of a tally is `--tally-open`, a step lighter.
- **Paper** (paper, paper-ink, paper-ink-2): the sign-in panel only; Frame Green in light, charcoal in dark.

The names in this file are friendly aliases; the Tailwind classes are: ink = `foreground`, muted ink = `muted-foreground`, line = `border`, input line = `input`, soft = `muted`, page = `background`, approved fill = `success-bg`, waiting amber = `warning` / `warning-bg`, error red = `destructive`; text-2, track, success-fg and slot-filled keep their names. Classes like `text-ink` or `bg-page` don't exist and silently draw nothing.

Dark mode swaps each token in the `.dark` block of `src/renderer/src/assets/main.css`. Use the token names (`text-text-2`, `bg-paper`, `bg-[var(--slot-filled)]`), never hex, except for the clipboard illustration, which stays paper-colored in both themes.

### Named Rules
**The Three Signals Rule.** Green means go or done, amber means waiting, red means wrong. Activity tints name a type, never a status. Everything else is neutral.

**The Selection Is a Step Rule.** The current sidebar row is one surface step up from the sidebar (frame-step in light) with a hairline and full-strength text, not a bright green or ink pill.

## Typography

**Body and UI:** Allo (a rounded sans built on Inter, OFL, bundled from @fontsource/allo, weights 400 to 700), with its standard two-storey "a", which stays apart from "o" at small sizes (the round `ss01` one was dropped 2026-12-22). Tabular numbers are off in print: a PDF loses the text behind alternate glyphs. The root size is 17px (106.25%), one step above the browser default, so every rem size and spacing in this file renders about 6% larger; check the 960x640 window after layout changes. **Serif:** `font-serif` (Sitka Heading → Georgia), only for the sign-in headline, the clipboard title, the certificate title and the name on it, the day and time on the activity page's band, and the volunteer's name and initials on My profile. **Hand:** `font-hand` (Ink Free → Segoe Print), only for the names written on the clipboard sheet; Windows ships it, so it stays offline. **Mono:** system mono only for certificate codes, keycaps and the clipboard illustration. Counts, dates and chart labels are Allo with tabular numbers (changed 2026-12-21: small mono beside the rounded sans read as a dev tool).

### Hierarchy
One scale, defined in `@theme` in `assets/main.css`; each step carries its own line height and tracking, so a role is one class. No raw pixel sizes, and no `tracking-*` on top.

| Role | Class | At the 17px root | Used for |
|---|---|---|---|
| Display | `text-4xl font-medium leading-none` | 45px | the last six months’ hours on Impact, the hours on a review card |
| Stat | `text-3xl font-medium leading-none` | 32px | stat cards |
| Headline | `text-xl font-medium` | 22px | the page title, with its subtitle on the same baseline |
| Title | `text-lg font-medium` | 19px | panel, dialog and day headings |
| Item | `text-base font-medium` | 17px | a shift's name on a card or agenda row |
| Reading | `text-base leading-relaxed` | 17px | descriptions, help answers, email bodies (65ch at most) |
| Body | `text-sm` | 15px | everything else |
| Label | `text-xs` | 13px | captions, dates beside titles, table column heads (medium, muted) |
| Tick | `text-2xs` | 12px | chart axes, initials; nothing smaller |

### Named Rules
**The Lined-Up Numbers Rule.** Hours, dates, times, counts and stats use tabular numbers.

**The Medium Rule.** Titles are medium (500). Semibold is only for today, unread items and certificate totals.

**The One Title Rule.** One headline per screen, in the page header.

## Layout

A 240px sidebar in Frame Green (the canvas colour in dark): the brand with the organization name under it; "Menu" with the everyday pages (volunteers also get Notifications, with an unread count); "Coming up" (the volunteer's next four shifts) or "Open shifts" (a coordinator's next four), each with its activity-type dot and a date; then, pinned to the bottom, Help (with a ? keycap) and the account row. The account menu opens upward and holds the occasional pages (My profile; Email outbox, Audit log, Settings for admins), the Theme submenu (Dark, Light, Match Windows) and Log out. To the right, a scrolling work area.

Every screen starts with a 64px page header: title and subtitle on one baseline at left, one or two buttons at right, a bottom border. The body is centered, at most 1200px wide, with 32px padding; a narrower reading column (760, 900, 1000px) starts at the left padding instead, on the same edge as the title.

The volunteer home ("Agenda", chosen 2026-12-13) is one 760px column titled "Your week", never a greeting: the hours line, any shifts owed hours, a 7-day strip, then the agenda. It reads the same at 960px. Impact opens with what needs doing: Shifts that need people beside the review stack (1.15fr / 1fr), then three stat cards, then the month chart beside Top activities. 16px gaps throughout.

## Elevation & Depth

Flat. Depth comes from the page/card step and hairlines. Shadows only for: the review stack (they are physical objects), the clipboard on sign-in, and floating menus, sheets and dialogs. Outline buttons and fields carry a barely visible `shadow-xs`; add no other.

## Motion

Motion explains a change; it never decorates. Curves: `ease-snappy` and `ease-glide` in `main.css`.

**Only opacity and transform move** (translate, scale, rotate). No layout property ever animates (width, height, grid tracks, margins), and no keyframe animates paint (clip-path, filter, background, stroke). A reveal slides a clipping window (`.wipe`) while its `.ink` child counter-slides, so the content holds still. Colour feedback (hover, focus, current row) is instant: a colour transition runs on the main thread and dropped frames when it overlapped a page render. The pending button's clip-path is the only paint transition. `npm run test:gate` measures this on every screen.

### Motion timing

Every duration and delay is a token in `main.css` (the `@theme static` block and the `:root` block after it). JS-timed motion reads the same tokens through `motionMs()` and `step()` in `lib/motion.ts`. `tests/unit/motion-timing.test.ts` fails on a timing written anywhere else, and on any break of these rules:

- **Feedback is 100ms or less.** Whatever is under the pointer answering a hover, press or focus uses `duration-feedback`, which is also the default for a bare `transition`. Press is `scale-[0.97]` (not on focus-visible); hover darkens a field's edge to `text-2`; menu items fill `foreground/10` while pressed.
- **A page transition is done within 1000ms**, delay included (`animate-page` is 200ms; a list refresh holds the old picture for at most `--view-transition-cap`, 800ms).
- **A wait shows itself.** Every action that sends something shows a spinner (`<Button pending>`; `<AlertDialogAction pending>` keeps its dialog open until the work is done). Every load sits in a `Loader`.

| Token | ms | Used by |
|---|---|---|
| `feedback` | 100 | buttons, chips, choices, cards, sidebar and table rows, tabs, inputs, checkboxes |
| `exit` | 100 | menus, selects and tooltips closing |
| `pop` | 150 | menus, selects and tooltips opening; dialogs closing; the Help and System panels fading in |
| `change` | 200 | dialogs opening, More options, sign-up progress, the sign-in tally filling, a button turning into its spinner |
| `leave` | 260 | a reviewed hour log flying off (the queue waits exactly as long) |
| `travel` | 300 | meters and bars filling, a review log row arriving |
| sequences | | `--enter-gap` 45, `--figure-gap` 40, `--count-up` 700, `--meter-*` 120 + 50, `--bar-*` 240 + 60, `--tile-*` 120 + 14, `--tally-*` 120 + 32, `--sign-*` 900 + 640, `--tooltip-delay` 250 |

### Where it moves

- **Never animated:** the sidebar selection, keyboard actions, search results, theme switch. Card hover is an instant border colour change, never a lift.
- **Page change:** the work area fades in and rises 4px (200ms, `animate-page`), keyed by path.
- **Handled objects:** a reviewed hour log flies off left or right with a stamp (260ms). Both stay still with reduced motion.
- **Things you grab** (`lib/spring.ts`): the shift sheet moves on a spring tuned by damping ratio and response (Apple's two numbers): it re-targets from the current position and speed, so it can be caught mid-flight. Dragging tracks the pointer 1:1 from where it was grabbed; letting go projects the flick forward and settles on the nearest stop, with a little overshoot only after a flick (damping 0.8; keys and buttons settle at 1.0). Past an edge the drag rubber-bands. The sheet opens at damping 1.0 and closes at 0.8 / 0.3s, decided by where the flick is heading. Journey chips that change stage spring from their old column (FLIP). Reduced motion lands everything at once.
- **Press feedback:** pointer presses scale buttons to 0.97 and release, both in 100ms (`feedback`); a row that opens something presses to 0.985 (0.97 on a 690px row is a 21px shrink); keyboard presses stay still.
- **Fast exits:** menus, selects and tooltips enter in `pop` (150ms) and leave in `exit` (100ms); dialogs and their backdrops open in `change` (200ms) and close in `pop`. Popovers use `turnout-in` / `turnout-out` (main.css): tw-animate's offsets and trigger origins without its `blur(0)` filter.
- **List refreshes** (`withViewTransition`, type `refresh`): rows with a `viewTransitionName` slide to their new place in 220ms; a row that changed size travels by transform and scale at its final size (`flipGroups` in lib/utils.ts), never by width and height.
- **Once per login:** dashboard panels rise in a 240ms wave (45ms apart, capped at the ninth; the hours panel rises furthest, 10/8/6/4px down the page, and a day heading shares its first row's beat), and the page's own fade is skipped that visit so only one entrance plays; the approved tally strokes are drawn one after another, each scaling from the pen's start (uprights down from the top, the fifth across; 420ms `animate-tally`, 32ms apart, capped at the tenth) while the hours figure counts up; the "Who's going" tiles settle in as the first sheet of the session arrives (220ms `animate-tile`, 14ms apart, the delay capped at the tenth tile), and later sheets show them at once; on Impact the top row arrives first, in reading order: the shift list, then the review stack; then the stat cards rise and count; the month bars grow up from the baseline and the Top activities bars from their left edge (480ms `animate-grow`, scale only, 60ms apart). Every block is done inside 1000ms.
- **Figures never jump** (`components/count-up.tsx`): they count up from zero on the entrance (700ms, ease-out quartic), and after that a change rolls only the digits that changed, like an odometer (`Odometer`, 240ms `animate-roll-in`/`-out`, up when the number grew, down when it shrank), as on Reports totals when a filter changes and the sidebar counts after an approval. At rest only the current digits are in the DOM; screen readers get only the final value.
- **Card to page**: a Browse card's type band crossfades into the activity page's band at its final size (`<Link viewTransition>`, band named `band-<id>`, 260ms). The bands differ in size, and a size morph would animate width and height. The page draws at once from the card's copy (`state.preview`) and swaps in the fresh one, so it never flashes a skeleton. The page's own fade is off during the flight.
- **Sending** (`<Button pending>`): the button keeps its box and a clip-path pulls it into a circle its own height with a spinner (`change` 200ms in, `feedback` 100ms out), so nothing around it moves; the label stays for screen readers and `aria-busy` is set. Only the initiating button spins; conflicting actions disable without spinning.
- **Sign-up steps:** each step slides in a short way from the right (from the left on Back) as a view transition (`--vt-move` in, `--vt-leave` out, direction from `data-signup-direction`), while the picked shift travels as its own shared row.
- **Arrival:** a row that just appeared (a new hour log) holds a faint green wash and lets it go (the `flash-wash` utility: a 1600ms `animate-flash` on a `::before` layer, opacity only).
- **Sign-in:** the clipboard settles in once (600ms, a fade, 12px rise and slight scale). After a volunteer signs up, the next sign-in screen writes their first name onto the sheet's next open line (once, the same `animate-write` pen), so the sheet counts them in. The sign-in pages scroll in their own container with a stable gutter, so a growing error line never shifts the form sideways.
- **Who's going tiles:** "You" in primary, taken spots a 12% wash of slot-filled with an 18px person mark in slot-filled, open spots dashed.
- **Tooltips:** the first waits `--tooltip-delay` (250ms); neighbours open instantly.
- **The one celebration:** a new certificate prints top to bottom (700ms sliding window, `animate-reveal`).
- **Reduced motion:** every animation and transition is off (`animation: none; transition: none`), view transitions included, except that a pending spinner pulses its opacity in place (`--animate-pending-pulse`) so a wait still shows; springs land at once, the review stack never flies, and press scales are `motion-safe:` only.
- **Handled objects, timing:** the cards behind a reviewed log rise into its slot during the 260ms flight (not after), the thrown card fades late (`ease-glide`) so its stamp reads, and a keyboard review (arrow key, Enter) skips the flight.

### Interaction rules
- **Inline validation** (`useLiveCheck` in lib/hooks.ts): forms run the same zod rules as the backend (shared/schemas.ts) as people type. A field is judged once it has been left with something in it, or after a submit, then on every keystroke, and its error clears the moment it's fixed. A blank field is never flagged on blur: that would push the page down under the pointer. Rules zod can't see from one field (passwords match, no more hours than the shift) are checked here too. The backend still checks everything.
- **Undo over "are you sure?":** cancelling a sign-up or leaving a waitlist waits 5 seconds with Undo on the toast and on the button itself, then sends. Closing the toast or leaving the page sends it at once. Deleting an activity keeps its confirm dialog, since that really can't be reversed.
- **Leaving a changed form** (new or edited activity, My profile) asks "Leave without saving?" first; an untouched form never does. Logging out asks too.
- **A new page opens at its top** with its heading focused (no ring: it isn't a control), and the window is named "Page · Turnout".
- **Taking back an approval** is Reopen under Approved, and needs a reason, like sending hours back.
- **Progressive disclosure:** an activity's optional skills sit behind "More options" (open when editing one that has skills); its height changes at once and the contents fade and rise in (200ms, opacity and translate only); inert while closed.
- **Progress, not just a spinner:** the Impact review stack shows "N of M reviewed" with a bar. Loading shows the page's shape: `Loader skeleton="home"` matches the volunteer home's blocks.
- **Chunking:** certificate codes are grouped as ABCD-2345 while typed or pasted (`chunkCode`); counts use thousands separators.
- **Theme:** Dark, Light or Match Windows in a Theme submenu of the account menu; Radix keeps a submenu open while the pointer moves diagonally toward it.
- **Focus:** one opaque 2px outline in `--ring`, offset 2px (inset 2px on menu and select items, so a scrolling list never clips it): at least 3:1 on every surface in both themes. No translucent halos; primitives must not set `outline-none` without a replacement.
- **Toasts** stack newest on top, three at a time (Sonner), on the card surface with no coloured fill; the icon alone carries the status colour.

## Shapes

Cards, panels, empty states: 16px. The shift sheet: 24px top corners. Inline lists inside a card: 12px. Buttons, inputs: 6px. Sidebar rows: 8px. Sign-up toggles and badges: fully round. Slot marks 2px.

## Components

### Buttons
- **Primary:** Brand Green, white text. One per screen, top right (Sign up on Browse cards, Log hours on the volunteer home and Approve on the review stack are the exceptions).
- **Outline:** the page colour with a hairline border. Second actions, Send back, Find volunteers.
- **Ghost:** no fill. Add free times.
- **Destructive:** red, only inside confirm dialogs.
- **Demo account buttons** on sign-in are outline toggles with `aria-pressed`; the picked one gets an ink ring and a check.

### Brand mark
`components/brand-mark.tsx` (`BrandMark`), masters in `build/brand/` (`node build/brand/make.mjs`, then `npx electron build/brand/render.cjs` for the PNG/ICO/ICNS icons). **"Room for one more"** (2026-12-23, replacing the straight "Counted in" tally of 2026-12-10): four tally bars of different heights, like people standing together, in the current text colour, and the fifth stroke rising across them in primary green inside its own paper channel. The fifth is you. Geometry on 256: bars 30 wide with 20 gaps and round ends, all standing on y 228, tops at 48, 28, 46 and 20; the sweep 32 wide along `M25 153Q128 141 231 78`, in a 64-wide channel. Light on dark (the dark theme, the green frame) the bars thin to 28, as they read heavier (`--mark-bar`), and the sweep is the light green. One-colour use (stamps, single-ink print): the sweep takes the bar colour and the channel stays. The wordmark is "Turnout" in Allo 500 beside the mark (24 px mark: sidebar at 15px, sign-in at 17px). The app icon is the mark at 82% on a #fbf8f1 paper tile with 56/256 corners; at 16 px it is a separate drawing with bars and gaps on whole pixels.

### Slot marks (signature)
`components/slots.tsx`. `Slots` draws one 6x12px mark per spot (filled = slot-filled, open = a 1px slot-open outline), up to 20 marks; bigger shifts scale and never look full or empty unless they are. `SpotsRow` adds the words. `CapacityBar` (status.tsx) wraps them with the words above, amber when full.

### Shift card band
`TypeBand` (components/activity.tsx): a 64px band in the type's tint with its mark, at the top of every Browse card. On the activity page it is 96px and carries the shift's day and time in white serif (`text-2xl`, lining numerals), bottom left, so the band is never an empty stripe. Below it, "About this shift" ends with the same **Who's going** tiles as the shift sheet (at rest, no entrance), so the capacity isn't drawn twice on the page.

### Type marks in lists
Every row that names an activity starts with its `TypeMark`: 28px in dense tables (My hours, the volunteer record, Approvals from 1024px up, the ledger), 32px in Impact and Reports rankings, 36px on Activities, 40px on My shifts and the review card. The type or title is always written beside it.

### Volunteer home
One column, time first (`pages/volunteer/dashboard.tsx`). The sidebar omits its upcoming list on this screen.
- **Hours line**: the approved figure counting up, "of N h approved", the tally (`TallyMarks`, 35px groups: four strokes and the fifth across, the Turnout mark's gesture; approved in primary, waiting in `--pending-a`, the rest `--tally-open` (an open group still shows its fifth stroke, under the bars, so the tally always reads as the whole goal); whole marks only; goals over 50 hours scale so a mark is several hours, and the label says so), with "N waiting · N to go" in small type under the figure so the line stays one row at 960. At the goal that becomes a certificate link.
- **Needs your hours**: up to three finished shifts still owed hours, in the hours card under a hairline (one topic, one card), each a plain row whose primary Log hours button is the one loud thing on the page.
- **7-day strip**: today an ink ring with a bold label (green stays for actions); hover is a border change, never a lift; a filled dot for your shift, a ring for a suggested one; a day with something on it jumps to it, an empty day is inert.
- **Agenda**: your shifts and the suggested ones in one list, by day ("Today"/"Tomorrow" beside the date), each row a 4px type-tint edge, the time, title and place, then its action: your shift shows Confirmed or Waitlisted and a chevron at the row's end, and the whole row opens the shift sheet (it hovers, presses and takes the focus ring as one); a suggested one shows Sign up, with a muted line under it: "Suggested · " and the one strongest reason in words (`topReason`), never a score. If the time doesn't fit, a second line says "Check the time: …". A shift never appears twice.
- **Entrance**: once per login the sections and rows settle in 45ms apart (capped at eight), `animate-enter`; later visits are still.
- **Shift sheet** (`ShiftSheet`): rises from the bottom, 560px wide, a solid card with one soft neutral shadow (it floats over the page) and a grab handle; the title in Allo 500 beside the `TypeMark`. When and Where in a hairline list, then **Who's going**: one square tile per spot (about 44px, ten across in the sheet), "You" in primary, taken spots in slot-filled with a person mark, open spots dashed "Open"; over 40 spots it falls back to `SpotsRow`. Volunteers never see other volunteers' names. Add to calendar and Full details sit under a hairline at the bottom; only the middle scrolls, so the title and actions never scroll away. Drag down, Escape or the scrim closes it; the app behind is inert while it's up and focus returns to the row.

### My profile (volunteer)
Two columns from 1024px: a 320px identity card (sticky) beside the editable sections. The card: initials in the serif in an 88px muted circle with an offset hairline ring, an earned milestone between two drawn laurel sprigs ("New volunteer", "First hours logged", "10-hour volunteer", "25-hour volunteer", "Hour goal reached", from real approved hours, never invented), the name in the serif (`text-3xl`), the email, the goal meter with the approved figure counting up, then Approved / Waiting / Upcoming as hairline-divided rows with 16px line icons. Below 1024px the avatar sits beside the name. Sections: "What you like doing" as activity-type tiles (TypeMark, faded and greyscale when off, a check when on; selection is a surface step, never a green wash), "Your skills" as round toggles (a plus when off, a check when on), "When you're free" with a week map (Monday first, 6 AM to 10 PM track, free blocks in primary at 80%) above the editable rows, then "About you". A save bar sticks to the bottom of the column.

### Entries ledger (Reports "All entries")
`EntryLedger` in pages/admin/reports.tsx, chosen 2026-11-25 from three directions (a prototype in git history before 2026-12-01: Ledger, By volunteer, Stubs). Entries are grouped by month under a hairline header with the month in Title type and "N entries · H h" in muted mono-free label text. Each row: `TypeMark` (components/activity.tsx, the type's tint and Lucide mark in a 28px 8px-radius tile), the activity title with "volunteer · type" under it in muted, the date in `text-xs` (`fmtDay`), and the hours right-aligned in tabular 500 with a muted "h". Hover is a 4% ink fill, instant; no entrance motion, since people read it. Rows avoid page breaks when printed. Saving a PDF always prints in the light theme (ipc `reports.savePdf`).

### Add to calendar
`CalendarButton` (components/activity.tsx): outline, small, CalendarPlus icon, on My shifts rows and the activity page once signed up. On the volunteer home it lives in the shift sheet. Saves an .ics file and confirms with a toast showing the path.

### Suggested volunteers (admin activity page)
Below the roster while a shift is upcoming with open spots: up to five volunteers at a 50% match or better who haven't signed up, each with "N% match" in text-2, the strongest reason in muted text, and an outline Invite button (Send icon) that becomes a muted "Invited" with a check. Same scoring as the volunteer's own recommendations, but the reason is said about the volunteer ("Fits their Tuesday availability", "Interested in Food Bank") and is always one that earned points. A shift needing no skills never shows "No special skills needed" unless nothing else is in that person's favour.

### Shifts that need people (admin Impact)
One list (`shiftsNeedingPeople` in `shared/recommendations.ts`) of upcoming shifts with a free spot that are under half full or missing a skill: by week, then emptiest, then soonest. Five rows, each with its `TypeMark`, title, date, `SpotsRow`, "Still needs: …" and Find volunteers, then "and N more in Activities". A full shift that lacks a skill is left out, because nobody can be invited to it.

### Review stack (admin Impact)
Pending hour logs, oldest first, as up to three stacked cards (type mark, volunteer, activity, date, note, hours in 40px). Approve (or the right arrow while the stack has focus) throws the top card right with an "Approved" stamp; Send back (or the left arrow) asks for a 5+ character reason, then throws it left. A "Just reviewed" list keeps the last five decisions. Approving refreshes the chart, the stats and the tab badge. No undo: the backend can't reverse a review.

### Month chart
`MonthBars` (`components/month-bars.tsx`, labels from `monthBars` in `lib/chart.ts`), the same on Impact, Reports and the saved PDF. Bars start at zero, with the value written above each one and no axis or gridlines. Values are exact up to 6 bars, rounded from 100 up to 13 bars, and past that only the highest month is labelled. When a label isn't exact, that bar has a tooltip and a note says where the exact totals are. The month in progress is outlined over a 20% wash and says "so far". The year shows under the first bar and each January. The big figure always equals the sum of the bars; the all-time total is small, in the corner, when it differs. A hidden table carries the numbers for screen readers. It was a smooth line until 2026-12-27; people read values off the curve between months.

### Sign-up
Shift first, account last, in one centred column ("Type-led shifts", `prototypes/signup-look/VERDICT.md`, following `prototypes/onboarding/VERDICT.md`). Turnout, the organization and the Example data tag when applicable sit above four labelled progress segments (three without a shift). Steps slide forward or back, carrying the picked row with them. "Create an account without a shift" is offered on the first two steps only: past the plan, one stray click would throw the pick away. From the second step, Back sits at the left of the step's footer, opposite the main button. Nothing is written until account creation.

1. **Pick a shift.** The first eight of every upcoming open shift (`activities.preview`), ordered by `rankByPicks`: most picks met, then open before full, then soonest; a row that meets any pick says "Matches your picks". Type chips carry the same `TypeMark` as the rows. The chips have no visible Type and Day labels (their groups are named for screen readers), so they share the left edge of the headline, progress and list. Type and day picks become starting interests and availability (08:00-20:00), and the line beside the days says so. Each row has a 4px type-tint edge, tile, title, type and place, the description on one truncated line, slot marks, date and time range, then "Pick" or "Join waitlist" (equal widths) with the projected #N in amber. Three full rows fit at 960x640.
2. **Make a plan.** The full-width row now shows Change and your green slot ("You’d be #N of capacity") or your place on the waitlist. The row also lists "Skills that help", as the activity page does. Choose how you’ll get there ("Not sure yet" is an answer, and covers a remote shift) and who’s coming (each of them needs their own account and spot). Both answers are required. The plan is said back here and on the welcome toast. Picking another shift clears both answers.
3. **Set a goal.** 10, 20, 40 or 60 hours (20 by default), each as "About N shifts like this one", or three-hour shifts without a pick. Every approved hour counts, with no season or end date. The tally shows the picked hours as waiting unless the shift is full. Saved as the profile’s hour goal.
4. **Create your account.** The row sits above name and email side by side, then the password (show/hide and a thick three-part strength bar), so the submit button stays on screen at 960x640 with every error showing. The title is "Save your spot", "Save your place in line" or, without a shift, "Create your account". Creating the account joins the shift or waitlist through the normal rules.

### Welcome (first-run setup) and sign-in
Turnout is for any nonprofit. A fresh install opens on **Welcome** (direction C, chosen 2026-11-23): set up your organization (name, your name, email, password twice) or try the example organization as either role in one click. Once a real organization exists, Welcome is gone for good. While only the example is loaded, sign-in links back to it ("Set up your own organization", a quiet underlined link under a hairline, below the full-width outline "Create an account" button for new volunteers): the subtitle warns in amber that this removes the example data, a confirm dialog (safe button first) asks before deleting, and "Back to sign in" leaves everything as it was.

Both screens share the left panel (Frame Green in light): the brand, the serif headline "Every shift's sign-up sheet, in one place", and the sign-up-sheet clipboard (one labelled image, paper in both themes because it is an object, not a surface). The sheet fills itself once per app session: each name writes in left to right at an even pen speed (`animate-write`, 560ms linear, 640ms apart), and the moment it lands its slot mark fills from the bottom and "spots left" ticks down (`animate-tick`). Once the last name lands, a green tally stroke draws across the filled slot marks (`animate-strike`, 420ms scaleX from its left end, 160ms after), rising from the foot of the first filled mark to the top of the last, like the Turnout mark's. The sheet says "Saturday", never a date that goes stale; its small print is `text-sm`, because the sheet is zoomed to 0.8 at 1280x800; its shadow is a near-black green, which works on both panels. Then it rests; no loop. Reduced motion shows it finished.

While the example data is loaded, the bottom of the panel offers its accounts: "Riverside Community Partners" with an amber **Example data** tag, then "Try as a volunteer" (Maria Lopez) and "Try as a coordinator" (Dana Whitfield), each a tile on a foreground tint (large text moves them onto the light card, so they use foreground and text-2, never paper-ink) with an arrow that nudges 2px on hover. With them on offer, the panel shows the sheet or the explainer line, not both: under 760px tall the sheet steps aside and the line takes its place, so the tiles and the form stay in view. A real organization's sign-in has no tiles and the explainer returns. Hidden under 768px wide. Right: the form on the card surface, with the org name in the sign-in subtitle.

**The Example Is Labelled Rule.** The made-up organization never passes for a real one: its name only appears beside the Example data tag, and demo reset exists only while it is loaded.

### Navigation
Sidebar rows are 32px, 8px corners, 16px line icons (1.5 stroke), text-2 labels. Hover: sidebar-accent at 60%, a lighter step of the current row's fill. Active: sidebar-accent step plus an inset hairline, foreground text. Counts (Hour approvals, Notifications) are muted tabular numbers at the right, with a screen-reader word.

### Empty and Error States
Empty: dashed 16px box with a line icon, a title, one sentence, an optional button. Error: light red panel, "We couldn't load this page.", the reason, Try again.

## Do's and Don'ts

### Do:
- **Do** use tokens by name so dark mode works.
- **Do** keep green to the main action and one key figure; let activity tints name types.
- **Do** show capacity with slot marks, and put a type band on every Browse card.
- **Do** give every status a word as well as a color.
- **Do** have a one-line reason for every design and motion choice that the user could say to a judge. No reason, no choice.
- **Do** give cut-off text a way to be read in full (a `title` or the detail page), and keep icons in a flex row `shrink-0`.
- **Do** read the organization's name from `useSession().org`, never a constant.

### Don't:
- **Don't** wash page backgrounds in green, use Frame Green outside the sidebar and the sign-in panel, or use an activity tint for a status.
- **Don't** use amber for anything but waiting, or red for anything but errors.
- **Don't** add shadows to cards at rest, or nest panels.
- **Don't** use the serif or the hand face outside the places listed above.
- **Don't** animate layout properties (height, width). A bar grows by scale, as Top activities does.
