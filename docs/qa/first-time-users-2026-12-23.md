# First-time user test, 2026-12-23

Ten AI agents each played a different person seeing Turnout for the first time, with a private copy of the built app (`6d1d878`) and no access to the code. They worked in order: first screen, set up or sign up, shifts, `later` (the clock moved ahead so shifts could finish), hours, approval, report, certificate. They used Playwright for clicking and Chrome DevTools for console, Lighthouse and speed. They are not real users: treat their ratings as opinion and the reproduced bugs as fact.

Judge: their claimed hours, sign-ups and certificates were compared with each copy's database, and matched. "Checked" below means reproduced a second time in a fresh copy, or confirmed in the code.

Picture board: https://www.figma.com/board/agxx4jUjZP0w7kqykFVvOF

| Person | Ease (of 7) | Looked hardest at |
|---|---|---|
| Rosa, 58, food pantry founder | 5 | an empty first day |
| Jaden, 16, needs 40 hours | 6 | sign-up, finding shifts |
| Marcus, 41, professional coordinator | 5 | every coordinator feature, totals |
| Priya, 29, keyboard and screen reader | 5 | focus, announcements |
| Theo, 34, careless | 4 | mistakes, undo |
| Linh, 67, second-language reader | 4 | wording, Help |
| Evelyn, 52, FBLA judge | 6 | claims against reality |
| Sam and four volunteers | 5 | waitlist, clashes |
| Walt, 71, low vision, 960x640, dark | 5 | small window, contrast |
| Kai, 31, front-end engineer | 6 | speed, errors |

## Serious

**Fixed on 2026-12-23:** 1 to 5 and 8, each with a test (`tests/e2e/fixes.spec.ts`, `tests/e2e/boot.spec.ts`, `tests/unit/setup.test.ts`, `tests/unit/help.test.ts`).

**Fixed on 2026-12-24:** 6, 7, 9 to 16 and everything under Smaller except its last line, which lists new features, not faults. Tests: `tests/e2e/first-time.spec.ts`, `tests/unit/account.test.ts` and additions to the other unit files.

| # | Problem | Found by | Checked | Likely fix |
|---|---|---|---|---|
| 1 | Every saved PDF (report, certificate) has a thick near-black frame, in light and dark | Priya | yes, on the untouched app | The window's `backgroundColor: '#111111'` shows in the page margins. Set it to white while printing (tried: clean) |
| 2 | Trying the example removes "Set up your organization" for good; Reset does not bring it back | Theo, Evelyn | yes | A "Set up your own organization" link on the example's sign-in screen |
| 3 | A new organization has no skills, so skill matching and Skill gaps cannot work. Only the example gets a list | 6 of the 7 who set up their own | yes | Seed the 12 skills on setup |
| 4 | Cancel a sign-up, then log out within 5 s: the message says Cancelled, but the shift is still Confirmed | Kai | yes | Send waiting cancels before logging out |
| 5 | Cancel, then go straight to Dashboard: it still shows Confirmed | Theo, Evelyn | yes | Refresh Dashboard when the cancel is sent |
| 6 | Cancelling a shift that has started says "Cancelled", then 5 s later refuses. Someone who has left never learns | Sam's group | yes | Hide the button once a shift starts |
| 7 | Leaving a half-filled form (new or edited activity, profile) clears it with no warning | Jaden, Theo, Walt, Kai | yes | Ask before leaving |
| 8 | Help: 20 of Linh's 25 beginner questions got no answer or a wrong "Best answer" ("forgot pasword", "where is my sertificate"). Clicking the topic "How are activities recommended to me?" opens a different answer | Linh, Jaden, Evelyn | topic: yes | Open a clicked topic by its id; forgive misspellings; more everyday words; call weak matches "Did you mean" |
| 9 | An approval cannot be undone | Marcus, Theo | yes (noted in `impact.tsx`) | Reopen, with a reason |
| 10 | Nobody can change or recover a password, and a mistyped coordinator email is permanent | Rosa, Marcus, Theo, Linh | no | My account; a coordinator resets a volunteer's password |
| 11 | A one-volunteer report does not name them on the PDF, so it reads as the organization's total | Marcus | yes | Add the name to the print heading |
| 12 | Report's Volunteer filter refuses an exact name typed by hand, and hides the results | Marcus, Priya | yes | Accept a unique name |
| 13 | Pages open partway down when the last page was scrolled (Impact at 500 opens Reports at 336, at 960x640) | Walt | yes | Scroll to the top on a page change |
| 14 | Screens promise email ("we'll email you", "will get a cancellation email"), but email is simulated | Rosa, Jaden, Evelyn | no | "They'll see this when they next sign in" |
| 15 | After a menu click a screen reader hears nothing, and the window title never changes | Priya | title: yes | Focus the page heading; set the title |
| 16 | Nothing tells a coordinator how volunteers join; with none, the page says "No volunteers match" | Rosa, Theo, Walt, Kai | wording: yes | Explain "Create an account" there |

## Smaller

- No message after "Create activity"; you land on a near-identical form (checked).
- The newest member's name stays on the sign-in sheet after they log out, on a shared computer (checked).
- "Make your plan" (ride, bringing a friend) is never shown to the coordinator, or to the volunteer again.
- Shifts that clash with one you have are suggested, then refused. A 50% suggestion can have 0 for availability and 0 for interest.
- Hours that were sent back look unlogged on Dashboard.
- Cancelled and finished shifts still say "waitlist open" or "Confirmed" in places.
- The certificate has no contact or signature line, and each "Create certificate" makes another code.
- The coordinator's certificate window has no Save button.
- Searching volunteers for "nguyen" does not find "Nguyễn".
- No text size setting (fixed: Ctrl with +, - or 0). The empty tally marks are 1.16:1 in dark mode.
- Wording: `shift_reminder` in the outbox; "1 approved entries"; "admin" and "coordinator" for one role; "You've been removed" when you cancelled yourself; "Fewest people first" sorts by something else; example names that clash with their dates ("Thanksgiving Meal Prep" on Dec 29).
- Professionals would miss: adding hours for someone, roster edits and no-shows, repeating shifts, real email.

## Strong sides

- **Nobody got stuck in the main loop.** Sign up, log hours, get them approved and get a certificate worked for everyone who tried it. Problem 2 was the only dead end; Theo and Evelyn needed a second copy to get past it.
- **The numbers are right.** Marcus, Evelyn and Sam's group added them up by hand: home, directory, report, CSV and PDF agreed.
- **Shift first, account last.** Real shifts before giving a name was the most praised moment.
- **Errors understand meaning:** "This shift was 3 hours long, so you can log at most 3."
- **Dashboard asks for finished hours**, already filled in.
- **Nothing doubles.** Fast double clicks never made two of anything.
- **Fast and clean:** first screen painted in about 0.3 s, no app errors in any console, no memory growth, Lighthouse accessibility 100 on nearly every screen (one 95, a message caught fading).
- **Keyboard only works from start to finish**, with no traps.

## Not covered

Real people, a real screen reader, printing on paper, and other computers.
