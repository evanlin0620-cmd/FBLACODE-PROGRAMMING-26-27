# Settled (prototype variant E): how every screen is made

**Idea.** A's sidebar and calm, C's flyers and big dates inside it. The page is plain white with a deep green sidebar. Flyers are the only colour. Everything else is a pale tinted panel or bare text. One bottle green does all the work: sidebar, buttons, today, focus.

Two ways to fail: crowded, sloppy. When in doubt, take something off the page.

Look first at `core/volunteer-home.tsx`, `core/admin-home.tsx`, `kit.tsx`, and the pictures in `prototypes/ui-2026-12-27/shots/e/` (v-home, a-home).

## Where code goes
- Edit only the files you were given. Never `kit.tsx`, `theme.css`, `shell.tsx`, `sheet.tsx`, `index.tsx` or `core/`. If a shared piece lacks something, keep yours in your file and say so in your report.
- The file you have is a working copy of variant C: its data, forms, checks, messages and empty states are right and must all survive. You are changing how it is laid out and how it looks. Change "variant C" in comments to "variant E".

## Every page
```tsx
<Page>
  <Masthead title="My shifts" actions={<Button asChild>…</Button>}>3 shifts coming up</Masthead>
  <Rows>…</Rows>
  <Section title="Past shifts" aside={<TextLink to="/hours">My hours</TextLink>}>…</Section>
</Page>
```
1. `Masthead` is the only h1 and the only `c-h1`. Say the answer when there is one ("3 shifts coming up"), else the page's name. `sub` is one line, only when the page needs explaining.
2. The main thing comes straight after it. **At most three groups above the fold at 1280x800.** A person must be able to say in one sentence what the screen is for.
3. `Section` for further parts, one to three. Space separates them: no heavy rules, no `border-t-2`.
4. One default (solid) button per view. The rest are `outline`, `ghost` or a `TextLink`.
5. `Loader` for loading and errors, `EmptyState` for nothing there.

## One grid, one set of gaps
- Everything starts at the page's left edge. No sticky label column at the left: a week, month or day is a `Group` with its heading above the rows.
- `gap-5` between flyers and panels side by side, `p-6` inside a panel (`px-5 py-4` in rows), `mt-8` between groups, `mt-14` between sections (built in). Nothing touches: a coloured block never meets a panel's edge.
- Two columns: `grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]` or halves. Fields and text stay under about 640px wide.
- The sidebar takes 255px at 1280 and 221px at 960, so the page is about 950 or 690px wide. Test 960x640. Breakpoints read the window: `lg:` is 1024 and up.

## Pieces (`kit.tsx`)
| Piece | Use it for |
|---|---|
| `Poster` in `Flyers` | shifts you might open or act on, 3 across (2 at 960). `action` = one button. `preview={activity}` when `to` is `/activities/:id`: the flyer then flies to its page |
| `Rows` + `Row` | every list that names a shift: date tile, title, `meta` line, status or buttons as children. `to` opens a page, `name` lets rows slide, `fresh` washes a new one |
| `Group` | the heading for a week, month or day above `Rows` |
| `DayTile` | the date tile alone, `sm` or `md` |
| `Sheet` | a panel: forms, tables, text. Never one inside another. Rows of people or messages: `<ul className="divide-y">` in a `Sheet`, `px-5 py-4` |
| `Board`, `MiniPoster` | a calendar of whole weeks |
| `Ruler` | four weeks on one line, to filter by day |
| `DateMark` | a big date, 5rem to 9rem, on a flyer |
| `TearTabs` | spots. Always beside `spotsText(a)`. Never for anything else |
| `Switch` | 2 to 4 views of one page |
| `TextLink` | a link in a sentence or section heading |
| `groupBy`, `weekOf`, `weekName`, `weekRange`, `dayWord`, `longDay` | dates and week groups |

`data-poster={activity.type}` on a wrapper sets a flyer's colours, `className="c-paper"` inside it paints the surface and fixes text, buttons and focus on it. `className="c-ink"` is the green slab for the one thing that can't wait: at most one per page, and most pages have none.

Filters and searches above a list: `className="e-pill h-10"` on `Input` or `SelectTrigger` (`h-10!`), a search icon at `left-3.5`. Inside forms, fields keep their normal shape.

## Type
`c-h1` (Masthead), `c-h2` (Section, panel headings), `c-title` (a name on a flyer or a small panel), `text-base` for reading, `text-sm` for details, `text-xs` only for marks. The one number a page is about: `c-num` at 4.5 to 5.5rem with its unit beside it in `text-sm font-semibold`. Numbers are the biggest thing on a page, never the headline.

## Motion (all of A's, nothing new)
| When | How |
|---|---|
| Page change | the shell does it. Add nothing |
| Once per login | `entrance(useWelcome(), step('enter', i), px)` on the homes only |
| A number that changes | `CountUp` (`intro` only where A had it), so digits roll |
| A list that changes after an action | `withViewTransition(q.reload)` and a unique `name` per `Row` |
| A bar or meter | `animate-grow` with `origin-left` and `step('bar', i)`, or `Meter` / `MonthBars` |
| Something just added | `fresh` on `Row` |
| A send | `<Button pending>` |
Only opacity and transform move. Durations come from tokens, never a literal. No entrance on pages people read or work in.

## Don't
- No cards in cards, shadows, gradients, glows, tilted or pinned flyers, coloured left borders, hatching.
- No flyer colour for anything but a kind of activity. Red is for errors only.
- No small label above a heading, no pill above a headline, no row of number cards, no icon in a tinted circle, no arrows on buttons (Back, Earlier and Later keep theirs), no dots between words (use a comma or a sentence).
- No cream, no grey page. No `PageHeader`, `PageBody`, `Panel`, `ActivityCard`, `TypeBand`, `TypeMark`, `DateTile` or `Slots`.
- Volunteers never see match scores or other volunteers' names.

## Check
- From the repo root: `TAG=-yourname node prototypes/ui-2026-12-27/shoot.cjs e "v-shifts|v-hours"`, then LOOK at all three pictures of every screen you changed. It also prints sideways overflow and console errors: there must be none. Unset `ELECTRON_RUN_AS_NODE` if Electron won't start.
- Types: `cd app && npx tsc --noEmit -p tsconfig.web.json --composite false`, clean for your files (others are working in this folder too).
- Never commit, checkout, restore or stash. Never touch `%APPDATA%`. Never run graphify.
