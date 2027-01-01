# Turnout history

What was done and why, newest first, moved out of `handoff.md`. Search it when you need the reason behind something. "Uncommitted", "next step" and "still open" in here are out of date: `handoff.md` says what is true now.

## Dark mode without green, 2026-12-31

The user asked for the dark green side to go. It pulled attention from the flyers. Old dark values, if wanted back: frame #0d2419, card #173626, accent #1a3a2a, muted and track #1f4231, on the light frame's inks.

## Break test, judging panel and their fixes, 2026-12-30

- **Asked for:** break the UI, have a fresh panel score it, then fix all of it and commit.
- **Why likely matches first:** the critique wanted everyone listed, the judges complained that people who aren't free were "suggested". Both hold if the rest sit behind a button.
- **Why taking back hours stops once they're checked:** a coordinator's decision, and any certificate from it, must not change afterwards without them. Reopen covers that.
- **The critic after building** found, all fixed: Help didn't say which shifts were yours and got worse for coordinators; it missed weekends and "next Saturday"; some keywords caught too much; keyboard focus was lost after "Show everyone else"; people with one name were still mixed up in Reports and the approvals search.

The parts it replaced in `handoff.md`:

### State

The redesign is committed as `06f2085` on `main`, **not pushed**. The work of 2026-12-29 below is **not committed**. Ask the user before committing or pushing.

Checks, from `app/`, run on 2026-12-29 on that work:

| Check | Result | Took |
|---|---|---|
| `npm run check` (types, 231 unit tests, lint) | passes | 12 s |
| `npm run test:e2e` | 25 passed | 53 s |
| `npm run test:qa` | 16 passed | 58 s |
| `npm run test:breaks` | 0 breaks | 66 s |
| `npm run test:gate` | passes: 0 findings in 180 states | 6 min |

### Break test and judging panel, 2026-12-30

Five fresh judges each scored the UI 8 out of 10 overall. The break test found 11 problems. **None are fixed yet; the user picks which.** Everything is in `docs/qa/break-ui-and-judges-2026-12-30.md`. Only test code changed: two more data modes ("Real people", "One of each") and `MODES` and `SIZES` for `test:breaks`, which also opens an upcoming shift, Add volunteer and the restore window now.

## The critique's 19 findings, three features and one word, 2026-12-29

- **Asked for:** fix the critique's bugs, finding people and design problems; build a coordinator contact, adding volunteers by hand, and backup and restore; commit the redesign first.
- **Why no percentage in Find people:** it gave 70% to someone who wasn't free that day. Free times in words let the coordinator judge.
- **Why "shift":** the app said activity, shift and flyer for one thing. "Type" is the category.
- **Why messages moved to the foot of the sidebar:** at the bottom right they covered buttons on the flyers.
- **The critic after building** found, all fixed: a restore gave no warning that only the backup's sign-ins work; a slow double click on Sign up opened the shift, because the longer button wrapped to a new line; a shift at the same time couldn't be picked while a cancel waited for Undo; a double click hid a new volunteer's password; trying many backups deleted the copy of the real data (copies under 30 days old now stay); and four small ones.

The parts it replaced in `handoff.md`:

### State

The redesign below and the tests for it are **not committed**: nothing since `2eeaa6f` is. Ask the user before committing. `prototypes/ui-2026-12-27/shots` is 54 MB of screenshots; leave it out of the commit or shrink it first.

Checks, from `app/`, run on 2026-12-28 on the redesign:

| Check | Result | Took |
|---|---|---|
| `npm run check` (types, 200 unit tests, lint) | passes | 12 s |
| `npm run test:e2e` | 20 passed | 40 s |
| `npm run test:qa` | 16 passed | 63 s |
| `npm run test:breaks` | 0 breaks | 72 s |
| `npm run test:gate` | passes: 0 findings in 180 states | 6 min |

**Critique, 2026-12-29:** eight fresh critics reviewed this design. Ranked findings, none fixed yet, are in `docs/qa/redesign-critique-2026-12-29.md`; the user is choosing.

Known: Back from a shift page returns to the top of Find a shift, not to where you were. A message at the bottom right can cover part of a flyer for a few seconds. A single 40-letter surname still splits on a certificate.

Ideas not built: Back keeps your place and filters, and the flyer flies back to it; the flyer picked at sign-up flies into Home; Undo on the waitlist message; a "needs people" filter in Activities; Sign up visible without scrolling at 960×640.

## The old look and motion blended back in, 2026-12-28

- **Asked for:** bring back the old visuals and animations and blend them with Settled. Opus and Astra built the hard parts, Sol the documents.
- **Kept out on purpose:** moving sidebar selection, search results or theme; an entrance on every profile visit; animated laurels; fading unread dots and colours; dragging to throw hour logs. They repeat too often or explain nothing.
- **The critic** judged it one design that answers the request, and found 14 problems. 13 are fixed, among them: approving or sending back hours stretched the flyers beside the stack; a volunteer with no approved hours was offered a certificate; Hours given animated below the window; long names broke badly; saving the profile lost keyboard focus; sign-up steps printed over each other. Left: Back loses your place in the list, which is older than this work.
- **Fixed after it:** two figures with one React key left an invisible copy that pushed a line of text to the right.

The section it replaced in `handoff.md`:

### The redesign "Settled", 2026-12-28

The user picked prototype E (Settled) with G's pull-a-tab sign-up, and it is now the whole app: green sidebar, white page, one bold coloured flyer per shift. Rules are in `app/DESIGN.md`, reasons in `docs/history.md`.

- **Pull a tab:** drag a tab off a flyer and let go to sign up, on Find a shift, the shift page and Home. A short pull, Escape, scrolling or pushing it back does nothing. The Sign up button does the same by click or keyboard.
- **Bright flash fixed.** Opening a shift no longer lights up the window. In light mode a page still shows about three blank white frames while it loads.
- **Keyboard focus** stays put after signing up, cancelling, Undo and approving.
- **New names:** Browse is "Find a shift", Hour approvals is "Hours to check", Impact is the coordinator's Home, and a rejected entry is "Sent back".
- **Prototypes:** `npm run prototype` is gone. The code is archived in `prototypes/ui-2026-12-27/source/`; `app/out-proto-all` is a ready build of it (ignored by git).
- **Still describing an older look:** `docs/inside-turnout.html`, `app/.21st/design.json`, `app/.impeccable/`. Don't trust their colours or screens.

Ideas from the critic, not built: fly back to the same flyer on Back with filters and scroll kept; Undo on the waitlist message; a "needs people" filter in Activities; Sign up visible without scrolling at 960×640. Known: a message at the bottom right can cover part of a flyer for a few seconds.

## The redesign built into the app, 2026-12-28

- **Why Settled:** the user liked C's flyers and A's calm; the critic ranked E first for volunteers, coordinators and judges. G's pull-tab was added to it.
- **The bright flash:** `main.css` blended the old and new page with `plus-lighter` in view transitions, so the two pictures added up to near white. The old page is now hidden at once and the new one drawn normally. `tests/e2e/pull-tab.spec.ts` guards it.
- **One critic round** found lost keyboard focus, a pull that could be lost if the page closed mid-pull, and every flyer flying when one was clicked. All fixed.
- **Extreme data** then broke long hour totals, "Top activities", the hours column on Hours to check, and the Outbox (10,825 elements at once). All fixed; the Outbox now loads in pages.
- **The gate's last failure was the gate's own.** It simulated a 1440×900 page in a 1280×800 window, so "More options" animated below the visible edge and 48 of 48 frames counted as dropped. In a real 1440×900 window it was 0 of 49.

The sections it replaced in `handoff.md`:

### Colours, 2026-12-24

The light theme is a deep green sidebar and sign-in panel (#143121) around a lighter warm page (#f6f2ea). Before, it was tan on cream. In a blind comparison 11 of 12 AI judges put it first, all calling the preference mild. Surfaces in that green take the `on-green` class, and the text inside them follows. Dark is unchanged apart from slightly more vivid activity dots and bars. Rules are in `app/DESIGN.md`; the test, its limits and the old values are in `docs/history.md`. `app/.impeccable/design.json` still describes the 2026-11 look, so don't trust its colours. With large text the "Try as…" tiles move onto the light card, where they were nearly invisible and wider than the form; both fixed. Sidebar rows hover in 60% of the current row's fill, since the old 4% tint barely showed on the green.

### Whole-app UI prototype, 2026-12-28 (not committed, waiting for the user's pick)

`cd app && npm run prototype` (temp data) shows today's app (A) beside four whole-app redesigns; switch with the pink bar or Alt+Left/Right. The user liked C's look and A's calm and smooth motion, and found B sloppy and crowded. So round two mixes A and C:

- **E Settled:** A's green sidebar and calm pages, C's bold flyers. The critic ranked it first for volunteers, coordinators and judges.
- **F Cut-outs:** a cut-paper picture for each activity type, ink and yellow controls. No swipe stack for hours.
- **G In the hand:** pull a tab off a flyer to sign up, throw hour logs left or right.
- **C Noticeboard** stays for reference. B and D are out of the switcher, code still in `b/` and `d/`.

Suggested final: E, plus G's pull-tab on its flyers. Side by side: `prototypes/ui-2026-12-27/shots/compare.jpg`. Code in `app/src/renderer/src/prototype/` (each variant's rules in its `LANGUAGE.md`); briefs, the catalogue of A's animations and the screenshot script in `prototypes/ui-2026-12-27/`. Normal builds contain none of it; lint and `motion-timing.test.ts` skip that folder. Once one is picked, rebuild it properly in the real app, then move the prototype to a throwaway branch.

**Bug in today's app, not fixed (ask the user):** opening a shift flashes the whole window bright, worst in dark. `main.css` blends the old and new page with `plus-lighter` during view transitions; E, F and G turn that off for the page (`::view-transition-old(root)`).

**Keyboard focus, also in today's app, not fixed:** focus drops to the page body once a cancelled sign-up is sent, after signing up from the list (E, F) and after approving with Enter on E's home stack and F's rows. Fix it in the rebuild. Behaviour of E, F and G was tested in the running app on 2026-12-28; not tested: a real touchscreen, a screen reader, a slow computer. G loses a decision if the app crashes in the 6 s before it saves.

### Dashboards and graphs, 2026-12-27

Impact opens with one "Shifts that need people" list beside the review stack. Hours by month is the same labelled bar chart on Impact, Reports and the PDF. Suggestions show one plain reason instead of scores. Rules are in `app/DESIGN.md`, reasons in `docs/history.md`. Left for later: a two-column volunteer home.

## UI prototype, round one, 2026-12-27

Three throwaway redesigns beside today's UI: B Workbench, C Noticeboard, D One thing at a time. `cd app && npm run prototype` (temp data), switch with the pink bar or Alt+Left/Right. Code in `app/src/renderer/src/prototype/`, brief and screenshot script in `prototypes/ui-2026-12-27/`. Normal builds contain none of it; lint and `motion-timing.test.ts` skip that folder. Once one is picked, rebuild it properly in the real app, then move the prototype to a throwaway branch.

All three were then reworked against two reels the user picked: rounded shapes that suit a friendly nonprofit, and no pile-up of "AI slop" signs (arrows, dots between words, labels above headings, coloured left borders). The rules are in the brief under "Shape and AI slop". Today's app was not changed.

## Dashboards and graphs after a newcomer critique, 2026-12-27

Six AI reviewers who knew nothing about the app were shown the screens, dashboards and graphs most of all. Two more (Codex) failed partway. They are not real users. The user approved three packages.
- **The curve misled.** The Impact line smoothed between months, its axis ran 691 / 1,382, and the big figure was the all-time total (14,905) over a graph that adds up to 7,461.5. Now both pages share one bar chart, and the figure is the sum of the bars.
- **Rounded labels didn't add up** (14,907 against 14,905), so rounding only happens where exact labels don't fit, with a note.
- **Urgent shifts were last on the page**, split over "Skill gaps" and a list of short shifts, while the waiting count appeared five times. Now one list at the top, and the stat card that repeated the count shows spots to fill.
- **Scores like "Availability 0/30" read as a verdict on the volunteer.** Suggestions give one reason in words.
- **Open slot marks were about 1.5:1** on the card. They are outlined at 3:1 now.
- **Removed:** Recharts, `ui/chart.tsx` and the line-drawing animation, all unused after this.

## Design pass from "17 Design Polish Tips", 2026-12-25

The user asked for the app, and sign-up most of all, to be checked against a short video by brianwhitfield.ai (instagram.com/p/DhVjfqToN_j). Tips that fit a desktop app were applied: fewer alignment lines, buttons on one line, no thin small text, urgency in words, shadows tinted on colour, hanging quote marks, nothing scrolling sideways. Link previews and phone heights don't apply here.
- **Sign-up ranked the wrong shift first.** The list used the dashboard's match score, and a new person has no skills yet, so a shift that needs none (50 points) beat the full Food Bank shift the person had picked. `rankByPicks` orders by picks, then open before full, then soonest.
- **Holding the right arrow on Impact** approved entry after entry. Repeated key events are now ignored.
- **Reports** skipped months without hours, which hid gaps. They now show as zero, and bar labels hide past 18 months.
- **At 144% text** the History table on My hours scrolls inside its own box, because its columns were unreadable when squeezed.

## Gate's dropped-frame check recalibrated, 2026-12-25

- **Before:** over 10% of animated frames dropped failed a state. The recorder sampled with `requestAnimationFrame`, which Chrome counts as an animation, so still pages reported hundreds of animated frames. That hid real drops and failed `/login`, `/signup` and others at random. With the sampling on a timer, the old 10% rule failed 25 to 27 states in each of three runs.
- **Why a freeze in ms:** the longest run of dropped frames repeats closely between runs and means the same at any refresh rate. The share swings with how short the animation is.
- **Checked:** heavy blur added to the volunteer pages failed all 4 states tried, a 100 ms width animation was caught, the untouched app passed.
- **A run that saw nothing:** in one full run a whole configuration reported 0 to 5 frames per state, and the old "half the states" check let it through. Minimising the window does this; covering it doesn't. The check now wants 90% (a normal run judges about 95%).

## Sidebar hover and example tiles, 2026-12-25

- Sidebar rows and the account button hovered in a 4% foreground tint, which barely showed on the green. Now `sidebar-accent` at 60%, so hover stays weaker than the current row in both themes.
- The "Try as…" tiles ran about 60px past the form at large text: a grid without `grid-cols-1` grew to its longest line. The line under each name now wraps there instead of being cut off.

## Sign-up frame drops traced, 2026-12-24

- **What the handoff said before:** `/signup` failed the gate at 11 to 13% dropped (once 22%), as often with the old colours (2 of 6) as the new (1 of 6). The cause is the gate's own sampling, see Watch for in `handoff.md`.
- **Tried and dropped:** an opaque outline on the type chips halves the stall when sign-up opens (50 to 25 ms), but the icons then compile during the first Pick slide, which went from about 2 dropped frames to 9.
- **Tried and dropped:** cancelling the finished row moves in `withViewTransition`. They do stay attached, but rows moved in 22 of 22 reorders without it.

## Colours: green frame, lighter paper, 2026-12-24

The user doubted the cream background, so eight schemes were put on the real app (same screens, same text contrast rules, only colour changed) and judged blind by AI judges in different roles, Claude and GPT.
- **Round 1, 16 judges, eight schemes:** cream as it was, near-white, cool grey, sage, pure white, blue, peach, and a dark green sidebar on near-white. The green sidebar won clearly, cream landed mid to low ("dingy", "looks AI-made", two beiges that don't match), peach last. Five ballots mixed up the picture codes, so the rest carried the result and round 2 printed the code on every picture.
- **Round 2, 12 fresh judges, four schemes:** green frame on warm paper was first for 11 and second for the twelfth, a judge playing a dyslexic reader, who put cream first. Average rank 1.1, against 2.3 for the green frame on near-white, 3.0 for the old cream and 3.7 for near-white alone. Every judge called the preference mild.
- **So warmth stayed and tan went.** The weak part of the old look was the tan sidebar beside a yellower page, not the warm page. Faults the judges named were fixed on the way in: card edges 11% to 14%, a clearer selected row, warmer chips, and sidebar dots that keep their hue.
- **Research:** a study of 341 people, 89 with dyslexia, read best on warm backgrounds (Rello & Bigham 2017, "Good Background Colors for Readers"). No study was found that compares off-white with white directly. Cream with a serif is widely named as an "AI-made" look in 2026.
- **Limits:** AI judges looking at still pictures are not users. Dark theme was not part of the test and keeps its charcoal sidebar.
- The old light values, if they are wanted back: page #f3eee4, card #fffcf5, sidebar #ece5d8, sign-in panel #f7f4ee, muted #ebe4d6, accent #e9e1d2, track #e3dacb.

## First-time user fixes, second half, 2026-12-24

Findings 6, 7, 9 to 16 and the smaller ones in `docs/qa/first-time-users-2026-12-23.md`. What they do now is in `handoff.md`; reasons that the code doesn't show:
- **Reopen instead of Undo** for approvals: the volunteer has already been told, so they need a reason, and an Undo toast has no room for one.
- **Reset password sits in the Profile panel**, not beside Issue certificate: a third header button was too wide at 960 pixels.
- **Suggestions need more than skill points** because a shift that needs no skills gives everyone 50. That left the example volunteer with none on most days, so the example got "Blood Drive Welcome Desk", which nobody has joined.
- **The gate's dropped frames** came from two causes. Five 1440-dark states failed once and never again, so the computer was busy. Dark sign-in at 1440 is close to the 10% limit by itself: five runs each gave 7 to 8% with these changes and 8 to 12% on `e562dfe`, which also failed once.
- Before this, `handoff.md` listed 6, 7, 9 to 16 as open, with 177 unit tests, 11 e2e tests and 172 gate states.

## Rules audit, 2026-12-24

Every file that tells Claude or Codex how to work was checked against the app.
- **Wrong and fixed:** `app/.21st/design.json` told the 21st skills to avoid a sidebar. The demo script described the old volunteer home. `app/DESIGN.md` banned bar animation it also described, and still mentioned the hours ring and dealt cards. The README said setup runs only once.
- **Loosened:** `test:gate` is one full run before a push, not one per change. Agents read the relevant parts of `DESIGN.md`, not all 37 KB. `graphify update .` runs once at the end. The `graphify` skill no longer claims every code question.
- **Codex can now use `fable-playbook`:** it lived only in `.claude/skills`, and its header wasn't valid YAML.
- **`docs/design-taste.md` is retired.** The parts still in force are in `app/DESIGN.md`; the rest is below.
- `understand-anything` is switched off, and two merged GitHub branches were deleted (`audit-fixes` at 8c923c8, `claude/compassionate-ramanujan-cx47ch` at 17e76de).

## Skill review, 2026-12-23

All 133 skill files on this computer were read, and `graphify` and `floorplan` were improved and measured. Notes, results and backups are in `~/.claude/skill-loop/` (outside the repo).

- **Installed:** a shorter `graphify` (questions about 28% faster), and own copies of `floorplan` and `rederive` in `~/.claude/skills`, with those two plugins switched off. Reinstalling the graphify package can overwrite its copy.
- **`rederive`** found no import links on Windows; it now finds 95 here. It does not follow `@shared` or `@/` imports.
- **`learn-taste`** writes to `app/DESIGN.md` instead of starting a second guide.
- **Python:** `python` and `python3` opened the Microsoft Store. The real one now comes first on the user PATH; windows opened before 2026-12-23 still need `py -3`.

## Typography pass, 2026-12-22

- **One type scale** in `@theme` (`assets/main.css`), each size with its own line height and tracking. It replaced 18 sizes, a third of them raw pixels. The table of roles is in `app/DESIGN.md`.
- **Titles now read as titles:** panel, dialog and day headings are 19px over 15px body text (they were 15px). Table column heads are small and muted.
- **The standard two-storey "a"** replaced the round `ss01` one, which looked like "o" at small sizes. To go back, put `font-feature-settings: 'ss01'` on `body`.
- Titles are medium, never semibold. The organization name in the sidebar wraps to two lines instead of being cut off. New emails and notifications use curly quotes; ones already saved keep the straight ones.
- **Allo stays** (2026-12-23), after a comparison with Inter, Figtree, Nunito Sans, Atkinson Hyperlegible Next, Hanken Grotesk and Source Sans 3 on four real screens. At the same letter size the others run 1 to 8% wider. Its one weak spot is that capital "I" and small "l" look nearly alike; certificate codes are in mono, so it does not matter there.

## Workflow pass, 2026-12-21

From two audits, by GPT 6.3 Astra and Opus 5.6.

- **Codex now gets the rules.** It reads `AGENTS.md`, never `CLAUDE.md`, so until now it started with none of them. The rules moved to `AGENTS.md` and `app/AGENTS.md`; each `CLAUDE.md` imports the one beside it.
- **Lint exits 0.** It used to fail every time, with 7 known errors among 4,511 formatting warnings. Formatting is no longer a lint rule, the known exceptions are recorded in `eslint.config.mjs` and in two comments, and one warning now fails it. `npm run format` is gone, because it did what the house rule forbids.
- **LF everywhere** through `.gitattributes`. 106 working files had CRLF.
- **The break sweep waits for the screen to settle**, not a fixed 700 ms. The fixed wait also hid that the sweep never waited for the page to load.
- **`ONLY=`** runs one screen's states in `test:breaks` and `test:gate`.
- **The stress build has its own folder**, `out-stress/`, so it can't be mistaken for the real app. Without the data toggle the break sweep now fails; it used to skip and look green.
- **Coverage holes closed:** the sweep's "past activity" was really an upcoming one, and no suite opened the verified-certificate page (`/admin/certificates/:code`). Both sweeps now fail on the "We couldn’t load this page" panel (it used to pass as a tidy layout) and count errors that happen between two states. The gate also fails on animations that never end.
- **The installer no longer packs** the tests, their screenshots or the agent notes.
- **Temp folders are cleaned up.** Test runs had left 304 of them, 2.4 GB.
- **Setup checker:** in a UTF-8 console it failed every MCP server (PowerShell sent a BOM first), and it could hang on a server that never answered. It also accepted Node versions the tests don't run on. Now 114/114 in 5 s.

- **GitHub runs `npm run check` on every push** (`.github/workflows/check.yml`) and marks the commit. It blocks nothing, and the screen tests stay local.
- Deleted `install.ps1` and `shadcn-registry.md`, which nothing used.

## Saved PDFs, 2026-12-21

Looked at the certificate and the hours report, saved from light and dark. Three fixes:
- **Text could not be copied or searched properly:** every "a" and some digits were missing ("completed 1 hours" for 10), because a PDF can't name the font's alternate glyphs. Print now turns `ss01` and tabular numbers off, so the "a" on paper is the two-storey one.
- **The month chart kept its on-screen width on paper.** Reports now has a paper-width copy that shows only in print (`MonthBars`, `PAPER_WIDTH`).
- **The last entry sat alone on a third page** (fixed 2026-12-22): the ledger prints tighter, and page-break rules keep a month's heading and its last two entries together, and a panel's title with its content.

To check a PDF's text, run `pdftotext file.pdf -` (it ships with Git Bash here).

## Logo round 13, 2026-12-23 (the redrawn tally was picked and shipped)

Four critics (two Claude, two Codex) all said to refine the tally, not replace it: it reads as a barcode or as crossed out, feels cold, and blurs at 16 px. Two blind judges ranked the redrawn tally, "Room for one more", first and today's mark third of four. The board is `prototypes/turnout-refresh/rounds/r13-concepts.png`, drawn by `r13.py`. The app still has the old mark.

- **Judging round two** (dark mode, taskbar, photocopy): two new judges again put the redrawn tally first and today's mark last. Their fixes are in: 16-unit gaps beside a 32-unit green stroke, level feet, and a separate small drawing. The result is `r13-final.png`; it has not been judged again.
- **Name risk, open:** TurnOut, Inc. (turnout.org, a California volunteer nonprofit) uses the same name for the same kind of service. The US trademark office lists registration 5182433 as claimed by it. Its 2019 mobile-app application (88704038) was abandoned on 2024-08-05, but it has a split-off application, 88984804. The live status of the last two could not be read; look both up on tsdr.uspto.gov.
- **Shape:** UNDEFEATED (clothing) owns a "Five Strike" tally mark. Nothing close was found for volunteer software. This was a web search, not a legal clearance.

## Up to 2026-12-21 (commit 6c97960)

**Visual pass, 2026-12-21.** It kept Community Hall and finished it where it dropped out. The rules are in `app/DESIGN.md`.
- **Activity type marks and tints** are now in every list of activities: My shifts, My hours, Activities, Approvals, volunteer record, Impact and Reports. Dots, card stripes and bars use `typeInk(type)` (`lib/activity-style.ts`), which lightens the tint in dark mode through `--tint-lift`.
- **Mono is only for** certificate codes, keycaps, the clipboard illustration and the error text in `App.tsx`. Counts, dates and chart labels use Allo with tabular numbers. This changed a written DESIGN.md rule; the user has been told and hasn't objected so far.
- **Impact:** the month chart and "All caught up" fill their panels. The review panel is a flex column, so a block in it that uses `mx-auto` also needs `w-full`, or it shrinks to its text.
- **Activity page:** the "Who's going" tiles sit under "About this shift". Over 40 spots they become `Slots`.
- **Approvals:** from 1024px the Volunteer column has a set share (28%) and the actions don't wrap, so one long name can't squeeze every row. At 960 the buttons still stack, because the row doesn't fit.
- **Reports:** bar labels round to whole hours from 100 up; the tooltip and the entries ledger keep exact figures.
- Not checked: a saved PDF after these changes.

**Fixes from the ponytail audit, 2026-12-21.**
- Certificates save the volunteer and organization names as printed (`certificates.volunteer_name` and `.organization`), so a later rename doesn't change what verifying shows. Certificates issued before this have no saved names and use today's.
- Searches go through `contains()` in `db/index.ts` with `ESCAPE`, so `%` and `_` are ordinary characters. Use it for any new LIKE search.
- The rolling digits respect reduced motion, with an e2e check.

**Motion and polish pass, 2026-12-21.** A new exit gate, `npm run test:gate` (`docs/qa/inventory.md`), passes on 168 states (42 states x 960x640/1440x900 x light/dark):
- no console errors;
- no overflow;
- no axe critical/serious violations;
- only opacity/transform animated;
- frame drops under 10% by Chrome's frame reporter.

Its first run found 96 hard findings: 60 jank, 28 axe and 8 layout-animation.

Outside graders scored the result 4/4/4/4 (Hierarchy, Spacing, Feedback, Timing), up from 3/4/3/3, with no high-severity defects (`prototypes/motion-polish/audits/rubric-loop2.md`). After that score, its six medium defects and six of its eleven low ones were fixed too.

Main changes:
- **Motion:** colour feedback is instant, because colour transitions dropped frames during page renders. Reveals slide a clipping window (`.wipe` and `.ink`) instead of animating clip-path. Popovers use `turnout-in`/`turnout-out` with no blur filter. The card-to-page move is a crossfade, and list refreshes FLIP by transform (`flipGroups`). The sign-in entrance waits for fonts and the first paint.
- **Focus:** one solid 2px `--ring` outline everywhere, including menu items, toasts and the dialog ×, and red on an invalid field.
- **Fixes:**
  - dialogs can't be dismissed while sending;
  - Undo goes away once a cancel is sent;
  - "Select all" shows a mixed state;
  - Reports exports only the shown result;
  - locations wrap on the detail views;
  - Approvals controls are left-aligned;
  - the Verify button lines up with its input;
  - the spinner pulses under reduced motion.
- **Volunteer home:** prototype `prototypes/motion-polish/` built four variants:
  - A: the current page;
  - B "Paper Lift": GPT Astra;
  - C "Quiet": Opus;
  - D "Choreographed": Sonnet.

  The Opus judge's verdict (`VERDICT.md`) kept A and folded in five ideas:
  - the whole row opens the sheet;
  - the score joins its reasons;
  - owed hours sit in the hours card;
  - the sheet's actions stay fixed;
  - tally strokes are drawn.

  The variant source is archived in `prototypes/motion-polish/source/`. Before/after keyframe strips are in `frames/current`, `frames/loop2` and `frames/loop3` (`frames.mjs`).
- **Narrow page bodies** (760, 900 and 1000px) start on the title's left edge instead of centring.

**Break-UI pass, 2026-12-20.** A new judge, `npm run test:breaks`, now finds 0 breaks: 31 screens and states x Worst case / Empty / Demo x 960 and 1280. The method is in `docs/qa/inventory.md`. Fixed:
- On the volunteer record, a long title pushed the page sideways.
- On approvals at 960, Approve was off-screen; the buttons now wrap into a stack.
- At 960, the Activities and Volunteers tables hid columns past a sideways scroll.
- On My shifts, the buttons squeezed the title to one word per line.
- The activity page ran 4px wider than the window.
- In browse cards, "Full · 1,284 on waitlist" spilled under the button.
- Truncated values now carry a `title`: locations, roster emails, suggestion reasons, and Impact rows.
- Six more grids got the same `minmax(0,1fr)` fix before they broke.

Not covered: dark-mode contrast (checked by the palette script in an earlier pass), 200% zoom, and the sign-up steps after "pick".

**Overnight run, 2026-12-17 (committed in `62e6f00`).**
- **Sign-up look.** The new sign-up look comes from the prototype in `prototypes/signup-look/`. It has a brief, three variants built by GPT Astra, Sonnet and GPT Astra, and a judge harness (`shoot.mjs`). GPT Sol scored the variants, and the verdict is in `VERDICT.md`. Variant A won: type tiles on the chips and shift rows, the organization and "Example data" in the header, labelled progress, a full-width picked-shift summary, direction-aware step slides, and a thicker strength meter. Switching shifts now clears the plan. Research with sources is in `docs/research/signup-ui-principles.md` (X and Instagram posts couldn't be fetched, so it cites the same authors' articles).
- **Handoff items:**
  - Suggested volunteers each get their own reason, said in the third person, and never a reason against them (tested).
  - The activity page band shows the day and time.
  - My hours says back what was just sent.
  - Dark-mode chip borders and strength bars are stronger.
  - The setup placeholder now reads "e.g. Eastside Food Shelf".
  - The real lint count is 7 errors (`app/CLAUDE.md` updated). The vendored `components/ui` and the tests are exempt from the return-type rule.
  - The `boot.spec` waitlist regex was fixed: `\d` inside a template literal had become a plain `d`.
- **Reviews:** ponytail-review (one finding, fixed), mattpocock code-review on two axes (DESIGN.md drift, fixed), and a ponytail review of the fold-in by GPT Sol. GPT Sol found three timing bugs, all fixed:
  - Submitting during a step change could still use the old pick.
  - The sign-up deck listed shifts already under way, which sign-up refuses. They are now left out (tested). If a join still fails, the warning says the account was created without a spot.
  - Quick chip taps could drop a filter.
- **sleepytoken:** it failed to launch Claude on Windows (`claude.cmd: batch file arguments are invalid`). It works in its own folder rather than the repo, and it can't read Claude's usage, so `--reserve` doesn't limit it.

**What landed since `8700d69`** (the commit messages have the detail):
- `4e368cc`: the Agenda layout is the volunteer home, with tally marks. Also audit items 1–3: sign-up writes in one transaction, a profile rename updates the session, and sign-in survives a reminder failure.
- `b8df8f0`, `dc754e7`: sign-up starts with a shift; "Create account" stays on screen at 960x640.
- `03defd9`, `17e76de` (pushed from another session): a waitlist e2e fix, `--disable-gpu` for Linux QA, and `relative` on `<main>`.
- `46e13a5`: motion timing on tokens, plus the War Loops prototype (below).
- `33175f5`: the root `package.json` now carries `allo-font` (committed at the user's request), plus the graph refresh.
- `c6daa8d`: the audit fixes (below). `f0f04ec`: edge-case tests for them.

**Motion timing rules (new).** Every duration, delay and stagger is a token in `app/src/renderer/src/assets/main.css` (`@theme static` for `duration-*` classes, `:root` for sequences). JS reads them through `motionMs()` and `step()` in `lib/motion.ts`. `tests/unit/motion-timing.test.ts` fails on hover or press feedback over 100 ms, page transitions over 1000 ms, a mutation or query with no loading state, and any hardcoded timing. Add new motion as a token, never a literal. The rules and token table are in DESIGN.md, "Motion timing". Confirm dialogs that do async work pass `pending` to `AlertDialogAction` and call `e.preventDefault()`, so the dialog stays open until the work finishes.

**War Loops prototype** (`prototypes/war-loops/`, README there). The sign-in screen was captured from the real app, rebuilt as a static Pencil mirror and a moving Forge version, then scored at 1280, 768 and 390 wide. Every gate passes (visual ≥0.978, layout ≥0.974, style 1, motion ≥0.973). To rerun: `cd app && npx electron-vite build`, then from the repo root `node prototypes/war-loops/capture.mjs` and `node prototypes/war-loops/compare.mjs`. Its known gaps are listed in the README.

**Audit of 2026-12-16: all six findings fixed.** Unexpected errors now also go to `errors.log` in the data folder (`main/error-log.ts`, unit-tested). The unused StateLine, JourneyRail and ShiftDeck are gone from `components/journey.tsx`. Sign-up and waitlist promotion share one `confirmedCount`. The reminder week counts calendar days, so daylight saving doesn't shift it. A new coordinator's audit entry commits with the account. The demo sign-ins live once in `shared/types.ts`.

Edge cases now covered by unit tests: the reminder week's edges (exactly 7 days in, a minute later out, a shift starting now out), a month end, and the New York clock change; a failing audit entry rolling back the coordinator account, and a refused duplicate adding no entry; raising capacity promoting the waitlist in order while cancelled sign-ups hold no spot; and `logError` with `null`, objects, stackless errors and an unwritable file. Putting the old code back made the daylight-saving and coordinator tests fail. The daylight-saving test sets `process.env.TZ` while it runs and restores it afterwards.

**Still open:**
- Untracked 2026-12-20 (the user asked): `app/tests/e2e/screenshots/` and `graphify-out/` are in the root `.gitignore`. Both still regenerate locally: `npm run test:e2e` and `graphify update .`.
- Fixed 2026-12-19 (committed in `62e6f00`):
  - The sign-in scrollbar shift. `AuthFrame` is its own scroller with a stable gutter, so app pages get no strip.
  - The clipboard writes the newest volunteer's name onto line 5 on the next sign-in screen. The e2e sign-up test checks it.
  - Who's going taken tiles are a light slot-filled wash with a larger person mark.
  - In-app mono metadata is raised from 11px/10px to `text-xs`: activity type, notification time, impact caption, ledger date and profile week labels. The 11px is kept on the clipboard (an illustration), avatar initials, chart axis labels and the certificate seal.
- The `scoreActivity` notes speak to the volunteer. `suggestVolunteers` rewrites them into the third person, and `fill-shift.test.ts` pins that wording.
- Closed: `.agents/skills` stays, because it is the `npx skills` installer's source (`~/.agents/.skill-lock.json`) and Codex reads it. `EntryLedger` keeps `rows` plus `limit`: a `Paged` object is new on every render and would defeat its `memo`.

**Floorplan.** `floorplan/` (excluded from git) was refreshed on 2026-12-16 with every file described. Its health check flags hardcoded passwords: these are the example organization's demo sign-ins (now in `shared/types.ts`), intended and listed in README.md.

**Open product decisions.** These are the user's to make, so don't build them unasked.
- The full-year PDF takes about 14 s against a 10 s target. Meeting the target would need a dedicated print document.
- A 375px phone layout isn't possible: the window minimum is 960px.
- Low-severity UI items, listed in the QA section below.

**Suggested skills for the next agent**
- `fable-playbook`: plan multi-file work and verify it before reporting.
- `ponytail:ponytail` is already active through the SessionStart hook; `ponytail:ponytail-review` reviews a fix once it's done.
- `emil-design-eng` or `animate` for motion work, keeping to the timing tokens.
- `graphify`: answer "what connects to what". Run `graphify update .` after code edits.

**House rules** (from `CLAUDE.md`, memory and the user):
- Commit and push only when asked. `main` is the only branch. Never force-push. Fetch before pushing: other sessions push to `main` too.
- Don't touch the real data in `%APPDATA%/ServeHub`. Tests use temp folders through `SERVEHUB_DATA_DIR`.
- Edit with Edit or a node script, never PowerShell text cmdlets (they break UTF-8). Line endings are mixed CRLF and LF, so keep each file's own. In Git Bash, inline `node -e` loses backticks: use a heredoc script file.
- Don't run Prettier on whole files. It reflows unrelated lines, and the review flagged that as noise.

Everything below is history. Any "uncommitted" or "next step" in it is out of date: all of that work is committed.

## Production-scale QA pass (2026-12-10, shipped in 91f53e1)

`npm run test:qa` seeds a throwaway database: 2,009 users, 4,531 approved entries and odd names. It then runs the production build through a sweep of every route and API plus workflows W1–W12. Everything passes. The inventory, acceptance criteria and bug log (B1–B8) are in `docs/qa/inventory.md`.

The fixes:
- per-user indexes;
- `useShowMore` paging on long lists;
- cached Intl formatters;
- approvals bulk actions limited to visible rows, plus a no-match state;
- "newest 500" notices;
- Reports volunteer filter changed to a typed field with suggestions;
- PDF spinner, and buttons hidden in print.

The same pass covered the sign-in and sign-up loop: 7 passes, stopping on success with a 4/5 judge score in every category and 0 axe critical or serious findings. It also made the window keep the person's size: it's remembered between launches, fitted to the current screen, and saved after each resize. Details and scores are in `docs/qa/inventory.md`.

Open decisions:
- A full-year PDF takes about 14 s against a 10 s target. Meeting the target means printing a dedicated report document instead of the live page.
- The 375px width in the request can't be tested, because the window's minimum is 960px. It would need a phone layout.
- Low-severity UI items: the scrollbar shifts the sign-in form about 6px, the setup placeholder reads like a value, the single-letter weekday chips repeat T and S, and the strength bars and chip borders are faint in dark mode.

## Type: Allo at 17px (2026-12-10, shipped)

The user tried five type systems in a throwaway prototype (Geist vs Allo, same and larger sizes, Allo replacing the serif) and picked C: Allo (@fontsource/allo, 400 to 700) for body and UI, with the root at 106.25% so every rem size and spacing is one step larger. The Sitka serif headlines stay. At 960x640 the recommendation card's score line wraps to two lines; acceptable. Also from a UI-principles pass: Log hours pre-fills the only finished shift and its length, and a new shift in the sidebar's Coming up arrives with the green flash (change blindness).

## Logo "Counted in" (2026-12-10, shipped)

The tally is now four ink bars with the fifth stroke drawn in green (`--primary`) through a paper channel. Haiku, GPT-6 Astra and GPT-6 Sol critiques led here; the prototype is [counted-in.html](../prototypes/turnout-refresh/rounds/counted-in.html). Geometry and rules are in DESIGN.md under Brand mark.

- Source of truth: `app/build/brand/make.mjs` (SVGs). Icons: `npx electron build/brand/render.cjs` from `app/` (unset `ELECTRON_RUN_AS_NODE` first) writes icon.png, .ico, .icns.
- `components/brand-mark.tsx` draws four bars at every size; dark theme uses 26-wide bars. The three-bar small drawing is gone.

## Current decision (2026-12-07)

The user approved the shipping tally as the final mark. Round 12 is archived. The volunteer dashboard now shows the next shift once, followed by recommendations and service hours.

## Previous critique — design critique and palette choice (2026-12-07)

Two independent critiques of the app: GPT-6.2 Astra (medium) as a taste-led reviewer, and Claude using the Impeccable detector and the fable playbook. Both agree on the main gap: the paper and serif of the sign-in screen disappear once you are inside the app, which looks like a generic graphite dev tool.

- **Palette prototype, waiting for the user's pick:** `node prototypes/palette/harness.mjs` (build `app/` first) opens the real app with a picker: 1 Graphite (current), 2 Community Hall, 3 Ballpoint, 4 Evergreen. D flips light and dark. Every pair passes WCAG contrast (checked by the script). Screenshots are in `prototypes/palette/shots/`. Both critiques recommend **Community Hall**, which uses warm paper first, deep civic green #1d6a42, and earthier activity tints. Promoting it means changing the `:root`/`.dark` tokens in `main.css`, `TYPE_STYLE` tints, and DESIGN.md. The prototype surface is deleted after the pick.
- **Shipped fixes (uncommitted, all checks pass):**
  - The shift-deck countdown says "in 6 days" and only ticks in the last 24 hours.
  - The Impact chart dashes the month in progress, puts "so far" on its own line, and the point now sits on the line.
  - An empty review stack now shows "All caught up" instead of a dashed hole with disabled buttons.
  - "Add to calendar" appears only for confirmed spots, not waitlisted ones.
  - Approvals says "Send back", not "Reject".
  - The certificate is now a paper document with a double rule, the Turnout mark, the name in serif at 44px, a perforated code stub and an hours seal.
  - The Welcome clipboard shrinks at heights up to 880px, so both example tiles fit at 1280x800.
  - Browse bands drop the small duplicate icon.
- **Next, from the critiques (not done):**
  - The activity page's empty band.
  - Suggested volunteers show identical reasons.
  - My hours after submitting.
  - The shift sheet's "Who's going" tiles.
  - Smaller type metadata (11px).
  - The welcome clipboard writing the new volunteer's name after sign-up.

## Palette shipped: Community Hall (2026-12-07)

The user chose Community Hall. The light paper theme is now the default (theme key `servehub-theme-v3`), and dark is warm charcoal. Changes:
- tokens in `main.css`;
- the `TYPE_STYLE` tints;
- the certificate, toast and clipboard greens, now #1d6a42;
- DESIGN.md;
- the e2e theme step, which now flips to Dark and shoots `22-admin-impact-dark`.

The palette prototype is deleted. Typecheck, 74 unit tests and 4 e2e tests pass.

## Logo round 12 (2026-12-07)

Open [rounds-12.html](../prototypes/turnout-refresh/rounds/rounds-12.html) (generated by `r12.mjs`). The round 11 Soft stroke is now production-shaped:
- The 2-unit optical shift is built into the coordinates ([r12-count-me-in.svg](../prototypes/turnout-refresh/rounds/r12-count-me-in.svg)).
- A small drawing for 20 px and under with the same square soft end ([r12-count-me-in-small.svg](../prototypes/turnout-refresh/rounds/r12-count-me-in-small.svg)).
- In the sidebar lockup it is drawn 10% larger than the tally, because an open shape looks lighter (Optic rule 1).

It was judged beside the shipping tally in the Community Hall settings: the paper and charcoal sidebars, the certificate header, 64/32/20/16 px, and three app-icon tiles.
- **Better than the tally:** it is clearer at 16 px, and warmer on paper.
- **Worse:** the tally is denser and more distinctive on an icon tile.
- **Best tile:** the green tile (paper figure on #1d6a42).
- **Biggest open risk:** at 64 px the figure can read as a high kick, because the shoulder band looks like the other arm and the body like one leg. The next round should vary the body or shoulder, not the tip.

Still to do: the real eroded path for reversed use, `svg_audit` (needs Python, which isn't installed), and a recognition test with people who haven't seen it.

## Logo design after round 11 (2026-12-06)

Round 11 kept the round 10 body and changed only the arm tip, then ran an optical pass using the six rules from Anthony Alexander's "Optical Alignment" page (weight, centre by eye, overshoot, gaps, stroke thickness, irradiation). Open [rounds-11.html](../prototypes/turnout-refresh/rounds/rounds-11.html); [r11.mjs](../prototypes/turnout-refresh/rounds/r11.mjs) generates everything.

- **Recommended: Soft stroke** ([r11-soft-optical.svg](../prototypes/turnout-refresh/rounds/r11-soft-optical.svg)). Parallel-sided arm with a square end and 11-unit corners. The leaf is gone, and the end matches the flat end of the shoulder on the left. The arm now narrows from 44.6 to 42 so it doesn't outweigh the 41-unit body (rule 5). Palm (round end) reads as a second head. Stroke (hard square end) looks too harsh beside the soft body.
- **The tip only shows at large sizes.** At 26 and 16 px all four look the same, so the small drawing for 20 px and under stays as it is in round 10.
- **Optical pass.** The ink centroid sits about 11 units above the box centre, so the figure looks like it floats. Moving it down helps the centring (rule 2) but costs the head's overshoot (rule 3). I settled on 2 units down, which leaves margins of top 33 and bottom 31.5. On the graphite sidebar, light-on-dark reads heavier (rule 6), so the reversed mark should be about 1 unit thinner on each side. The prototype fakes that with a background-coloured stroke; the real path needs offsetting before production. Gaps (rule 4) were measured at 26 units head-to-arm and about 30 head-to-shoulder, and left as they are.
- Still open: the user has not chosen this for the app (the tally is still live), and no volunteers have tried recognising it.

## Logo design after round 10 (previous)

The user chose the **Turnout** name and wants a modern, welcoming logo with a clear connection to volunteering. The app currently uses the tally mark. **Count me in** is the recommended prototype after ten rounds. The user has not yet selected it for the app.

Open the [rounds 8–10 visual comparison](../prototypes/turnout-refresh/rounds/rounds-8-10.html) first. It shows the raised-hand revisions together, the mark beside the Geist wordmark in the sidebar, a single-colour certificate header, and the icon at 32, 20, and 16 px.

- **Why this version leads.** The figure raises one hand as if offering to take a shift. Removing the early lowercase t’s foot resolved the impression of a bent leg. Round 8 cleaned up the diagonal cut, but the separated arm looked like a dash at sidebar size. Rounds 9 and 10 joined the shoulder and arm in a single sweep. The two drawings are the [primary mark](../prototypes/turnout-refresh/rounds/r10-count-me-in.svg) and the [small icon for 20 px and below](../prototypes/turnout-refresh/rounds/r10-count-me-in-small.svg).
- **Closest alternative.** [Neighbours](../prototypes/turnout-refresh/rounds/r9-neighbours.svg) conveys mutual help through two figures. The lower figure can look upside down. The [earlier critique](../prototypes/turnout-refresh/rounds/critique.md) records rounds 1–7.
- **Next design question.** The raised arm’s taper can look like a leaf, especially in green. For another iteration, keep round 10 as the baseline and vary just the arm tip. Compare the versions without the name at 16 and 26 px, then beside “Turnout” on graphite and in one colour on paper. Show the comparison inline so the user can judge the gesture. Recognition by volunteers is still untested.

The sections below preserve the November app handoff, including its Git state and test results as recorded at the time.

## 1. Goal

ServeHub is the FBLA Coding & Programming 2026-27 entry: an offline Electron desktop app that runs **any** nonprofit's volunteer program, for volunteers and coordinators (admins). "Riverside Community Partners" is now only the **example organization**: loaded on request, always labelled "Example data".

This round of work:
- **Graphite redesign:** a left sidebar, dark by default, a month headline, a smooth Impact line chart, and motion work. Committed and pushed as `380f41d`.
- **Review fixes:** five issues from `/ponytail-review` are fixed, also in `380f41d`:
  - theme key `servehub-theme-v2`;
  - the sidebar refreshes after sign-up or cancel;
  - the navigation guard fails closed;
  - the sidebar uses `signups.mine`;
  - a misplaced doc comment.
- **First-run setup:** a fresh install opens on Welcome, built from entry direction C ("Try it as…", chosen 2026-11-23). **Uncommitted.**
- **Abandoned:** a Hallmark prototype (themes Overprint, Furrow, Console). The user disliked it; it is deleted and the hallmark skill is uninstalled (`~/.claude/skills`, `~/.agents/skills`, `~/.agents/.skill-lock.json`).

## 2. Current state

**Git**
- `main` = `origin/main` = `7fa4540`. That commit is the user's own: it added `"ignoreDeprecations": "6.0"` to `app/tsconfig.node.json`.
- **Uncommitted: the first-run setup and Welcome work** (about 20 files plus refreshed e2e screenshots and `graphify-out`). See section 4.

**Checks (after the last code change)**
- Typecheck: web is clean. **Node fails only because of `"ignoreDeprecations": "6.0"`**, which TS 5.9.3 rejects; with `--ignoreDeprecations 5.0` it is clean. The user has not decided whether to change it to `"5.0"`.
- 61 unit tests pass, including 6 new ones in `tests/unit/setup.test.ts`.
- 4 e2e tests pass. Two are new boot tests:
  - a fresh install: setup, the password-mismatch error, landing on Impact, and a second setup being refused;
  - the example sign-in.
- Lint has no new errors. The old ones remain: `ipc.ts:34` return type, `session.tsx` exports, and the shadcn `ui/*` files.
- Looked at:
  - Welcome, dark and light, at 1280×800 (mid-animation and at rest), and at 960×640.
  - Sign-in with the example, dark, at 1280×800.

**Outside the repo**
- The 21st CLI is **not signed in**. The 21st MCP works: free tier, AI generation off, 2 code retrievals a day.
- `.claude/launch.json` is back to its original two entries (`servehub-dev` and `knowledge-graph`).

## 3. Active files

All paths are under `app/src/` unless another root is shown.

| File | Why it matters |
|---|---|
| `main/services/settings.ts` | Setup functions:<br>• `setupStatus`<br>• `createOrganization` (public, empty install only, creates the first admin)<br>• `loadExample`<br>• `migrateLegacyInstall` (old demo-seeded installs become the example)<br>• `putSetting`<br>`createUser` runs its own `tx`, and `tx` does not nest. |
| `main/index.ts` | No auto-seed on startup any more; calls `migrateLegacyInstall`. |
| `main/db/seed.ts` | Writes the `org_name` = `EXAMPLE_ORGANIZATION` and `example_data` = `1` settings. |
| `main/ipc.ts` | `setup.status`, `setup.create` (signs in), `setup.example`. `demo.reset` is refused unless the example is loaded. |
| `shared/types.ts`, `schemas.ts`, `api.ts` | `EXAMPLE_ORGANIZATION`, `DEFAULT_ORGANIZATION` ("Your organization"), `SetupStatus`, `setupSchema`, the API entries. |
| `renderer/src/lib/session.tsx` | Reads `setup.status` at boot and exposes `needsSetup`, `example` and `refreshSetup`. |
| `renderer/src/App.tsx` | `/welcome` behind `SetupOnly`. `PublicOnly` sends to `/welcome` while setup is needed. |
| `renderer/src/pages/auth.tsx` | `WelcomePage` (the setup form), `ExampleRoles` (the "Try as…" tiles, which load the example on a fresh install), the animated `Clipboard`, and `AuthFrame`'s `aside` slot. The old demo prefill buttons are gone. |
| `renderer/src/assets/main.css` | `animate-write` and `animate-tick` keyframes. |
| `renderer/src/pages/admin/system.tsx` | The Example data reset panel shows only while `example` is true. |
| `app/tests/e2e/app.ts` | `launch({ example = true })` loads the example through the bridge and reloads. Pass `example: false` for an empty install. |
| `app/DESIGN.md`, `app/PRODUCT.md`, `app/.21st/design.json` | The Welcome spec, "The Example Is Labelled Rule", and the direction C decision. |

## 4. Changes made (uncommitted)

**First-run setup**
- **Fresh install:** it starts empty and opens on Welcome.
  - "Create organization" names the nonprofit and creates its first coordinator, who is then signed in.
  - "Try as a volunteer / coordinator" loads the example and signs in with one click.
- **Setup runs once:** both actions are refused after any account exists, so the public demo admin no longer ships on real installs (the security risk from the earlier handoff).
- **Example label:** Riverside appears only with the amber **Example data** tag. A real organization's sign-in shows no tiles.
- **Demo reset:** only for the example, in both the UI and the backend.
- **Legacy installs:** demo-seeded before setup existed, they are marked as the example and keep any name someone chose.

**Welcome and sign-in look (direction C)**
- **Shared left panel:** the paper panel with the brand, the serif headline, and the sign-up-sheet clipboard.
- **Animation:** the sheet writes itself in once per app session (`animate-write`, 560ms linear, 640ms stagger). Each landing name fills its slot mark and ticks "spots left" down. There is no loop, and with reduced motion it shows finished.
- **Example tiles:** with the tiles shown, the explainer line drops. Under 760px tall the sheet hides; the tiles sit at the bottom.
- **Colour:** only theme tokens (`paper`, `paper-ink`, `warning`), so light and dark both work. The clipboard stays paper in both themes because it is an object, not a surface.

**Rename to Turnout and the new mark (2026-11-25, uncommitted)**
- Chosen from a prototype (`app/src/renderer/prototypes/brand.html`, keys 1–3 and T) built with the logo-design and unslop skills. Rejected directions: Alongside (tent), Muster (collar), Show Up (webcam/avatar), Handbill, Rota.
- Mark: four tally bars with the fifth stroke cut out as a 30° channel. `components/brand-mark.tsx` (three-bar cut at 20 px and under) in the sidebar and sign-in panel. Masters and icon generator: `app/build/brand/make.mjs`. New `build/icon.png`, `build/icon.ico` (16–256, small cut for ≤24) and `resources/icon.png`; the window now uses the icon on every platform.
- The visible name is Turnout everywhere (window, title, sidebar, sign-in, emails, outbox, docs). Internal ids stay: `servehub.db`, npm name, `servehub-theme-v2`, `servehub:counts`, `SERVEHUB_DATA_DIR`, demo `@servehub.test` accounts, AppUserModelId. `userData` is pinned to `%APPDATA%/ServeHub` so the productName change doesn't strand data.
- Not done: `build/icon.icns` (macOS) is still the old icon; the wordmark is live Geist text, not outlines.

## 5. Failed attempts

| Tried | What went wrong | What replaced it |
|---|---|---|
| Hallmark prototypes (Overprint, Furrow, Console) | The user disliked them | Deleted, skill uninstalled |
| Built-in browser pane on `file://` | Renders a static snapshot with no CSS or JS | A Python `http.server` launch entry (since removed) |
| A `tx` around `createUser` in `createOrganization` | `tx` uses `BEGIN IMMEDIATE`, which does not nest | Create the user first, then the settings |
| `settings.ts` and `seed.ts` importing each other | A circular import | The seed writes its two settings inline |
| Clipboard counter with class `.left` (preview) | Collided with the panel's class | Renamed |
| The sheet as a `min-h-0 flex-1` child | It overlapped the tiles and blocked clicks (e2e timeout) | The explainer drops beside the tiles; the sheet hides under 760px |
| Reduced-motion fill via `animationend` | The slots showed empty in screenshots | Reduced motion starts the sheet finished |
| Setting the "played once" flag during render | React lint error | Set in `useEffect` |
| `21st` CLI search | Not signed in | The 21st MCP `search` / `get_inspiration` tools |

**Usefulness round (2026-11-25, uncommitted, with the count-up motion work)**
- Decision: no three.js or landing page (offline desktop demo, no rubric credit). Plan: `~/.claude/plans/use-plan-help-me-agile-spindle-of-4ec55c17-dfbf-4420-97b2-0596eb25929d.md`.
- Add to calendar: `shared/calendar.ts` (`toIcs`), `signups.calendarFile`, API `signups.calendar` (save dialog), `CalendarButton` on the ticket, My shifts and activity page.
- Reminders: `signups.remindUpcoming` runs from the `auth.login` handler for volunteers; confirmed shifts in the next 7 days (not 72h: the example's next shift is 6 days out), once each via `signups.reminded_at`.
- Fill-a-shift: `profiles.suggestVolunteers` / `inviteVolunteer` (in profiles.ts to avoid an activities↔profiles import cycle), new `invites` table, API `volunteers.suggest` / `volunteers.invite`, "Suggested volunteers" panel on the admin activity page.
- Welcome: tally stroke (`animate-strike`) after the last name lands.
- `docs/demo-script.md`; e2e now covers the calendar save (stubbed dialog), the reminder, and an invite to Creek Cleanup.

**Entries ledger (2026-11-25, uncommitted)**
- Reports "All entries" is now a month-grouped ledger (`EntryLedger`, `TypeMark`), chosen from `app/src/renderer/prototypes/entries.html` with the impeccable and emil-design-eng skills.
- Fixed a pre-existing bug: PDFs saved in dark theme printed dark cards with invisible titles. `reports.savePdf` now drops the dark class for the print and restores it.

## 6. Specific next steps

1. **Commit** the first-run setup work as one commit, then push if the user asks.
2. **The tsconfig decision:** change `ignoreDeprecations` to `"5.0"` (recommended) or upgrade TypeScript. Until then, `npm run typecheck` fails.
3. **Try it by hand:**
   - Start with a fresh data folder (`SERVEHUB_DATA_DIR`) to see Welcome.
   - Create an organization and check the sidebar name.
   - Try both example tiles.
   - Look at the sign-up page in light mode, which wasn't checked.
4. **Docs:** update `docs/architecture.md` for the setup flow (not touched this round), and offer to "update the floorplan".
5. **Still open from earlier:**
   - Remove the old prototype at `app/src/renderer/prototypes/redesign/` and the setup-era files (`install.ps1`, `test-env/`, `scripts/verify-setup.ps1`, `shadcn-registry.md`).
   - Whether to keep tracking the dated `graphify-out/<date>/` snapshots.
   - The 6 unrequested 21st skills.
   - Drag-to-throw on the real review stack (it needs `motion`, or the hand-written spring from the deleted prototype).
   - A backend "undo review" endpoint.
   - A screen-reader pass on the deck, the stack and the Welcome tiles.
   - The rederive FBLA prep.
6. **After code edits:** run `graphify update .`.

## Design taste, November 2026 (was `docs/design-taste.md`)

Out of date where it differs from `app/DESIGN.md`: page changes now fade in, the sign-in hero was replaced, and two files it names are gone.

What the frontend design sessions of 2026-11-13 to 2026-11-15 taught, written so the next person (or agent) who touches the UI doesn't repeat the same mistakes. `app/DESIGN.md` is the design system itself; this file records the *why* behind the choices and the lessons that cost time.

Three kinds of entry, kept apart on purpose:

- **Your taste**: traced to something you said. Each one quotes you.
- **Learned in testing**: found by running the app, not something you said. Keep or drop them.
- **Needs your answer**: a reason I had to infer. Not a rule until you confirm it.


### Your taste

- **Expressive visuals and motion go on the entry screens. The working screens stay calm.** The sign-in hero borrows from the Cardova landing page you liked: a sage-green wash, a headline that rises word by word, and floating sample cards. Inside the app, motion only explains a change.
  Why: ServeHub is a tool for a nonprofit and an FBLA judged demo, not a marketing site.
  <!-- 2026-11-13: "i enjoy the way this company designed their hero page, so use as inspiration ... (also still remember that this is an app meant for fbla and for non profits)" -->
  *The "calm inside" half is my reading of your words. Confirm it below.*

- **Every design and motion choice must have a one-line reason you can say out loud to a judge.** Put it in a code comment next to the choice, or in DESIGN.md. If no reason exists, cut the choice.
  Why: you want to explain your own code during FBLA, not hand it off.
  <!-- 2026-11-13: "so I can actually understand my code for explanation during fbla, so Im not just another vibe coder" -->

- **Motion is held to Emil Kowalski's rules.** No animation on things done many times a day or from the keyboard. Entrances use a strong ease-out (`ease-snappy`). UI motion stays under 300ms; dialogs and toasts are the exceptions. Reduced motion is always handled.
  Why: *inferred.* You picked those skills (/emil-design-eng, /review-animations, /animate, /choreograph) as the bar for the redesign.
  <!-- 2026-11-15: "use /emil-design-eng and /review-animations to investigate and make critiques ... /animate and /animation-vocabulary to start with the animation redesign and /choreograph" -->

### Learned in testing

Each of these came from watching the real app, slowed down or frame by frame.

#### Motion

- **Page navigation never animates, and neither does the sidebar highlight.** Both happen dozens of times a session, so motion there is only delay. This was the first thing the find-animation-opportunities skill ruled out.
- **View transitions are for rows that are added or move. Never for rows removed from inside a bordered card.** A bordered card snaps to its new height the moment the data changes. A row that slides up afterwards hangs outside the border for most of the slide (seen on Hour approvals). Additions are fine: the card grows first, then the row arrives inside it.
- **Turn off the whole-page crossfade during view transitions.** With it on, anything that moved, such as the "Recommended for you" heading, showed twice, once at its old spot and once at its new one. Only named elements animate; everything else swaps instantly (`main.css`).
- **A new row waits about 100ms before it fades in.** Without the wait, it drew on top of the neighbour that was still sliding out of its way, so the two rows looked like they passed through each other.
- **Tables that animate need fixed column widths** (`table-fixed` plus widths on the narrow columns). Otherwise adding a row re-measures every column, and each moving row shows its text twice for a moment.
- **A once-only entrance must carry its flag on every route that can land there, and clear it after use.** The sign-in screen has two redirects, and the one without the flag won, so the entrance never played. Once it did play, pressing Back replayed it. Both are fixed in `App.tsx` (`PublicOnly`) and `useWelcome` (`lib/hooks.ts`).
- **Stagger gaps shrink; they are never equal.** Equal gaps look mechanical. Hero headline: 88ms between the first words, down to about 8ms at the end. Dashboard panels: 0, 50, 90ms.
- **Skeletons wait 150ms before showing.** The database is local and answers in a few milliseconds, so an instant skeleton just flashed on every page.

#### Data and layout (from the worst-case test, `?data=worst`)

- **Every count is formatted: 1,284, never 1284.** The waitlist label, the "To approve" stat and the hour goal all showed raw numbers.
- **Counts of one read as singular** ("1 of 1 spot left", not "spots").
- **Icons in a flex row get `shrink-0`.** The map-pin icon on dashboard recommendation cards shrank to a dot next to a long location.
- **Tables must still work at the 960px minimum window with an 80-character name.** On Hour approvals and Volunteers, a long name or note pushed the action buttons and skill pills out of the card.
- **Truncated text needs a way to read it in full** (a `title` attribute, or the detail page). Upcoming-shift titles and the sidebar name cut off with no way to see the rest.
- **Empty charts need an empty state.** With no data, "Approved hours by month" is a blank box with two lines in it.

#### Tooling

- **New folders outside `src/renderer/src` need their own Tailwind `@source`.** The prototype page rendered without its padding or layout classes until it got its own stylesheet (`prototypes/recommendations/styles.css`).
- **Never rewrite source files with Windows PowerShell's Get-Content/Set-Content.** They read UTF-8 as the old Windows encoding and turned "·" and "’" into "Â·" and "â€™". Use the editor, or Node.

### Needs your answer

1. Is the "working screens stay calm" half of the first rule what you meant? My recommendation is yes: it keeps the demo fast and readable for judges.
2. Is "you chose those skills as the bar" the right reason for the Emil Kowalski motion rule, or is there a different reason you'd give a judge?
3. Should the testing lessons become hard rules in `app/DESIGN.md`? My recommendation: the motion ones yes (they're already in DESIGN.md › Motion), the data and layout ones only after their fixes land.

### Could be an automatic check

- **No `transition-all`.** It animates properties nobody chose, off the GPU. Today it would flag `components/ui/progress.tsx:23` and `components/ui/sidebar.tsx:292`. The check is a grep or an ESLint `no-restricted-syntax` rule matching the class string.
- **Raw counts in the UI.** A unit test for one shared `fmtCount` helper, plus a rule that labels such as the capacity text use it. That needs the helper first, so it waits on the data fixes above.
