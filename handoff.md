# Turnout handoff (updated 2026-12-23)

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

## Watch for

- `mojo ... rejected by interface blink.mojom.WidgetHost` in a break sweep. Seen twice, both times while Help loaded in a full sweep, never in 9 runs of Help alone, with the page correct. It's a Chromium log line, so the harness prints it and doesn't fail. Look again if it shows up on another page.
- Certificates issued before `9b31e74` have no saved names and show today's.
- `scoreActivity` notes speak to the volunteer. `suggestVolunteers` rewrites them into the third person, and `fill-shift.test.ts` pins that wording.
- In the Impact review panel (a flex column), a block with `mx-auto` also needs `w-full`, or it shrinks to its text.
- `EntryLedger` takes `rows` plus `limit` on purpose: a `Paged` object is new on every render and would defeat its `memo`.

## Not checked

- 200% zoom, and the sign-up steps after "pick", with worst-case data.

## The user's decisions

Don't build these unasked.

- **Full-year PDF.** The target is 10 s. It was logged at about 14 s, but measured 6.3 to 7.2 s on 2026-12-22 (9.1 s at the end of a full QA run), so a dedicated print document may not be needed.
- **A 375px phone layout** isn't possible while the window minimum is 960px.
- **Mono type** is now only for codes, keycaps and the clipboard. The user was told and hasn't objected.
