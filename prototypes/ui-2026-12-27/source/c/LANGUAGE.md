# Noticeboard (prototype variant C): how to make the remaining screens

**Idea.** The app is a wall. Shifts are flat-colour flyers with tear-off tabs; a torn tab is a taken spot. Time runs through every page: big day numbers, weeks, calendars. Everything that isn't a shift is plain white paper on the wall. Ink (near-black, near-white in the dark theme) does all the work: buttons, focus, the current page, today.

Look at `core/volunteer-home.tsx`, `core/browse.tsx` and `core/hours.tsx` first, then the pictures in `prototypes/ui-2026-12-27/shots/c/`.

## Where code goes
- Put your pages in your own file (`volunteer.tsx`, `admin.tsx` or `other.tsx`) or a new folder beside it (`c/volunteer/…`), and add each route to that file's `pages`. The key is the route path from `App.tsx`.
- Import from `./kit`. Don't edit `kit.tsx`, `theme.css`, `shell.tsx`, `index.tsx` or `core/`: others are working too. A piece only you need stays in your file.
- Take data, forms, validation and dialogs from the current page (`src/renderer/src/pages/…`): copy the logic (`useQuery`, `useMutation`, `useLiveCheck`, `FormField`, `UnsavedChanges`), then lay it out again. Never drop a feature, error message, label or empty state the current page has.

## Every page
```tsx
<Page>
  <Masthead title="My shifts" actions={<Button asChild>…</Button>}>3 shifts coming up</Masthead>
  …
  <Section title="Past shifts" aside={<TextLink to="/hours">My hours</TextLink>}>…</Section>
</Page>
```
1. `Masthead` is the only h1. Say the answer in it when there is one ("30 hours to go", "2 people are waiting for hours"), built from real data; otherwise the page's name. One line of `sub` at most, only if the page needs explaining. `title` names the window.
2. The main thing comes straight after it, with no box around it.
3. `Section` for each further part (heavy rule, heading, a quiet link at the right). Two or three per page.
4. One default (ink) button per view, in the masthead or on the main thing. The rest are `outline` or `ghost`.
5. `Loader` for loading and errors, `EmptyState` for nothing there.

## Pieces (`kit.tsx`)
| Piece | Use it for |
|---|---|
| `Poster` | a shift you might open or act on. 2 or 3 across (`grid-cols-[repeat(3,minmax(0,1fr))] gap-5`). `flag` = the strip on top, `wide` = text beside the title, `action` = one button |
| `MiniPoster` | a shift in a `Board` cell: `solid`, `outline` (suggested), `past` |
| `Board` | a calendar of whole weeks |
| `Ruler` | four weeks on one line, to filter by day |
| `DateMark` | any date that leads a row or panel. `size` 2.5rem in rows, 5rem on flyers, up to 11rem once per page |
| `TearTabs` | spots. Always next to `spotsText(a)`; `height` 9 in cells, 14 in rows, 28 on flyers, 44 at full size. Never for anything else, and don't use `Slots` or `CapacityBar` |
| `Sheet` | white paper for forms, lists and tables. Rows are `<ul className="divide-y">` with `px-5 py-4` |
| `Switch` | 2 to 4 views of one page (instead of tabs) |
| `TextLink` | a link in a sentence or section heading |
| `Door` (`core/login.tsx`) | signed-out pages: board on the left, task on white at the right |
| `HourSlip` (`core/hours.tsx`) | one hour log a coordinator can act on |
| `groupBy`, `weekOf`, `weekName`, `weekRange`, `dayWord`, `longDay` | dates and week groups |

**Colour surfaces.** `data-poster={activity.type}` on a wrapper sets the colour; `className="c-paper"` inside it paints the surface and fixes text, buttons and focus. A small swatch is `bg-[var(--p)]`. `className="c-ink"` is the dark slab for the one thing that can't wait; at most one per page.

**A row with a date** (shifts, hours): colour block with a `DateMark` at the left, text in the middle, status or action at the right. Copy `Line` in `core/admin-activities.tsx`.

**A list over time**: week name in a sticky left column (`grid-cols-[8.5rem_minmax(0,1fr)] lg:grid-cols-[12rem_minmax(0,1fr)] gap-6`), items at the right. Copy it from `core/browse.tsx`.

## Type
Allo only. `c-h1` (in `Masthead`), `c-h2` (in `Section`), `c-title` for a name on a flyer or panel, `text-base` for reading, `text-sm` for details, `text-xs`/`text-2xs` for marks. `c-num` with a `text-[7rem]`-ish size for the one number a page is about, its unit beside it in `text-sm font-semibold`. Jump sizes; don't use three that are close together.

## Do
- Soft cut paper: `c-poster` rounds a flyer's top and its tabs round the bottom, `Sheet` is rounded all round, buttons, switches and filters are pills, a torn tab leaves a short round end. Flat colour, space between things. `gap-5` between flyers, `mt-12` between sections (built in).
- Say status in words: "You're in", "Sent back", "Finished".
- Show a reason form under the row it's about, not in a dialog. Keep dialogs for deleting, cancelling and resetting.
- Use `minmax(0,1fr)` tracks. Test 960x640: grids drop a column below `lg` (1024px).
- Keep words short, plain and friendly.

## Don't
- No cards in cards, shadows, gradients, square corners, zig-zags, tilted flyers, pins, tape, cork or handwriting.
- No poster colours for anything but a kind of activity: not status, charts of other things, or decoration. Red is for errors only.
- No grey label above a heading, no row of number cards, no icon in a tinted circle.
- No `PageHeader`, `PageBody`, `Panel`, `ActivityCard`, `TypeBand`, `TypeMark`, `DateTile`, `ShiftSheet` or `MonthBars` copies in new colours; use the pieces above (`MonthBars` itself is fine).
- No new motion. The page fade and the falling tab are enough. Durations come from tokens, never a literal.

## The screens left
**volunteer.tsx**
- `/activities/:id`: the flyer at full size (copy `NextUp`: huge date, large icon, 44px tabs) with sign up, cancel and add to calendar on it; beside it a `Sheet` with the description, skills and, if suggested, all three match factors with their notes. No names of other volunteers.
- `/shifts`: masthead "3 shifts coming up"; `Line` rows by week with status, waitlist place, calendar and cancel.
- `/hours`: shifts to log first, one `c-ink` slab with its form open for `?shift=`; then every entry by month as date rows with "Approved", "Waiting" or "Sent back" plus the reason.
- `/certificate`: big hours number; `CertificateView` untouched on white; print and PDF must still work.
- `/profile`: one `Sheet` per topic. Free times as seven day columns like `Board`; interests as `TypeKey` (`core/browse.tsx`).

**admin.tsx**
- `/admin/activities/new`: form on a `Sheet` at the left, a live `Poster` of it at the right that takes its colour from the chosen type.
- `/admin/activities/:id`: the flyer (left, narrow, with tabs) beside the roster; suggested volunteers with Invite below; edit form in a `Section`; cancel and delete last.
- `/admin/volunteers`: rows on a `Sheet`, hours as the large number at the left; search and skill filter in `Masthead` actions.
- `/admin/volunteers/:id`: name as the headline, hours as `c-num`, then shifts and hours as date rows, skills and free times beside.
- `/admin/reports`: filters on one line, the total as `c-num`, `MonthBars`, then a plain table. Print and CSV must still work. `/admin/certificates/:code` belongs here too.
- `/admin/outbox`, `/admin/audit`: grouped by day, day name in the left column, compact rows.
- `/admin/settings`: one `Section` per topic; demo reset last.

**other.tsx**
- `/signup`: `Door`; keep every step. Shift choices are `Poster`s, interests are `TypeKey`, days are seven columns.
- `/welcome`: `Door`, with the eight kinds of work on the board (what `Wall` shows when there are no shifts).
- `/help`: the question box large under the masthead, answers on a `Sheet`, topics as plain links.
- `/notifications`: grouped by day; unread is bold with the word "New".
- `/account`: two `Sheet`s, details and password.

## Check
`node prototypes/ui-2026-12-27/shoot.cjs c "v-shifts|v-hours"` from the repo root, then look at all three pictures per screen. Types: `cd app && npx tsc --noEmit -p tsconfig.web.json --composite false`. Lint: `npx eslint src/renderer/src/prototype/c`.
