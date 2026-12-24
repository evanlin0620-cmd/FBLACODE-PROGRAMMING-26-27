# Turnout handoff (updated 2026-12-24)

What is true now. How to work here is in `AGENTS.md` and `app/AGENTS.md`; what was done before and why is in `docs/history.md`.

## State

Everything below is committed and pushed.

Checks, from `app/`, run on 2026-12-23 with the fixes in place:

| Check | Result | Took (before) |
|---|---|---|
| `npm run check` (types, 177 unit tests, lint) | passes | 12 s (new) |
| `npm run test:e2e` | 11 passed | 25 s (12 s) |
| `npm run test:qa` | 16 passed, none skipped | 66 s (75 s) |
| `npm run test:breaks` | 0 breaks | 65 s (196 s) |
| `npm run test:gate` | 0 findings in 172 states | 6.9 min (8.7 min) |

## First-time user test, 2026-12-23

Ten AI testers went through the whole app as new users. The ranked findings are in `docs/qa/first-time-users-2026-12-23.md`. Numbers 1 to 5 and 8 are fixed; **6, 7, 9 to 16 and most of the smaller ones are open**.

- **Saved PDFs** print on white. The window's dark background used to show in the margins.
- **Leaving the example:** its sign-in screen has "Set up your own organization". Creating one deletes the example and everything added to it, after a confirmation. A real organization always refuses. Older databases count as the example only if the demo coordinator is in them.
- **Starter skills:** every new organization gets the example's 12, and existing ones with none get them on the next start. There is still no way to edit the list.
- **Cancelling:** logging out sends a cancel that is still waiting for Undo first. If that fails, the person stays signed in and sees why. Whichever page is open refreshes once the cancel is saved.
- **Signing up again after cancelling** puts the person last on the waitlist, even within the same minute, and reminds them again. Before, neither was certain.
- **One window:** opening Turnout twice shows the first window. Two copies kept separate sign-ins, and one could have wiped an organization the other had just set up.
- **Text size:** Ctrl with +, - or 0, from 83% to 144%, remembered between launches.
- **Help** (`shared/help.ts`): new everyday topics, spelling fixes, "Did you mean" for weak matches, and a clicked topic opens itself. All 25 of Linh's questions are in `tests/unit/help.test.ts`. On 100 unseen questions written by Codex it put the right topic first 87 times, 5 more were in the top three, 2 got no answer, 1 was wrong but shown as "Best answer" (since fixed). Known: it can still give a confident answer to "translate hello to french".

## Logo "Room for one more", 2026-12-23

The tally was redrawn: bars of different heights with round ends, and a green fifth stroke that rises across them. It is in the sidebar, sign-in, certificate and app icons; geometry and rules are in `app/DESIGN.md` under Brand mark. The 16 px icon is its own drawing. How it was chosen is in `docs/history.md`.

**The name is for FBLA use only** (user, 2026-12-23). TurnOut, Inc., a California volunteer nonprofit, uses the same name, and the US trademark office lists registration 5182433 as claimed by it. Before publishing or selling the app, rename it or ask a trademark lawyer.

## Rules audit, 2026-12-24

The agent rules and guides were checked against the app and corrected; the list is in `docs/history.md`. Still true from the passes moved there:

- GitHub runs `npm run check` on every push. It blocks nothing, and the screen tests stay local.
- `graphify`, `floorplan` and `rederive` are the user's own copies in `~/.claude/skills`. Backups are in `~/.claude/skill-loop/`.
- Programs opened before 2026-12-23 still find the Microsoft Store instead of Python; use `py -3` there, or restart them.

## Watch for

- After a change to printing, run `pdftotext file.pdf -` on a saved PDF: numbers and "a" once went missing from the copied text.
- `mojo ... rejected by interface blink.mojom.WidgetHost` in a break sweep. Seen twice, both times while Help loaded in a full sweep, never in 9 runs of Help alone, with the page correct. It's a Chromium log line, so the harness prints it and doesn't fail. Look again if it shows up on another page.
- Certificates issued before `9b31e74` have no saved names and show today's.
- `scoreActivity` notes speak to the volunteer. `suggestVolunteers` rewrites them into the third person, and `fill-shift.test.ts` pins that wording.
- In the Impact review panel (a flex column), a block with `mx-auto` also needs `w-full`, or it shrinks to its text.
- `EntryLedger` takes `rows` plus `limit` on purpose: a `Paged` object is new on every render and would defeat its `memo`.

## Not checked

- 200% zoom, and the sign-up steps after "pick", with worst-case data.

## The user's decisions

Don't build these unasked.

- **Allo stays** as the typeface (2026-12-23), after a comparison with six others on four real screens.
- **Full-year PDF.** The target is 10 s. It was logged at about 14 s, but measured 6.3 to 7.2 s on 2026-12-22 (9.1 s at the end of a full QA run), so a dedicated print document may not be needed.
- **A 375px phone layout** isn't possible while the window minimum is 960px.
- **Mono type** is now only for codes, keycaps and the clipboard. The user was told and hasn't objected.
