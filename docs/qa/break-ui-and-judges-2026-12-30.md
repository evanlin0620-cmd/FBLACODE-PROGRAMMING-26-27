# Break test and judging panel, 2026-12-30

**Fixed on 2026-12-30:** all 11 breaks, and complaints 1 to 5, 7, 8 and 12. The rest are open. The scores are from before the fixes. File paths are under `app/src/renderer/src/`.

## What broke

| # | Severity | Worst case | What happens | Fix |
|---|---|---|---|---|
| 1 | Broken | Ctrl and + to the app's own limit (144%) in the smallest window | Approve, Add volunteer, Cancel sign-up, Reset password and the sort menu are cut off; date strip and type buttons overlap. `main/index.ts:52` says the layout holds | wrap those rows and cut columns at narrow widths |
| 2 | Broken | A description or bio with separate lines | Lines run together: "What to bring: - closed-toe shoes - water" | `whitespace-pre-line` at `pages/volunteer/activity-detail.tsx:51`, `pages/admin/activity.tsx:677`, and the bio in `pages/admin/volunteers.tsx:431` |
| 3 | Broken | Two volunteers with the same name | Find people and Hours to check show no email, so you can't tell who you invite or approve | show the email when a name repeats |
| 4 | Ugly | `🦊 Fox Hollis` | Initials show a broken character, `�F` | whole characters, letters first: `lib/format.ts:60` |
| 5 | Ugly | Exactly 1 approved hour | Certificate prints "completed 1 hours" | `hoursText` at `components/certificate-view.tsx:55` |
| 6 | Ugly | 100 or more entries waiting, 960 px window | Sidebar says "Hours to ch… 99+" | let the label keep its room: `components/app-shell.tsx:306` |
| 7 | Ugly | A year of data, 960 px window | Chart years touch: "20252026" | `lib/chart.ts:29` |
| 8 | Ugly | Someone free twice a day, all week | Find people becomes a six-line wall of times | the shift's own day first, then "and 12 other times" |
| 9 | Ugly | Arabic name in the sidebar | Cut from the front, so the first name is lost | `dir="auto"` at `components/app-shell.tsx:361` |
| 10 | Ugly | Totals of 1,000 or more | The comma's tail is cut off | `components/count-up.tsx`, `RollChar`'s `overflow-y-clip` |
| 11 | Fragile | `555-0177 ext. 204` | Phone extensions are refused | allow `ext`/`x` in `shared/schemas.ts` |

Held up: names in Arabic, Chinese and Vietnamese, long German words, typed HTML, very long emails and organization names, exactly one of everything, 2,000 volunteers (screens open in about 0.2 s), the restore and Add volunteer windows.

## Panel scores

Five fresh judges who saw neither the list above nor past reviews. 5 is an ordinary student project, 8 could ship.

| | Volunteer | Coordinator | Design | Accessibility | FBLA | Average |
|---|---|---|---|---|---|---|
| Clarity | 8 | 9 | 9 | 9 | 8 | 8.6 |
| Main tasks | 8 | 8 | 8 | 8 | 8 | 8.0 |
| Visual design | 8 | 9 | 8 | 9 | 8 | 8.4 |
| Consistency | 8 | 8 | 8 | 9 | 8 | 8.2 |
| Errors and recovery | 7 | 8 | 9 | 8 | 8 | 8.0 |
| Accessibility | 8 | 7 | 7 | 7 | 8 | 7.4 |
| Originality | 9 | 9 | 9 | 9 | 9 | 9.0 |
| **Overall** | **8** | **8** | **8** | **8** | **8** | **8.0** |

## What the judges found

1. Suggested volunteers lists people who aren't free, have no matching skill and no interest (coordinator, design, FBLA).
2. Help answers some questions wrongly: "What shifts are on Saturday" gives "How do I sign up for a shift?" (FBLA).
3. A volunteer can't change or withdraw hours they sent (volunteer; confirmed in the code).
4. Pop-up messages cover the account menu for a few seconds (design).
5. A shift in 2099 shows no year, and a past date puts its error on Start time (FBLA; the second confirmed in the code).
6. Reports turns red while a name is still being typed (coordinator).
7. Hours to check, Approved: oldest first (design; confirmed in the code).
8. Dark mode: some chart bars nearly vanish into their track, 1.4:1 (design, measured).
9. A new volunteer with nothing to log is sent round in a circle between Certificates and My hours (volunteer).
10. Find a shift cards don't say what you would do (volunteer).
11. "12345 !!!" is accepted as a name (FBLA; confirmed in the rules).
12. `PRODUCT.md` still claims a match score, which was removed (FBLA; confirmed).
13. Also: Undo time is short for some people, zoom stops at 144%, large empty panels, Cancel sign-up ignores clicks for its first 0.8 s without looking disabled, inviting doesn't say beforehand that it isn't immediate.

Asked for but new features: volunteers without an email address, choosing report columns.

## Try it

Stress build, from `app/` in PowerShell: `$env:SERVEHUB_DATA_DIR="$env:TEMP\turnout-try"; $env:VITE_STRESS_TEST='1'; npm run dev`. The switch at the bottom has Demo data, Worst case, Real people, One of each and Empty. Sweep the new ones with `MODES=people,one npm run test:breaks`; add `SIZES=667x444` for the zoom limit. Both pass since the fixes.
