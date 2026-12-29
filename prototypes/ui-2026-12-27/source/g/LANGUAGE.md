# In the hand (prototype variant G): how to make the remaining screens

**Idea.** Shifts are pieces of paper you can pick up, on a calm, misty desk. You pull a tab off a flyer to sign up, a flyer opens into its own page, hour logs are thrown right to approve or left to send back. The page around them is as quiet as A's: a sidebar, one headline, space instead of lines. Depth says what you can pick up; movement says where it went. Nothing else moves.

Look at `core/volunteer-home.tsx`, `core/browse.tsx`, `core/hours.tsx`, `core/admin-home.tsx`, then the pictures in `prototypes/ui-2026-12-27/shots/g/`.

## One light, three heights
| Token | What sits there |
|---|---|
| `--lift-1` | lying flat: `Sheet`, buttons, tabs, the current page in the sidebar, calendar shifts |
| `--lift-2` | something you can pick up or open: a flyer (`Poster`, `BigFlyer`), an hour log |
| `--lift-3` | in your hand, or above everything: a pulled tab, a dragged card, dialogs, menus |

Use `shadow-[var(--lift-1)]`. Never another shadow, never `shadow-sm` and friends, never a shadow inside a shadow (a row on a sheet is flat). If something can't be picked up or opened, it isn't on `--lift-2`.

## Colour
- Desk `bg-background`, paper `bg-card`, navy ink `text-foreground` / `bg-primary`. Tokens only, so dark works.
- Eight paper stocks, one per kind of activity, the same light paper in dark; the **icon** says which kind too (`TYPE_STYLE[type].Icon`, `strokeWidth` 1.4 to 1.75), so a coloured thing always carries its icon or the type in words.
- `data-poster={activity.type}` on a wrapper, then inside it: `className="c-paper"` paints the stock and fixes text and buttons; `bg-[var(--m)]` is the stronger mark colour for a dot or a bar. **Never `bg-[var(--p)]` for a dot or bar: too pale to see.** `text-[var(--i)]` is ink on paper.
- The small mark for a kind in a row: `<span data-poster={type} ...><span className="c-paper c-block grid size-10 shrink-0 place-items-center"><Icon className="size-5" strokeWidth={1.5} aria-hidden /></span></span>`.
- Stocks mean "a kind of activity" and nothing else. Status is in words. Red is for errors only. `c-ink` is only for a small "this one" mark (today, the picked day), never a slab.

## Every page
```tsx
<Page>
  <Masthead title="My shifts" actions={<Button asChild>…</Button>}>3 shifts coming up</Masthead>
  …the main thing, straight away…
  <Section title="Past shifts" aside={<TextLink to="/hours">My hours</TextLink>}>…</Section>
</Page>
```
1. `Masthead` is the only h1. Say the answer when there is one, from real data; otherwise the page's name. At most one line of `sub`.
2. At most three groups above the fold at 1280x800. One main thing. If a page has more, move or merge, don't shrink.
3. Space separates parts, not rules: `Section` brings `mt-12`. No heavy lines (`border-t-2 border-foreground` is C's; remove it). Hairlines (`divide-y`, `border-t`) only between rows on a sheet.
4. One default (navy) button per view; the rest `outline` or `ghost`.
5. `Loader` for loading and errors, `EmptyState` for nothing there.
6. Gaps: `gap-6` between papers, `gap-10` between columns, `p-6` in a sheet, `px-5 py-3.5` in rows. Left edges line up.

**Width.** There is a sidebar now, so the page is about 940px wide at 1280 and 800px at 960 (the sidebar becomes a rail under 1100px). C's pages were made for 1200: check every multi-column grid and drop a column or a sticky side column where it feels tight. `lg:` is the *window* at 1024px, so `lg:` layouts must fit 940px. Tracks are `minmax(0,1fr)`.

## Pieces
| Piece | Use it for |
|---|---|
| `Poster` (`kit`) | a shift you might open. 2 or 3 across. `to` opens it with the paper animation. `onJoin={reload}` (volunteer lists only, whole `Activity`) adds the tab to pull and the Sign up / Cancel button. `action` = one other button |
| `BigFlyer` (`flyer.tsx`) | a shift at full size, on its own page or as the one next shift. Without `to` it is the place a flyer lands |
| `Wall` (`kit`) | a grid of `Poster`s that changes with a filter: wrap each in `<div data-wall={id} className="flex min-w-0">` and it resettles by itself |
| `ThrowStack`, `useReview` (`throw.tsx`) | hour logs, on the coordinator home and Hours to check. Nowhere else |
| `usePull`, `SignUp` (`pull.tsx`) | only through `Poster` / `BigFlyer` |
| `TearTabs` | spots, always with `spotsText(a)` in words. `height` 8 in cells, 12 in rows, 22 to 38 on flyers |
| `MiniPoster`, `Board`, `Ruler` | calendars |
| `DateMark` | the date that leads a flyer or row. 2.25rem in rows |
| `Sheet` | white paper for forms, lists, tables. Rows are `<ul className="divide-y">` |
| `Switch` | 2 to 4 views of one page |
| `TextLink`, `Section`, `groupBy`, `weekOf`, `weekName`, `weekRange`, `dayWord`, `longDay` | as named |
| `Door` (`core/login.tsx`) | signed-out pages |

**A row with a date** (shifts, hours): on a `Sheet`, a `c-paper c-block` square-ish chip holding a `DateMark` (2.25rem) or the kind's icon, inset from the row's edge, text in the middle, status or action at the right. Not a full-height colour block touching the edge (that was C).

## Type
Allo only. `c-h1` (in `Masthead`), `c-h2` (in `Section`), `c-title` for a name on paper, `text-base` to read, `text-sm` for details, `text-xs`/`text-2xs` for marks. `c-num` with `text-[5rem]` or so for the one number a page is about, its unit beside it in `text-sm font-semibold`.

## Movement
Everything that moves is already built: pulling, opening, throwing, settling, the once-per-login lay-down (`entrance`), the page fade, `CountUp`. **Add none.** Never a literal duration; no hover lifts (hover underlines or tints, instantly); no loops.

## Shape
Sheets 1rem, flyers 0.875rem, buttons and fields 0.7 to 0.75rem, small blocks `c-block`. Pills only for true tags. No square corners.

## Don't
- No pins, tape, cork, paper texture, torn or zig-zag edges, handwriting, or tilted things at rest.
- No cards in cards, gradients, glows, coloured left borders, tinted icon circles, grey labels above headings, dots between words (use a comma), arrows on buttons (Back may keep one), pills above a headline.
- Don't drop a feature, label, error message, hint or empty state the page has now. Change layout and looks; leave data logic, forms and dialogs alone.
- Volunteers never see match scores or other volunteers' names.

## Check
From the repo root: `TAG=-<yourname> node prototypes/ui-2026-12-27/shoot.cjs g "v-shifts|v-hours"`, then LOOK at all three pictures of each screen (1280, 960, dark) and fix what you'd be embarrassed to show: uneven gaps, ragged wraps, empty halves, text touching edges. No overflow or errors printed. Types from `app/`: `npx tsc --noEmit -p tsconfig.web.json --composite false | grep prototype/g`.
