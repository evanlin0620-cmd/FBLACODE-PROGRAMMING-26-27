---
name: Turnout
description: Warm paper by day, warm charcoal at night, and a sidebar that is deep green by day and near-black at night. Shifts are coloured flyers with big dates and tear-off tabs.
---

# Design System: Turnout

Values live in `src/renderer/src/assets/main.css` and most shared pieces in `components/kit.tsx`. Update this guide when the code changes.

## Overview

The idea is a notice board. Lighter panels sit on warm paper or warm charcoal. Bottle green frames the page and the flyers carry the strong colours. You sign up by pulling a tab off a flyer.

The rules that matter most:

1. **Flyer colour means the kind of activity.**
2. **Lead with the number or date people came for.** Use the heading when there is neither.
3. **One slab per page at most.** Save it for the task that can't wait.
4. **Give panels a hairline edge.** Use space and dividers inside and keep panels at one level.
5. **Pair the pull-tab with a button.** The button serves keyboard and screen reader users.
6. **Write every status in words.** Marks and colours can reinforce the words.

Designed at 1280x800. 960x640 is the smallest window. Ctrl and + zooms to 144%, which leaves that window 667x444: below 808px (`max-md:`, so from 120% zoom) two-pane grids stack, rows put their buttons under the title, and the calendar folds to four days across.

## Which piece when

All from `components/kit.tsx` unless a file is named.

| You need | Use | Notes |
|---|---|---|
| A page | `Page` > `Masthead` > content > `Section`s | `Masthead` sets the window title and holds the `h1` |
| A shift someone might open or act on | `Flyer` inside `Flyers` | three across, two below 1024px, one below 808px (the smallest window zoomed in) |
| Sign-up on a flyer | `Flyer onJoin={reload}` | adds the button and the pull-tab together |
| Another action on a flyer | `Flyer action={<Button size="sm">}` | one button |
| A list where each line is about a shift | `Rows` > `Row` | date tile, title, `meta` line, then status words or buttons |
| A heading for a week, month or day | `Group` | goes around `Rows` or a `Panel` |
| A form, table, chart, text, or a list of people or messages | `Panel` | lists inside use `<ul className="divide-y">`, rows `px-5 py-4` |
| A calendar of whole weeks | `Board` with `MiniFlyer`s | `look`: `solid`, `outline` (suggested), `past` |
| Four weeks on one line, to pick a day | `Ruler` | |
| Filter by kind of activity | `TypeKey` | also the colour key |
| Two to four views of one page | `Switch` | |
| A big date | `DateMark` | on flyers only |
| A date in a row or the sidebar | `DayTile` | `sm` or `md` |
| How many spots | `TearTabs` with `spotsText(a)` or `spotsLabel(a)` | never the tabs alone |
| A shift opened over the page | `FlyerSheet` (`flyer-sheet.tsx`) | the volunteer home |
| Who has a spot | `WhoIsGoing` (`who-is-going.tsx`) | the shift page and its sheet |
| Hour logs checked one at a time | `ReviewStack` (`review-stack.tsx`) | the coordinator home |
| Progress to an hours goal | `TallyMarks` (`journey.tsx`), or `Meter` (`meter.tsx`) | |
| Hours by month | `MonthBars` (`month-bars.tsx`) | home, Reports and the PDF |
| A number that can change | `CountUp` (`count-up.tsx`) | |
| A link in text or a section heading | `TextLink` | |
| Loading, an error, nothing there, a long list | `Loader`, `EmptyState`, `ShowMore` (`page.tsx`) | |

## Colors

Use the Tailwind names (`bg-card`, `text-text-2`) so dark mode follows. The clipboard, certificate and "yours" tab have their own ink.

| Token | Light, dark | For |
|---|---|---|
| `background` | #f6f2ea, #161412 | the page |
| `card` | #fffdf9, #1f1c18 | panels |
| `popover` | #fffdf9, #25211c | menus and dialogs |
| `foreground` | #1b1f19, #f0ebe1 | main text, also the ink on cards, popovers and quiet fills |
| `text-2` | #4a4439, #c9c0b3 | details |
| `muted-foreground` | #5f594d, #a79d8f | captions and quiet marks |
| `primary` | #163a2a, #e6f0e6 | the main button, today, a chosen option, chart bars |
| `primary-foreground` | #ffffff, #10201a | ink on the main button |
| `accent` | #ebe5d9, #2e2923 | hover |
| `secondary`, `muted` | #e9e3d6 / #ebe6db, #2b2721 / #27231e | quiet fills |
| `track`, `tally-open` | #dfd8cc / #b3a999, #38332d / #665f56 | empty bar, open tally |
| `border` | rgb(60 45 25 / 0.14), rgb(255 240 220 / 0.12) | hairlines and dividers |
| `input` | rgb(60 45 25 / 0.58), rgb(255 240 220 / 0.44) | field and outline button edges |
| `field` | #fffefb, #161412 | inside a field |
| `ring` | same as `primary` | focus |
| `destructive` | #a32116, #ff8f7d | errors, sent back, deleting |
| `warning` on `warning-bg` | amber | the Example data tag, a caution |
| `success-fg` on `success-bg` | green | "just created" notes, the toast icon |

Contrast in light / dark, worst of page and panel in each theme. The input edge is measured after compositing it on the surface. Button text is measured on the button fill.

| Pair | Light / dark |
|---|---|
| `foreground` | 14.97:1 / 14.28:1 |
| `text-2` | 8.64:1 / 9.43:1 |
| `muted-foreground` | 6.22:1 / 6.35:1 |
| `destructive` | 6.75:1 / 7.66:1 |
| `input` edge | 3.49:1 / 3.97:1 |
| `primary-foreground` on `primary` | 12.55:1 / 14.45:1 |

Panel fills are about 1.1:1 against the page. The hairline helps group content. Controls have their own edges.

### The green frame and the slab

- `.green-frame` is the sidebar, and the left side of sign-in and setup (#143726). Nowhere else. In dark it is near-black (#0f0d0b) with the page's own tokens and a hairline at its edge: no green, and not pure black, which glares against light text.
- `.slab` is a block of green inside a page (#163a2a; in dark a lifted green, #1f4735, with the same light ink). Today only the log-hours form on My hours is one, and only when there are hours to log.

Both re-aim tokens for text, buttons, fields and focus (the frame only in light). Put signed-out form errors on the task side. `ExampleTag` carries its own warning fill and ink.

### Flyer colours

Set `data-activity={activity.type}` for paper (`--p`) and ink (`--i`) in both themes. Put `.paper` on the surface inside to paint it and set the text and control colours.

| Kind | Paper | Ink | Contrast |
|---|---|---|---|
| Food Bank | #f4693b | dark | 5.5 |
| Tutoring | #2f49d1 | white | 7.0 |
| Environmental | #1f7a48 | white | 5.3 |
| Animal Care | #f5b82e | dark | 9.4 |
| Senior Care | #c9a4f2 | dark | 8.0 |
| Fundraising | #f48fb1 | dark | 7.5 |
| Event Support | #86c5ea | dark | 8.9 |
| Health | #0d6e74 | white | 6.0 |

- Text on paper is always full ink. There is no quieter tone on a flyer: `text-2` and `muted-foreground` become the ink.
- Allowed on flyers, date tiles, the colour key, and bars or dots that stand for a kind.
- Some papers are pale against the page. In light mode Animal Care is 1.60:1 on the page and 1.26:1 on `track`. Label coloured bars with their name and value.
- A chart bar on `track` uses `--bar`, not `--p`: the same colour, lifted in dark mode for Tutoring, Environmental and Health so each is at least 3:1 there.
- Each kind also has a Lucide icon in `lib/activity-style.ts` (`TYPE_STYLE`). Say the kind in words too, on screen or as `sr-only`.

## Typography

**Allo** does the work at weights 400 to 800. Use the Sitka or Georgia serif `.type-display` at most once per screen. It appears in the sign-in and setup welcome and for the name on My profile and on a coordinator's volunteer record. `nameSize()` steps long names down, so set names with it. Task headings stay in Allo. The certificate title and name and the profile initials use `font-serif`. Use handwriting on the clipboard and mono for codes, keycaps and technical errors.

The root size is 17px, so every rem size and gap is about 6% larger than it looks in the code.

| Role | Class | Used for |
|---|---|---|
| Figure | `type-figure` with a size | the number a page is about, 4.5 to 5.5rem; dates through `DateMark`, up to 9rem |
| Page | `type-page` | the `h1` in `Masthead`, 2.1 to 2.75rem, weight 800 |
| Display | `type-display` | a welcome or a person's name, 2.25 to 3rem, weight 400 |
| Section | `type-section` | `Section` and panel headings, 1.5rem, 700 |
| Name | `type-name` | a shift or person on a flyer or small panel, 1.25rem, 700 |
| Group | `text-lg font-bold` | a week, month or day (`Group` does it) |
| Row title, reading | `text-base` | descriptions, help answers; at most about 65 characters wide |
| Details | `text-sm` | everything else |
| Marks | `text-xs`, `text-2xs` | captions, chart labels, months on tiles. Nothing smaller |

- No raw pixel sizes. Each `text-*` step in `@theme` carries its line height and tracking.
- Put the unit beside a figure in `text-sm font-semibold`, never at the figure's size.
- Weights: 700 to 800 for headings and figures, 600 for status words and buttons, 400 for reading.
- Hours, times and counts use `tabular-nums`, so columns line up and digits roll in place.
- The headline says the answer when there is one: "3 shifts coming up", "You're on for Saturday". Otherwise it is the page's name. `sub` is one line, only when the page needs explaining.
- One `h1` per page. Sign-in and setup put the serif welcome in an `h2` on the green side.

## Layout

- `Page` is at most 1200px wide with 32px sides (24px below 1024px). Everything starts at its left edge.
- The sidebar is `w-60` (255px), or `w-52` (221px) below 1024px. The breakpoints read the window, not the page.
- Main content straight after the `Masthead`. At most three groups above the fold at 1280x800.
- `gap-5` between flyers and panels side by side, `p-6` in a panel, `mt-8` between groups, `mt-14` between sections. The last two are built in. Sections are separated by space, not rules.
- Two columns: halves, or `grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]`. Always `minmax(0,…)`: a bare `1fr` grows to its widest child and overflows.
- Keep form fields within about 640px.
- Short windows (`max-height: 720px`) tighten the top spacing.

**Shape.** Flyers, panels, dialogs and empty states share one corner, `rounded-flyer` (1.25rem). A flyer is rounded at the top and ends in its tabs. Buttons, chips, `Switch` and sidebar rows are fully round. Fields are `rounded-md`; a search or filter above a list is `rounded-full`, so it doesn't read as part of a form.

**Depth.** Keep panels flat. The review pile uses a soft shadow to separate overlapping cards. The clipboard, held tab, menus, selects, dialogs and toasts can also have shadows.

## Components

### Buttons
`ui/button.tsx`. `default` is the main action, one per view. The exception is one action repeated on each flyer or row (Sign up, Approve). `outline` is a second action, `ghost` a quiet one, `destructive` only the confirming button in a dialog. Use `pending` on anything that sends something. Arrows only on Back, Earlier and Later, and links back to a list.

### Flyers
`Flyer` holds the big date, name, time and place, then status, spots, action and tabs. `FlyerPrint` takes the activity icon and makes it a faint picture cropped by the upper-right edge. The print travels as a square when the flyer changes shape. Use `to` to link the paper, and pass `preview` to fly to the shift page. Only the clicked flyer gets named for the trip.

A finished or cancelled shift gets no tabs, so it never looks open.

### Tear-off tabs
`TearTabs` is one tab per spot. A hanging tab is free, a short stub is taken, a dark tab is yours and hangs at the right, where the pulled one was. Past 20 tabs it scales, and only looks full or empty when it is. It is `aria-hidden`, so the words beside it carry the count. Use it for nothing but spots.

### The pull-tab
`pull-tab.tsx`. `usePull` holds one sign-up, shared by the tab and `SignupButton`, so both do the same thing and only one request is ever sent.

- The tab follows the pointer 1:1. After 52px it comes loose and says "Let go to sign up".
- Letting go of a loose tab signs you up, and so does a click on it, which plays the same pull as the button. A short pull, pushing it back, a flick up, Escape, scrolling and a lost pointer all put it back.
- The button that takes Sign up's place ignores the mouse for 700 ms, so a double click can't cancel. The same goes for Undo and the waitlist buttons.
- A pointer click on the button plays the pull. On success the tab flies to My shifts and the Notifications count updates.
- A full shift has no pull-tab, only Join waitlist. If someone takes the last spot mid-pull, the message says so before giving the waitlist place.

### Flyer sheet
A flyer that rises over the volunteer home. Drag it down, press Escape, or click the X or the scrim to close it. The app behind is `inert`, Tab stays inside, and focus goes back to what opened it.

`WhoIsGoing` on the sheet and shift page gives the headcount and marks your own confirmed place. Other people are anonymous. Shifts over 15 spots show the count alone. The section disappears once a shift starts or is cancelled.

### Review stack
Up to three hour logs, oldest first. Approve sends the card right. Send back asks for a reason and sends it left. The arrow keys make the same decisions without the throw. Reopen an approval with a reason. The latest decision has its own reserved line, and the stack sits in its own column, so checking hours or opening Send back never moves the flyers beside it.

### Hours
- `TallyMarks` shows whole marks in fives. Use `primary` for approved, `--pending-a` for waiting and `--tally-open` for the rest. Write the totals beside it. Large goals use more than one hour per mark.
- `MonthBars`: bars start at zero with the value on top, no axis or gridlines. The month in progress is paler, outlined and says "so far". When a label is rounded, a tooltip has the exact number. `ChartTable` gives screen readers the figures.

### Frame, sign-up and sign-in
- Sidebar: the current page is a pale pill with dark text (green by day). Counts are plain numbers with a screen-reader word. The next three shifts sit under the links, except on the homes, which already show them.
- Sign-up picks the shift first and makes the account last. The steps are listed in the sidebar, and the picked flyer travels along beside the form. Nothing is saved until the last step.
- Sign-in and setup share `Door` (`pages/login.tsx`). The green side clips the next open shift to a clipboard, or shows eight kinds of work when there is none. Short setup windows hide the clipboard.
- The clipboard writes occupied lines, then updates the remaining spots and tabs as each line lands. Only the example shows names, and `EXAMPLE_NAMES` must match the order of the seeded sign-ups by interest in `db/seed.ts`. Other occupied lines get an unreadable pen scribble. The example carries `ExampleTag`.

### Volunteer card
My profile leads with initials, name, email and a milestone. Laurels flank the milestone once hours are approved. The card also shows progress to the goal, waiting hours and upcoming shifts.

### Forms
- Every field is a `FormField` with a visible label. A search box may use `aria-label`.
- `useLiveCheck` runs the backend's own zod rules while people type. A field is judged once it is left with something in it, or after a submit. Its error clears the moment it is fixed. An empty field is never flagged on leaving it: the page would jump under the pointer.
- A changed form asks before it is thrown away (`UnsavedChanges`).
- Undo beats "are you sure?". Cancelling a sign-up waits five seconds with Undo. Every screen says it's cancelled at once (`lib/leaving.ts`), and the message stays up when the page changes. Deleting keeps its dialog, since it can't be taken back.

### Certificate and brand mark
- Before it’s created, `CertificateView` with no code is the preview: the same paper with the real shift rows, a dashed edge and “Preview, not valid”, kept off the printed page. Buttons and notes sit above the paper, never on it. With no approved hours there is no paper, only what’s missing and a Log hours button. Creating it reveals the real one over the preview with the issue date and code.
- `BrandMark` is "Room for one more": four tally bars and a fifth stroke rising across them. The fifth is you. The masters are in `build/brand/`. Light on dark, the bars thin from 30 to 28, because they read heavier.

## Motion

Motion explains a change. Animate opacity and transforms, with the pending button's clip-path as an exception. Bars grow by `scale`. Hover and focus colours change at once. `npm run test:gate` measures the animated properties.

Curves: `ease-snappy` (things arriving) and `ease-glide` (things already on screen moving to a new place).

### Motion timing

Every duration and delay is a token in `main.css`: the `@theme static` block and the `:root` block after it. JS reads the same tokens through `motionMs()` and `step()` in `lib/motion.ts`. `tests/unit/motion-timing.test.ts` fails on a time written anywhere else, and on a break of these rules:

- **Feedback is 100ms or less**: hover, press and focus use `duration-feedback`, the default for a bare `transition`.
- **A page change is done within 1000ms**, delay included.
- **A wait shows itself.** Every action that sends something shows it is busy, and every load sits in a `Loader`.

| Token | ms | For |
|---|---|---|
| `feedback` | 100 | buttons, chips, flyers, tabs, fields |
| `exit` | 100 | menus, selects and tooltips closing |
| `pop` | 150 | the same opening; dialogs closing; an answer or message unfolding |
| `change` | 200 | dialogs opening, a button turning into its spinner |
| `leave` | 260 | a checked hour log flying off (the queue waits exactly as long), a tab torn off |
| `travel` | 300 | a meter filling, toasts moving |
| `--vt-move`, `--vt-shared` | 220, 260 | rows sliding; a flyer flying to its page |
| `--vt-leave`, `--vt-arrive` | 150, 180 | a row leaving; a row arriving, after `--vt-arrive-delay` (100) |
| `--view-transition-cap` | 800 | the longest a refresh may hold the old picture |
| `--pocket` | 420 | a pulled tab flying to My shifts |
| `--count-up` | 700 | a number counting up |
| `tally-start`, `tally-gap`, `tally` | 120, 32, 420 | first stroke, spacing between strokes, stroke drawing |
| `sign-start`, `sign-gap`, `write` | 900, 640, 560 | first clipboard line, spacing between lines, pen wipe |
| `strike` | 420 | the fifth stroke crossing the clipboard's tally |
| `settle` | 600 + 80 delay | the clipboard settles onto the board |
| `tick` | 260 | a changed count, receipt or sign-up step |
| `tile-start`, `tile-gap`, `tile` | 120, 14, 220 | first place, diagonal spacing, place arrival |

Sequences use `step(name, i)` to add `--<name>-start` and `i` times `--<name>-gap` for `enter`, `meter`, `bar`, `tally`, `sign` and `tile`. The first tooltip waits `--tooltip-delay` (250ms). Named animations live in `@theme inline`.

### Which motion when

| When | How |
|---|---|
| An ordinary page change | the shell raises it 4px with `animate-page` and no fade |
| First home after login | `useWelcome()` gives the home a staggered entrance in place of the page rise. Figures count from zero, the volunteer's approved tally draws. The coordinator's Hours given sits below the window, so its figures and bars wait until it is scrolled into view |
| First clipboard per launch | `animate-settle`, then `animate-write` with `step('sign', i)`. `animate-tick` updates the spot count. Meanwhile four tally bars are drawn at the sheet's foot, and as the last name lands `animate-strike` crosses them into the Turnout mark |
| First eligible Who’s going grid per launch | `animate-tile` with `step('tile', i)` sweeps diagonally across the places when keyboard focus is out of the way |
| First populated hours report per launch | if unfiltered, the total counts from zero and bars by activity type grow |
| A number or small fact changes | `CountUp` rolls changed digits. `animate-tick` acknowledges a logged-hours receipt or a sign-up step |
| Hours change on the same tally | Changed approved or waiting marks redraw over the old strokes with `animate-tally`. A resized tally swaps in place |
| A list changes after an action | `withViewTransition(q.reload)`, with a unique `name` on each `Row` |
| A row was just added | `fresh` on `Row`: a wash that fades |
| A flyer opens its page | `preview` on `Flyer`, or `useFlight()`. `useBack()` flies it back |
| Something is dragged | `Spring`, `rubberband`, `project` and `velocityTracker` in `lib/spring.ts`. It can be caught mid-flight and keeps its speed |
| A press | `scale-[0.97]`, or `0.985` on a whole flyer, always with `motion-safe:not-focus-visible:active:` |
| A send | `<Button pending>`: the button keeps its box and shrinks to a spinner |
| A new certificate | `animate-reveal` wipes the issued page down over its preview (700ms, `ease-glide`) |

Keep the sidebar selection, search results and theme switch still. Skip the flyer flight and review throw when using the keyboard.

### View transitions

- **The page under a view transition swaps at once.** Hide the old `root` picture and use normal blending on the new one to avoid a white flash.
- Only elements with a `viewTransitionName` move. Names must be unique on the page.
- A flyer in flight (class `shared`) uses normal blending too, because the added pictures glowed. Its new picture covers the old one within 100ms.
- Groups that change size travel by transform and scale (`flipGroups` in `lib/utils.ts`). On My shifts, week headings and panels travel with their rows.

### Reduced motion

Every animation and transition is off, view transitions included. Springs land at once, the review stack and pulled tab don't fly, and presses don't scale. A spinner pulses in place, so a wait still shows.

## Accessibility and print

- **Focus** is one opaque 2px outline in `ring`, 2px outside the control. It sits inside on list rows, flyers and menu items, so an edge never clips it. Never write `outline-none` without a replacement.
- The shell scrolls a new page to the top and focuses its `h1` if focus is outside the content. Back (the button, Alt+Left, the mouse) returns to the same scroll and the link that was opened; `useKept` keeps a page's filters.
- `Ruler` and `TypeKey` are one Tab stop each, with arrow keys inside.
- Messages sit in the sidebar's foot, so they never cover a button on the page. `useKeepFocus` restores focus after a control disappears.
- An accessible name starts with the visible label ("Sign up for Creek Cleanup"), so voice control finds it.
- Cut-off text has a `title` or a page where it can be read in full.
- **Print:** `data-print-hide` hides screen-only parts. Reports and certificates print in the light theme. Special number shapes are off on paper, because a PDF loses digits set with them.

## Do's and Don'ts

**Do**
- Reuse a piece from the table above before making a new one.
- Check dark mode, and 960x640 as well as 1280x800.
- Read the organization's name from `useSession().org`.
- Have a one-line reason for every design choice that the user could say to a judge.

**Don't**
- Use red for anything but errors, sent-back hours and deleting, or amber for a waitlist. Waiting is a word.
- Add shadows beyond the depth exceptions, gradients, glows, tilted flyers, coloured left borders or hatching.
- Add a small label above a heading, a row of number cards, or an icon in a tinted box.
- Join words with dots. Use a comma or a sentence. The window title is the one exception.
- Add type bands, slot marks or status pills.
- Show volunteers a match score or another volunteer's name.
