# QA inventory at production scale

This file lists what a person can do in Turnout, what "working" means for each item, and the edge cases tested against a large, sanitized database. It also logs each bug found, with the evidence and the fix.

## How to run

```bash
cd app
npm run test:qa      # builds, seeds a throwaway database, runs the sweep and workflows W1–W12
npm run test:breaks  # stress build, then the break-UI sweep (below)
npm run test:gate    # the UI exit gate (below)
```

How long each takes, and `ONLY=` for running just one screen's states, are in `app/AGENTS.md`. Every Playwright command first deletes test data folders over two hours old from the temp folder (`tests/clean-temp.ts`).

**Break-UI sweep (`tests/qa/breaks.spec.ts`).** It visits every route, plus the shift sheet, the send-back dialog, the account menu and the form-error states. It does this in the Worst case, Empty and Demo data modes (`src/renderer/src/dev/worst-case.ts`), at 960x640 and 1280x800. The checks run in the DOM:
- text spilling out of its box, overlapping text, and text clipped with no ellipsis;
- a page or table that scrolls sideways, and content or controls past the window;
- squished fixed-size boxes, and truncation with no way to read the full value;
- raw `NaN`/`undefined`, wrong plurals, and console errors.

It fails on any finding and writes `tests/qa/out/breaks.json` and a screenshot per state to `tests/qa/out/breaks/`. The data toggle only exists in the stress build (`.env.stress`), which goes to its own folder, `out-stress/`; without the toggle the test fails. States that need a row to click (the shift sheet, send-back) aren't opened in Empty, where the plain route is already measured. It waits for each screen to settle (no skeleton, no DOM change for 150 ms) instead of a fixed time.

**UI exit gate (`tests/qa/gate.spec.ts`, tagged `@gate`, so `test:qa` skips it).** 43 states (every route, plus dialogs, menus, the shift sheet, form errors, card-to-page, sign-up toasts and the review stack) at 960x640 and 1440x900, light and dark: 172 measurements. Each must have no console or page error, no sideways overflow (document or the main scroller), and no axe-core critical or serious violation (WCAG 2.2 AA plus best practice). On every route, the first 16 Tab stops must each show a visible focus change. Every animation must move only opacity or transform; a paint keyframe is reported, a layout one fails. Chrome's own frame reporter (CDP tracing, `PipelineReporter`) must drop no more than 10% of the frames that carry an animation. It writes `tests/qa/out/gate.json`. Each run starts on an empty profile, so the sign-in page is measured after one warm-up reload: the first paint of a new install fills Chromium's shader cache, a one-time ~40 ms stall at 1440.

- **Data.** `tests/qa/seed-scale.mjs` writes only into a new temp folder named `servehub-qa-*`, and it refuses any other path. The real database in `%APPDATA%/servehub` is never opened.
- **Settings.** The app runs from the production build (`out/main`) with `NODE_ENV=production`.
- **Seed.** The seed is deterministic (seed 20261210). It contains:
  - 2,009 users and 716 shifts (520 past, 180 future, with waitlists).
  - 9,713 signups, 5,255 hour entries (365 pending) and 1,803 notifications.
  - 701 audit rows.
- **Maria.** The demo volunteer, Maria, has 160 past shifts and 300 reminders.
- **No real people.** Every address is `@example.test`. The names are made up but deliberately awkward: very long, two letters, Chinese, Arabic, O'Brien, Nguyễn.
- **Evidence.**
  - `tests/qa/out/sweep.json` has route timings, DOM sizes and API times.
  - `tests/qa/out/*.png` has one screenshot per route at each size, plus `wf-*.png` for the workflows.
  - W10 prints a JSON line with the PDF timings.

## Budgets: the pass/fail judge

| Measure | Budget | How it's measured |
|---|---|---|
| Read API | < 400 ms | `performance.now()` around `window.api.call` inside the window |
| Route ready | < 1,000 ms | from navigation until the DOM is quiet for 500 ms |
| DOM size | < 6,000 nodes | `document.querySelectorAll('*').length` |
| Layout | no horizontal overflow, no blank page | at 1280×800 and 960×640 |
| Errors | none | console errors, page errors and main-process stderr, checked after every test |
| Full-year PDF | target 10 s; the test only fails above 20 s | W10 (see B8) |

## Roles and routes

The sweep visits every route for its role, at both sizes, against all the budgets above.

| Role | Routes |
|---|---|
| Signed out | `/welcome`, `/login`, `/signup`, first-run setup (covered by `tests/e2e`) |
| Volunteer | `/dashboard`, `/activities`, `/activities/:id` (future and past), `/shifts`, `/hours`, `/certificate`, `/profile`, `/notifications`, `/help` |
| Coordinator | `/admin`, `/admin/activities`, `/admin/activities/new`, `/admin/activities/:id`, `/admin/approvals`, `/admin/volunteers`, `/admin/volunteers/:id`, `/admin/reports`, `/admin/outbox`, `/admin/audit`, `/admin/settings`, `/notifications`, `/help` |

### Every route must

- Load within budget, with no errors.
- Fit at 960×640.
- Show either content or a designed empty state.
- Turn away the other role: W1 and W12 redirect home instead of showing someone else's page.

## Features, acceptance criteria and edge cases

| # | Feature: controls | Acceptance criteria | Edge cases tested |
|---|---|---|---|
| W1, W12 | Role guards: every route | A volunteer who opens `/admin/*` lands on `/dashboard`. A coordinator who opens volunteer pages lands on `/admin`. | Typing the URL directly, after a sign-out and sign-in |
| W2 | Browse: filter chips, sort, cards, Show more | Shows 48 cards at a time. The header says "Showing 48 of N". Show more adds the next page. | 180 future shifts, very long titles |
| W3 | Sign up: Sign up button, Coming up sidebar | Signing up for a card past the first page keeps the list where it was (no collapse). The shift appears in Coming up. | A card on page 2, a list reloaded after the action |
| W4 | Notifications: list, open, mark read, Show more | An item opened past the first 100 stays open after it is marked read. | 300 reminders for one volunteer |
| W5 | Log hours: shift picker, hours, note, Submit | Picking a shift fills in its length. Once submitted, the shift leaves the picker. | 160 past shifts to pick from |
| W6 | Certificate: view, Save as PDF | Opens within 2 s with the full history listed. | 160 shifts on one certificate |
| W7 | Approvals: tabs, search, select all, Approve, Send back, Show more | Select all takes only the rows on screen (100). Bulk counts match the checked rows. A search with no matches says so and offers Clear search. | 365 pending, a search that hides selected rows, a search with no results |
| W8 | Volunteer directory: search, skill filter, Show more, record | Searches by any part of a name. Long names don't break the layout at 960. | 李, O'Brien, Nguyễn, `zz%_` (LIKE wildcards), a 60-character name |
| W9 | Shift editor: fields, Volunteer slots, Save changes | Long titles fit. Capacity can't be set below the confirmed count, and the message names that number. | A capacity of 1 on a full shift |
| W10 | Reports: date range, type, volunteer, Export CSV, Save as PDF, Show more | The volunteer field answers in under 400 ms. Unknown names get an inline error. The PDF holds every entry, and the button shows a spinner until the save is done. | 4,531 entries, 2,009 volunteers, duplicate names |
| W11 | Outbox and Audit log | When a list stops at 500 rows, it says so and explains how to find older rows. | 1,800+ emails, 700 audit rows |
| Sweep | Every read API, for both roles | Each call finishes within budget. | All the data above |

## Bug log

| # | Bug | How to reproduce | Evidence (before → after) | Root cause | Fix | Test |
|---|---|---|---|---|---|---|
| B1 | Volunteer directory slow | Open `/admin/volunteers` at scale | query 1,114 ms → 8 ms; `volunteers.search` 1,358 → ~170 ms | No per-user indexes on signups, hour_logs or notifications | Three indexes in `db/schema.ts` | Sweep API budget |
| B2 | Reports page froze | Open `/admin/reports` | 3.4 s and 62,904 nodes → 0.41 s and 1,628 nodes | Every entry rendered at once, and every date formatted with a new `Intl` object | `useShowMore` paging; cached formatters in `lib/format.ts` | Sweep DOM and route budgets |
| B3 | Long lists unbounded | Directory, Browse, Approvals, Activities | 26k / 7.9k / 4.8k / 4.4k nodes → all under budget | Same as B2 | `useShowMore` + `ShowMore`. The page count is keyed by the filters, so acting on a row doesn't collapse the list. | Sweep, W2, W3, W4 |
| B4 | Bulk approve acted on hidden rows | Select all, then search | Approve counted rows the search had hidden | The selection wasn't intersected with the visible rows | Bulk actions use only `picked`, the selected rows that are on screen | W7 |
| B5 | "All caught up" shown for a search with no matches | Search `zz-no-such-entry` | A false empty state | The empty state ignored the query | New "No entries match" state with Clear search | W7 |
| B6 | Outbox and audit cut off at 500 without saying so | Open either list at scale | Rows past 500 missing with no notice | Silent `LIMIT 500` | `RECENT_LIMIT`, plus a line saying only the newest are shown | W11 |
| B7 | Reports volunteer filter slow to open, and names ambiguous | Click the Volunteer filter | 1,229 ms → 83 ms | A menu with 2,009 options; two people with the same name looked identical | A typed field with suggestions labelled "Name (email)"; an inline error for unknown text | W10 |
| B8 | Full-year PDF slow, with no sign of progress | Reports, no filters, Save as PDF | 24 s / 3.6 MB → 14.4 s / 0.93 MB; spinner added | Chromium prints the live page (about 120 pages). Thousands of SVG icons; truncated text; no pending state. | Icons hidden in print; rows wrap on paper; the ledger is memoized; the button shows a spinner; header buttons hidden in print | W10 (spinner, every entry, 20 s ceiling) |

### Not bugs (checked)

- A dashboard goal that is already passed shows as met.
- My shifts lists upcoming shifts only, by design. Past shifts live under Hours.
- The rule that capacity can't drop below the confirmed count holds.
- The approved-hours API looked slow (~400 ms), but that was the test harness. It timed Playwright copying 4,531 rows back to the test. Timed inside the window, the call takes under 50 ms (SQL: 12 ms), and the sweep now measures it that way.

## Sign-in and sign-up loop (`tests/qa/auth-loop.spec.ts`)

This test covers first-run setup, then sign in (a wrong password, then the right one), then volunteer sign-up, then the dashboard.

**Fresh start.** Every config starts from an empty data folder and a new Electron profile. The configs are 960×640 and 1440×900, each in light and dark.

**375px is blocked, not tested.** The request named 375px and 1440px. Turnout is a desktop app whose window can't be made narrower than 960px of content (`minWidth` in `src/main/index.ts`), so no person can see it at 375px. 960×640, the smallest size the window allows, stands in for it. Testing 375px would mean building a phone layout, which is a product decision. Dark is chosen in the account menu after setup, because a new install is always light.

**Every screen must pass:**
- no console, page or request errors, and no broken images;
- axe-core 4.14.1 finds 0 critical or serious violations (WCAG 2.2 AA plus best practice);
- no clipped text, no overlapping controls, no toast covering a control, and nothing past the window;
- no text under 12px;
- a visible focus ring on every control reached with Tab.

**Visual judge.** A separate model scores the screenshots (`tests/qa/out/auth/`) on 7 categories. The bar is 4/5 or higher in every category and no high-severity bugs.

| Pass | Change | Hierarchy | Spacing | Alignment | Type | Color/dark | Feedback | Responsive |
|---|---|---|---|---|---|---|---|---|
| 1 | Baseline: the machine checks only, before any change; the judge wasn't run yet. They found the issues fixed in pass 2 | – | – | – | – | – | – | – |
| 2 | Accessible names; 12px minimum; action error toasts close when the page changes | 4 | 3 | 4 | 4 | 1* | 3 | 3 |
| 3 | Wrong password shown under the Password field (not a fading toast); sign-out closes all toasts | 4 | 3 | 3 | 4 | 2* | 4 | 3 |
| 4 | Dark mode actually tested (the harness picks it in the account menu) | 3 | 4 | 4 | 4 | 4 | 4 | 3 |
| 5 | Setup puts name and email on one row, as sign-up does, so Create organization fits at 960×640 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| 6 | New check: field borders reach 3:1 contrast (WCAG 1.4.11; they measured 1.46:1). `--input` raised to 0.55 light and 0.38 dark | 4 | 4 | 4 | 4 | 4 | 4 | 3† |
| 7 | The sign-in form's top is pinned instead of centered, so the error no longer pushes it up by 27px | **4** | **4** | **4** | **4** | **4** | **4** | **4** |

† Judge noise: the screen it cited didn't change from pass 5.

**Stop reason: success at pass 7.** Every screen had 0 errors, 0 overlap or overflow and 0 critical or serious axe findings, the flow passed end to end, and the judge scored 4 in every category with no high-severity bugs. That was also within the 3–5 change-pass brake.

**Rollbacks: none needed.** Every pass reran the whole flow plus the unit, e2e and QA suites, and no change made any of them worse. The one experiment that gave no gain, sending report rows over the bridge as one JSON string, was reverted.

Still open (low or medium):
- When an error makes the page tall enough to scroll, the scrollbar appears and shifts the form about 6px. Reserving the gutter would leave a strip of the wrong background color beside the panel.
- The "Eastside Food Shelf" placeholder reads like a filled-in value.
- The weekday chips use single letters, so the two Ts and two Ss can't be told apart.
- Strength bars and chip borders are faint in dark mode.

\* The harness wasn't applying dark mode yet, so these dark screenshots were really light.

## Window resizing (`tests/qa/resize.spec.ts`)

This test resizes the real window, not Playwright's emulated viewport, while each screen is open.

**Coverage:**
- Sizes: 960×640, 1366×700, 1280×800, 1920×1040, 2560×1380 and 1111×777.
- Screens: 16 for both roles, plus sign-in.

**Pass criteria:** on every screen at every size, the page matches the window, the app frame fills it, `<main>` reaches the right edge, and no text runs past it.

| # | Bug | Fix |
|---|---|---|
| R1 | The window could be dragged down to 944×601 of content, below the layout's 960×640 minimum. The minimum counted the title bar and border. | `useContentSize: true`, so the minimum and default size apply to the page |
| R2 | The window always reopened at 1280×820, centered, forgetting the size, place and maximized state the person left it in. | Saved to `window-state.json` in the data folder on close and restored on launch. Ignored if that monitor is gone. |
| R3 | On first launch, 1280×820 is taller than a 1366×768 laptop's work area. | On first launch, the window shrinks to fit the work area and is centered |
| R4 | A size saved on a big monitor came back unchanged on a smaller one, larger than the screen. A crash lost the size, because it was saved only on close. | Every restore shrinks the window to the work area and pulls it fully on screen (`fitToArea` in `src/main/window-state.ts`, unit-tested). The size is also saved after each resize, move, maximize and unmaximize |

## Open item (handoff)

**B8 misses its 10 s target.** Printing the live page takes about 7–10 s on its own. Chromium also needs about 1 s before printing and about 2 s after it to lay out 4,531 rows on screen.

Getting reliably under 10 s means printing a dedicated, plain report document in a hidden window instead of the screen. That would change how the PDF looks, so it's a product decision.

Until then, the test fails only above 20 s, as a guard against the time getting worse. The CSV export is instant at any size.
