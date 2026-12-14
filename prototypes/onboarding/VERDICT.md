# Onboarding prototype: verdict (2026-12-13)

**Question.** What should a Duolingo-effective volunteer onboarding look like for Turnout?

**Method.** We built three structurally different variants on `/signup?variant=A|B|C`:

| Variant | Built by |
|---|---|
| A, The Path | GPT 6.3 Astra |
| B, First win | Sonnet 5.5 |
| C, Season pledge | Opus |

A harness (`shoot.mjs`, `walks.mjs`) walked each variant end to end at 1280 and 960 and counted the inputs. Two reviewers who hadn't built anything scored all three against the rubric in `research.md`. The rubric is drawn from Duolingo's published results and Gollwitzer.

| | Inputs to a shift | Inputs to finish | Astra /16 | Sonnet /16 |
|---|---|---|---|---|
| A The Path | 9 | 16 | 8 | 7 |
| B First win | 1 | 9 | **9** | **10** |
| C Season pledge | 4 | 9 | 6 | 5 |

**Answer: B.** Show real shifts first. Holding one takes one tap. Then a when-and-how plan, and the account comes after that.

Both reviewers agreed on what B should take from the others:
- **From A:** a day-before reminder that names the chosen shift, asked after the plan with a "free up your spot if plans change" reason.
- **From C:** the live goal projection ("At 2 h a week, 40 hours by May 2") as a weekly-goal pick, with A's plain ladder ("one short shift each week") in the optional tune step.

Must-fixes before B becomes the real sign-up:
1. A full shift joins the waitlist. It never says "Spot held" (`variant-b.tsx` hold button).
2. The account step gets a neutral title and a real "Later". It shouldn't say "Don't lose your spot", and the hold must be honest about being kept until you save.
3. Every commitment can be undone: a held shift can be changed or released in two taps. "Lock in my plan" says what's still missing.

Not checked: dark mode, screen-reader pass, the `.ics` download inside Electron.

## Built (2026-12-13)

B is now the real sign-up (`SignupPage` in `app/src/renderer/src/pages/auth.tsx`, described in `app/DESIGN.md`).

What came across from the review:
- **Full shifts say waitlist.** They read "Join waitlist" and "you'd be #N on the waitlist", never "Spot held".
- **The account step is neutral.** It's titled "Save your spot". It says plainly that nothing is saved until the account exists, and "Change" or Back always lets you leave the pick.
- **Plan answers are required but explained.** The plan button waits for both answers and says which one is missing.
- **From A, reminders are stated, not asked.** Turnout already reminds confirmed volunteers a week ahead, so there's no permission to request.
- **From C, the season goal comes with tally marks.** It's saved as the profile's `hour_goal` through the new `hourGoal` field on `auth.signup`.

The variant sources and the switcher moved to `source/` as the record. They no longer build, so `shoot.mjs` only runs on a checkout from before this change.
