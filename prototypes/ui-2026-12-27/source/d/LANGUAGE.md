# Variant D, "One thing at a time": how to add a screen

Read `shared.tsx` (all the pieces), then `find.tsx` (a list page and a task page side by side). Copy their structure.

## The idea
A screen either **asks for one thing** or **looks things up**. Decide which first.

| | Task → `<Stage>` + `<Say>` | Lookup → `<Page>` |
|---|---|---|
| Heading | A sentence that says or asks something, with the real name and number in it | A short name ("All logged hours") or the finding ("Volunteers gave 41 hours…") |
| Colour | The activity type's room: `useRoom(a.type)` | Plain. Only bands carry colour |
| Action | One `<Big>`, bottom left, then `<Quiet>`s | At most one `<Button size="lg">`, top right |
| Picture | `art={<Tally …/>}` on the right when the screen is about a quantity | Small tallies in rows |

## Pieces
- `Say {title, lead, art, children, actions}` inside `Stage {top}`. `lead` = when, where, or what it means. `children` = the answer (figure, choices, up to 3 rows, two lines of text). `actions` = `<Big>` first. Back links go in `top` (see `Shift` in find.tsx).
- `Queue {steps, end, extra}`: several tasks, one at a time. Each `Step.body(next)` returns a `<Say>`; call `next('Sent 3 hours.')` when done. That line replaces a toast.
- `Page {title, lead, action, children}`: list pages. It sets the window title; on a Stage call `usePageTitle` yourself.
- `Band` + `DayBlock`: a shift in a list. The whole band is one link, with no buttons in it. Pass `state={{ preview: a }}`.
- Plain rows (people, emails, log entries): `<ul className="divide-y border-y">`, rows `flex items-center gap-5 py-3.5`, name `text-lg font-medium`, detail `text-base text-text-2`. See `LogList` in coordinator.tsx. No tables unless there are 4+ comparable columns (Reports).
- `Tally {filled, total, label}`: strokes for people or hours, never decoration. `small` + `className="h-7"` in rows. `mine` = the reader's own spot. `next` = the spot on offer.
- `Doorway`: the frame for screens without the rail. `useLanding()` signs someone in and goes home.
- Filters as a sentence: `Blank` (see `Find`). Choices as pills: `Choice` (see `Signup`).
- `longDay`, `span`, `lengthOf`, `firstName`; everything else from `@/lib/format`.
- Reuse the current page's logic: `useQuery`, `useMutation`, `useLiveCheck`, `FormField`, `UnsavedChanges`, dialogs, `CertificateView`, `MonthBars`. Keep every action and message that page has. Don't import a whole current page.

## Rules
- **Type:** `d-say` (Say does it), `d-title` (Page does it), section `h2` `text-2xl font-medium`, body `text-base`, small print `text-sm`. Nothing smaller on a page. Weight 400 or 500.
- **Colour:** tokens only (`text-text-2`, `bg-secondary`, `text-destructive`). To colour one element by type: `className="d-room" style={room(type)}`. Never hex, never `TypeBand`, `TypeMark` or `Slots`.
- **Shape:** pills to press, soft boxes to type in, `rounded-3xl` bands. No cards, panels, shadows or boxes inside boxes. Separate with space (`mt-14` between sections) or a hairline.
- **Left edge:** everything starts on the heading's left edge. Pages are `max-w-[78rem]`, text `max-w-xl`, forms `max-w-xl` or two columns `max-w-3xl`.
- **Forms:** one column, labels above, 4 to 5 fields in view; group longer ones under `h2`s. Save sits at the end, left. Hide rare fields behind one Quiet button.
- **Status is words** ("You're going", "On the waitlist", "Waiting", "Sent back"), not coloured pills.
- **Words:** talk to the person ("What should Ethan fix?"). Buttons say what happens, with the number ("Approve 2.5 hours"). Use "shift", "hours", "coordinator", not "activity", "entry", "admin". No dashes joining clauses, no eyebrow labels, no icons beside headings.
- **Empty:** a sentence (`text-2xl font-medium`), a line saying what to do, maybe one button. No icon, no dashed box.
- **Motion:** `Say` and `Tally` already move. Add none.
- Every input has a label; errors use `FormField`. Search inputs get `data-page-search`.
- Keep bottom centre clear: `Stage` and `Page` leave the room.

## Remaining screens
Others work here at the same time: edit only your own file (volunteer, admin or other) and new files you create. Do not edit `shared.tsx`, `theme.css`, `shell.tsx` or the finished pages. Put each screen in your file's `pages` record. If a file passes about 500 lines, split it into `<route>.tsx` in this folder.

**volunteer.tsx**
- `/shifts` Page. `Band`s; `end` says "You're going" or "Number 2 in line". Cancel and calendar live on the shift's own page.
- `/hours` Page titled "10 of 40 hours approved." with a goal Tally (about 22rem wide), then rows by state. If something is unlogged, the action is "Log hours" → `/dashboard`. It must read `?shift=ID` and let someone log that shift here; use `LogStep` from home.tsx in a `Stage`.
- `/certificate` Stage: the hours it covers, Big "Make my certificate", then the `CertificateView` with save/print. Keep its print attributes.
- `/profile` Page. Sections as questions: "What can you do?", "When are you free?", "What do you like?", "What's your goal?". `Choice` pills. One Save, plus `UnsavedChanges`.

**admin.tsx**
- `/admin/activities` Page with `Band`s and the sentence filter; action "Add a shift".
- `/admin/activities/new` Stage steps like signup.tsx: what, when, where, how many. Same schema and errors as `NewActivity`.
- `/admin/activities/:id` Page: who's going (rows), who to invite, then the edit form. Cancel and delete as Quiet buttons at the end, with the current confirm dialogs.
- `/admin/volunteers` rows with search and skill filter; `/admin/volunteers/:id` a Page titled with the person's name.
- `/admin/reports` Page: the filters as a sentence, the total as the title, then `MonthBars` and the table. Keep CSV, PDF and `data-print-hide`.
- `/admin/certificates/:code`, `/admin/outbox`, `/admin/audit`, `/admin/settings` Pages with plain rows or short forms.

**other.tsx**
- `/login` Doorway: "Welcome back." with email and password; Big "Sign in"; the example accounts as two Quiet buttons (only when `example`).
- `/welcome` Doorway, one question per step like signup.tsx: organization, your name, sign-in. Keep the "Delete the example data?" confirm and the example accounts.
- `/help` Page: the question box first and large, then topics. `/notifications` rows, unread in `font-medium` with the word "New". `/account` two short forms.

## Check
`node prototypes/ui-2026-12-27/shoot.cjs d "<screen>"`, then look at 1280, 960 and dark. Is there one obvious thing to do? Is it a sentence? Does anything look like a card?
