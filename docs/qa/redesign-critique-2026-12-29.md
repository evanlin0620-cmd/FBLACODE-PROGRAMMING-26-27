# Redesign critique, 2026-12-29

Eight fresh AI critics (Opus, Astra, Sonnet, Sol, Haiku) reviewed the uncommitted redesign from 72 pictures and the running app. **All 19 are fixed, 2026-12-29** (18: apart from old saved messages, which keep their wording), and so are the first three new features; how is in `handoff.md`. The text below is as it was found. Scores: consistency 8, visual 7.5, judge 7, motion 7, accessibility 7, new volunteer 6.5, coordinator 6.

"Checked" means the lead reproduced it in the app or its source. The rest rests on the critic's own evidence.

## Bugs
1. **Double-clicking Sign up cancels it** (checked at 150 ms). Cancel appears under the pointer.
2. **A slow double-click on Approve approves the next person too** (checked at 400 ms). No Undo in the message.
3. **A cancelled shift still says "You're in"** for the 5 s Undo wait (checked), and changing page removes the Undo.
4. **"Next open shifts" in the coordinator sidebar lists full ones** (checked): `app-shell.tsx` filters on status, not spots.
5. **Waitlisted shifts look booked** in the volunteer's sidebar and the My shifts count.

## Finding people for a shift (judge and coordinator, separately)
6. **Find people on the top flyer opens a shift with no suggestions** and no other way to invite. Checked: 5 of 9 upcoming shifts suggest nobody.
7. **Suggested people aren't free then, and the row doesn't say so.** Checked: Maria is 70% for a Friday; she is free Wednesday and Saturday. Skills give 50 points, free time 30, cutoff 50.

## Design
8. **Find a shift at 960x640:** the first Sign up button sits at the bottom edge (four critics).
9. **Back loses your place** and the flyer doesn't fly back; coordinators get no flight at all.
10. "Pull to sign up" looks like a button, but a click does nothing useful.
11. Hours to check doesn't show how long the shift was.
12. The Log hours panel is a bright pale slab in dark mode (two critics).
13. The certificate preview mixes buttons and empty lines into the paper.
14. A new volunteer's "Suggested for you" can be empty; sign-up blocks days with no shift and never describes the work.
15. Calendar flyers are cramped, worst at 960; the empty preview crowds New activity at 960.
16. The Approved stamp passes in a quarter second; toasts cover controls.
17. 22 Tab presses from the search box to the first Sign up.

## Words
18. Activity, shift and flyer for one thing. "Notifications" is titled "new emails" though nothing is emailed. Slots and spots, h and hours, two date styles.
19. Help answers "Can I sign up outside my usual free times?" wrongly (checked).

## New features they asked for (scope)
Contact details for the coordinator; adding volunteers by hand; backup and restore; old and new values in the audit log.

## Ruled out
- Ctrl and + does change text size (checked: 100% to 120%).
- The sign-in clipboard's "5 of 6" was caught mid-animation; it settles at 4.
