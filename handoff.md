# Turnout handoff (updated 2026-12-27)

What is true now. How to work here is in `AGENTS.md` and `app/AGENTS.md`; what was done before and why is in `docs/history.md`.

## State

Everything below is pushed to `main`, except the 2026-12-27 dashboard work, which is not committed yet.

Checks, from `app/`, run on 2026-12-27 with everything in place:

| Check | Result | Took |
|---|---|---|
| `npm run check` (types, 200 unit tests, lint) | passes | 12 s |
| `npm run test:e2e` | 16 passed | 33 s |
| `npm run test:qa` | 16 passed, none skipped | 66 s |
| `npm run test:breaks` | 0 breaks | 65 s |
| `npm run test:gate` | passes: 0 findings in 180 states | 7 min |

## Colours, 2026-12-24

The light theme is a deep green sidebar and sign-in panel (#143121) around a lighter warm page (#f6f2ea). Before, it was tan on cream. In a blind comparison 11 of 12 AI judges put it first, all calling the preference mild. Surfaces in that green take the `on-green` class, and the text inside them follows. Dark is unchanged apart from slightly more vivid activity dots and bars. Rules are in `app/DESIGN.md`; the test, its limits and the old values are in `docs/history.md`. `app/.impeccable/design.json` still describes the 2026-11 look, so don't trust its colours. With large text the "Try as…" tiles move onto the light card, where they were nearly invisible and wider than the form; both fixed. Sidebar rows hover in 60% of the current row's fill, since the old 4% tint barely showed on the green.

## Dashboards and graphs, 2026-12-27

Impact opens with one "Shifts that need people" list beside the review stack. Hours by month is the same labelled bar chart on Impact, Reports and the PDF. Suggestions show one plain reason instead of scores. Rules are in `app/DESIGN.md`, reasons in `docs/history.md`. Left for later: a two-column volunteer home.

## Sign-up and design pass, 2026-12-25

Sign-up ranks all upcoming shifts by what the person picked, shows the best eight, and says those picks become their profile interests and availability. Each row has a description line, and "Create an account without a shift" is offered on the first two steps only. Sign-in has a clear "Create an account" button. Rules are in `app/DESIGN.md`, reasons in `docs/history.md`.

## First-time user test, 2026-12-23

Ten AI testers went through the whole app as new users. The ranked findings are in `docs/qa/first-time-users-2026-12-23.md`. **All 16 and the smaller ones are fixed** (the second half on 2026-12-24). Not built, because they are new features: adding hours for someone, roster edits and no-shows, repeating shifts, real email.

- **Accounts:** My account (in the account menu) changes your email and password, and a coordinator's name. A coordinator resets a volunteer's password from the volunteer's record (under Profile). The example's two "Try as…" accounts refuse both. Nobody can reset a coordinator's password, so an organization with one coordinator who forgets it is locked out.
- **Taking back an approval:** Hour approvals → Approved → Reopen, with a reason. A certificate already issued still lists those hours and still verifies.
- **Unsaved forms** (activity, My profile) ask before a link, Back or Log out drops them. Closing the window does not ask.
- **Certificates** have hand-written lines for a signature and a contact. Asking again with nothing changed shows the same certificate and code. A coordinator's opens on its own page with Save as PDF.
- **Suggestions** leave out shifts that overlap one already held, and need some availability or interest, not only skill points. The example has one shift nobody joined ("Blood Drive Welcome Desk"), so Maria always gets one.
- **The sign-up plan** (how you're coming, with whom) is saved and shown to the volunteer and on the roster.
- **Search** ignores accents. A database with the old example keeps its old shift names until Reset demo data.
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

- **`test:gate` dropped frames, recalibrated 2026-12-25.** It fails when motion freezes over 120 ms (sign-in: 150) or over 40% of 24 or more animated frames drop. The limits sit just above today's worst, so they catch a screen getting worse; they do not say today's stalls are fine. Every state's numbers are in `app/tests/qa/out/gate-frames.json`. Run it with no game open and don't minimise the app window: a minimised window draws nothing, and the run then fails for judging too few states.
- **Real stalls, open.** Longest freeze over six full runs at 240 Hz: sign-in at 1440 wide 92 to 117 ms, the shift sheet up to 88, the first visit to My hours about 60 (under 10 on the second). Nobody has complained; a lighter clipboard animation is the first thing to try.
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
