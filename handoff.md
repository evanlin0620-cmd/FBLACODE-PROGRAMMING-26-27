# Turnout handoff (updated 2026-12-31)

What is true now. How to work here is in `AGENTS.md` and `app/AGENTS.md`; what was done before and why is in `docs/history.md`.

## State

Everything is committed and pushed on `main`: the redesign (`06f2085`), the work of 2026-12-29 (`9d52e1b`), and the break-test fixes (`9fc39d0`). The work of 2026-12-31 below is committed and pushed too.

Checks, from `app/`. The first two were run on 2026-12-31 on the newest code, the rest on 2026-12-30:

| Check | Result | Took |
|---|---|---|
| `npm run check` (types, 281 unit tests, lint) | passes | 12 s |
| `npm run test:e2e` | 26 passed; one test is on and off, see Watch for | 55 s |
| `npm run test:qa` | 16 passed | 59 s |
| `npm run test:breaks` | 0 breaks, also with real people, one of each, and at 800x533, 730x487 and 667x444 | 78 s |
| `npm run test:gate` | passes: 0 findings in 180 states | 5.5 min |

## The sign-in tally is back, 2026-12-31

On the sign-in clipboard four tally bars are drawn while the names are written, then the green stroke crosses them into the Turnout mark (`draw` on `BrandMark`, `animate-strike`). Once per launch, like the rest of the clipboard; afterwards the mark is simply there. The redesign (`06f2085`) had dropped it without a note, and the user asked where it went.

## Dark mode without green, 2026-12-31

At the user's request the dark sidebar and the left of sign-in and setup are near-black (`--frame` #0f0d0b) instead of dark green. The light theme keeps its green. Pure black everywhere and one flat charcoal were compared and not chosen.

## Mac package, 2026-12-31

Turnout also packages for Apple Silicon Macs (M1 or newer, so the M2). Install steps are in `app/README.md`. It works on GitHub's Apple Silicon Mac: all 26 e2e tests passed four times over on the packaged app (`9e2be1e`). Not tried on a real MacBook, including the Open Anyway steps. Once, in an earlier run, the sign-in screen did not appear within 30 s of a reload; it has not come back in those 104 tests or 90 launches on Windows, and the cause is unknown. `launch()` in `tests/e2e/app.ts` now reports what was on screen.

- **Only a Mac can build it**, so `.github/workflows/mac.yml` does: from the Actions tab, or by itself when a push to `main` changes the packaging. It makes `Turnout-1.0.0-mac-arm64.dmg` and runs the e2e tests on the packaged app. `TURNOUT_APP=<path to the program>` does the same with any packaged copy.
- **Not registered with Apple** (needs a paid developer account), so the first launch needs Open Anyway in System Settings.
- **Mac differences in the app:** Command also changes the text size, Option with an arrow moves the cursor while typing, the menu bar has no developer items, and closing the window quits so nobody stays signed in.
- Intel Macs are not covered.

## Break test fixes, 2026-12-30

All 11 breaks and the six main complaints in `docs/qa/break-ui-and-judges-2026-12-30.md` are fixed, along with what a fresh critic found afterwards. The smaller complaints there are not.

- **Sent hours** can be changed or taken back by the volunteer in My hours until a coordinator checks them.
- **Find people** lists people worth asking first (free for some of the shift, or with a skill it needs); "Show everyone else" adds the rest.
- **Two volunteers with one name** show their emails wherever coordinators choose between them, in Reports and on the PDF. `SAME_NAME_EMAIL` in `main/db/index.ts` decides.
- **Help** answers with the person's own data: their total hours, and the shifts on a day they name.
- **144% zoom in the smallest window** (667x444) holds together: wide rows stack below 808px (`--breakpoint-md`).
- **Dates 300 or more days away** show their year.

## Mock judging and its fixes, 2026-12-31

Six fresh judges scored the app and wrote Q&A questions; the user is practising the answers.

- **One rule for free times:** the volunteer's match and the coordinator's list both use `freeShare` in `shared/recommendations.ts`, so blocks that touch (9–12 and 12–3) count as one. Before, the two screens could disagree.
- **Help** is never sure about a "how many" question unless the topic is about a number. New coordinator topics: how many volunteers there are, and how volunteers log hours.
- **The demo invites for Blood Drive Welcome Desk.** Creek Cleanup shows nobody at first when the example's dates put it on certain weekdays.
- **The installer** is `Turnout-1.0.0-setup.exe` (was `servehub-…`), from `npm run build:win`.
- **Raised and not built:** signing up from home, a coordinator acting for a volunteer, attendance, repeating shifts, deleting a volunteer, a certificate still valid after its hours are reopened, ranking a needed skill above free times.

## Critique fixes and three new features, 2026-12-29

The 19 findings in `docs/qa/redesign-critique-2026-12-29.md` are fixed, and the three features the critics missed most are built. A fresh critic then found 9 more problems; those are fixed too.

- **Finding people:** a shift lists everyone who could take it, free people first, with their usual free times in words. No percentage. Anyone listed can be invited; people busy then are refused.
- **Coordinator contact** (Settings): shown to volunteers on My shifts and on a shift they're in. Nothing shows until it's filled in.
- **Adding volunteers by hand** (Volunteers → Add volunteer): the coordinator picks a temporary password and reads it out. It isn't shown again.
- **Backup and restore** (Settings, and restore on first-run setup): one `.turnout` file with everything in it, **not encrypted**. A restore checks the file, keeps a copy of what it replaces in `userData/backups`, and changes everything or nothing. Only the backup's sign-ins work afterwards; the dialog names them. **When you add a table or column, raise `SCHEMA_VERSION` and add new tables to `DATA_TABLES`.**
- **Undo:** an approval can be undone from its message for 15 s. A cancel's Undo survives changing page. Signing up for a shift at the same time sends the waiting cancel first.
- **Back** returns to the same search, filters, month and scroll, and the flyer flies back, for volunteers and coordinators.
- **The tab** also signs you up with a click. A button that has just replaced another ignores the mouse for 0.7 s.
- **Words:** people read "shift" everywhere; code, routes and the database still say `activity`. Email outbox is "Sent messages". Messages saved earlier keep their old wording.

Known: if someone restores a backup whose passwords nobody knows, the app can't open the safety copy by itself; the file has to be restored on a fresh install.

## The design: "Settled" on warm paper, 2026-12-28

Prototype E (Settled) with G's pull-a-tab sign-up is the whole app: green sidebar (near-black in dark), one bold coloured flyer per shift. The user then asked for the old look and animations back, blended in. Rules are in `app/DESIGN.md`, reasons in `docs/history.md`.

- **Back from the old app:** the warm paper page and hairline cards (warm charcoal in dark), the sign-in clipboard that fills in by hand, the serif for a person's name and the welcome, the Who's going grid, the profile card with laurels, the certificate preview that fills in, tally marks that draw, numbers that count up, bars that grow.
- **New from blending:** each flyer has its activity icon as a large cropped picture.
- **First-time motion plays once** per login or launch and never blocks typing. The coordinator's Hours given waits until it is scrolled into view.
- **Pull a tab:** drag a tab off a flyer and let go to sign up, on Find a shift, the shift page and Home. A short pull, Escape, scrolling or pushing it back does nothing. The Sign up button does the same by click or keyboard.
- **Keyboard focus** stays put after signing up, cancelling, Undo, approving and saving the profile.
- **Names:** Browse is "Find a shift", Hour approvals is "Hours to check", Impact is the coordinator's Home, and a rejected entry is "Sent back".
- **Prototypes:** `npm run prototype` is gone. The code is archived in `prototypes/ui-2026-12-27/source/`; `app/out-proto-all` is a ready build of it (ignored by git).
- **Still describing an older look:** `docs/inside-turnout.html`, `app/.21st/design.json`, `app/.impeccable/`. Don't trust their colours or screens.

Known: a single 40-letter surname still splits on a certificate.

Ideas not built: old and new values in the audit log; encrypted backups; opening the safety copy from the sign-in screen; the flyer picked at sign-up flies into Home; a "needs people" filter in Shifts.

## Sign-up and design pass, 2026-12-25

Sign-up ranks all upcoming shifts by what the person picked, shows the best eight, and says those picks become their profile interests and availability. Each row has a description line, and "Create an account without a shift" is offered on the first two steps only. Sign-in has a clear "Create an account" button. Rules are in `app/DESIGN.md`, reasons in `docs/history.md`.

## First-time user test, 2026-12-23

Ten AI testers went through the whole app as new users. The ranked findings are in `docs/qa/first-time-users-2026-12-23.md`. **All 16 and the smaller ones are fixed** (the second half on 2026-12-24). Not built, because they are new features: adding hours for someone, roster edits and no-shows, repeating shifts, real email.

- **Accounts:** My account (in the account menu) changes your email and password, and a coordinator's name. A coordinator resets a volunteer's password from the volunteer's record (under Profile). The example's two "Try as…" accounts refuse both. Nobody can reset a coordinator's password, so an organization with one coordinator who forgets it is locked out.
- **Taking back an approval:** Hours to check → Approved → Reopen, with a reason. A certificate already issued still lists those hours and still verifies.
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

- **`pulling the tab off a flyer` fails now and then, 2026-12-31.** One log showed the tab losing the mouse 7 ms after it was grabbed, with no release, scroll or window blur. Most full runs of the Mac-package build failed on it, and it passed nearly every time alone; the code before it passed both full runs it got. Nothing in that change touches dragging, so the PC's own mouse or another window is the likely cause, but that isn't proven.
- **One gate failure not explained, 2026-12-28.** In one full run, `1440-light admin review approve` could not press Approve on the coordinator's Home. The screens repeated alone passed, 59 tries at that step passed, and see the State table for the next full run. The gate now prints the full reason, so read it if this comes back.
- **`npm run dev` opens the real data** in `%APPDATA%/ServeHub` unless `SERVEHUB_DATA_DIR` points somewhere else. An agent did this on 2026-12-28: the app upgraded the database (a `plan` column on `signups`, a change to `certificates`). No rows were lost or changed.
- **`test:gate` dropped frames, recalibrated 2026-12-25.** It fails when motion freezes over 120 ms (sign-in: 150) or over 40% of 24 or more animated frames drop. The limits sit just above today's worst, so they catch a screen getting worse; they do not say today's stalls are fine. Since 2026-12-28 the gate sizes the real window as well as the page: before, motion below the small window's edge counted as all dropped. Every state's numbers are in `app/tests/qa/out/gate-frames.json`. Run it with no game open and don't minimise the app window: a minimised window draws nothing, and the run then fails for judging too few states.
- After a change to printing, run `pdftotext file.pdf -` on a saved PDF: numbers and "a" once went missing from the copied text.
- `mojo ... rejected by interface blink.mojom.WidgetHost` in a break sweep. Seen twice, both times while Help loaded in a full sweep, never in 9 runs of Help alone, with the page correct. It's a Chromium log line, so the harness prints it and doesn't fail. Look again if it shows up on another page.
- Certificates issued before `9b31e74` have no saved names and show today's.

## Not checked

- A real touchscreen (pulling tabs), a screen reader, a slow computer.
- 200% zoom, and the sign-up steps after "pick", with worst-case data.

## The user's decisions

Don't build these unasked.

- **Allo stays** as the typeface (2026-12-23), after a comparison with six others on four real screens.
- **Full-year PDF.** The target is 10 s. It was logged at about 14 s, but measured 6.3 to 7.2 s on 2026-12-22 (9.1 s at the end of a full QA run), so a dedicated print document may not be needed.
- **A 375px phone layout** isn't possible while the window minimum is 960px.
- **Mono type** is now only for codes and keycaps. The user was told and hasn't objected.
