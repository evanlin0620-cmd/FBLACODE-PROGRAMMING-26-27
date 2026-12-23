# Turnout handoff (updated 2026-12-21)

What is true now. How to work here is in `AGENTS.md` and `app/AGENTS.md`; what was done before and why is in `docs/history.md`.

## State

The workflow pass and PDF fixes below are committed and pushed on top of `6c97960`.

Checks, from `app/`. The full gate ran before the PDF fixes; after them it ran on Reports only:

| Check | Result | Took (before) |
|---|---|---|
| `npm run check` (types, 94 unit tests, lint) | passes | 12 s (new) |
| `npm run test:e2e` | 4 passed | 12 s (12 s) |
| `npm run test:qa` | 16 passed, none skipped | 66 s (75 s) |
| `npm run test:breaks` | 0 breaks | 65 s (196 s) |
| `npm run test:gate` | 0 findings in 172 states | 6.9 min (8.7 min) |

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

- **Full-year PDF.** The target is 10 s. It was logged at about 14 s, but measured 6.3 s and 7.2 s in the two QA runs on 2026-12-21, so a dedicated print document may not be needed.
- **A 375px phone layout** isn't possible while the window minimum is 960px.
- **Mono type** is now only for codes, keycaps and the clipboard. The user was told and hasn't objected.
