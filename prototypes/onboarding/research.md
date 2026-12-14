# What Duolingo has published about why its onboarding works

"Measured" means Duolingo staff reported it first-party. Anything else is commentary. Changes are relative.

## 1. Duolingo's own evidence

**Deferred sign-up ("gradual engagement")**
- Measured, by Duolingo's then VP of Growth, in a First Round Review interview [1]: letting people do a lesson and see the skill set before signing up "increase[d] those sign-up metrics significantly". Moving the sign-up screen back "a few steps led to about a 20% increase in DAUs".
- Measured [1]: swapping a big red "Discard my progress" button for a quiet "Later" helped. Duolingo now has three dismissible "soft walls" and then a hard wall after several lessons. Without the soft walls priming it, the hard wall "perform[s] significantly worse". Wall tuning added +8.2% DAUs about three years after the first test.
- "Gradual engagement" is Appcues vendor jargon. I found no Duolingo post using it.

**Daily goal**
- Measured [1]: goal-setting was added to account setup so streaks could exist. The interview says user-determined matters more than accurate, and a goal gave notifications a reason to fire.
- Measured [2]: learners with the "intense" goal tier were least likely to hold a streak. Nearly 40% of two-day-active learners with no streak had it. "Establishing a goal appeared to be a barrier to forming a daily habit."
- Measured [2]: decoupling the streak (one lesson extends it) from the goal gave +3.3% Day-14 retention, +1% DAUs and +19% daily learners on a streak among new learners. Fewer people hit their goal. Duolingo concluded a low barrier matters more early than volume.

**Placement test**
- Described [3]: an adaptive test, quick on purpose, "don't want your first experience … to feel like … a long exam". Simulations only; no retention number.

**Streaks and first-week mechanics**
- Measured [2]: reaching a 7-day streak makes a learner 2.4× more likely to return the next day. This is correlational, and the post does not claim cause.
- Measured [4]: a streak-extension animation raised the chance a brand-new learner was still active 7 days later by +1.7%. A 7-day streak goes with 3.6× course completion (also correlational). Letting learners hold two Streak Freezes raised daily actives +0.38%.
- Measured [5]: a "Weekend Amulet" streak shield gave 4% higher return after a week. A Streak Wager gave +14% Day-7 retention. [1] reports the amulet differently: +2.1% on D7 and +4% on D14. The two sources disagree; I could not reconcile them.
- Measured [6], from a former Duolingo CPO: streak work plus other efforts lifted current-user retention 21% over four years. The streak-saver notification was "our first big win". Leaderboards raised learning time 17%. He calls the streak-length link "correlation and selection bias".

**Notification permission timing and copy**
- Permission-prompt timing: **I found no first-party source.** Every claim about when Duolingo asks, or why, comes from blogs and screenshot galleries. Treat all of it as unverified.
- Copy and timing, measured [1]: the "Hi, it's Duo" personalised message beat funny, imperative, vocabulary and in-notification quiz variants, worth +5% DAUs. Reminders go out 23.5 hours after last use, on the assumption that the last session time suits the user.
- Measured [7]: a bandit that picks the daily reminder template raised DAUs 0.5% and new-user retention 2% over a strong baseline. Novelty wears off, so repeating a template hurts.
- Rule [6]: "protect the channel". Do not raise volume, because opt-outs are permanent.

**Unverified:** retention figures in vendor posts (Appcues, UserGuiding, Taplytics). I could not trace them to Duolingo.

## 2. Implementation intentions and commitment devices

- **Gollwitzer & Sheeran (2006)** [8], meta-analysis of 94 independent tests: if-then plans ("when/where I will…") add a medium-to-large effect on goal attainment over goal intentions alone, **d = .65**. Sample size not confirmed.
- **Gollwitzer (1999)** [9], as reported:
  - Writing when and where raised completion of a hard holiday task from about one fourth to two thirds.
  - A Christmas-Eve report went from one third to three fourths.
  - Easy tasks gained nothing (80% either way): plans help when starting is hard.
  - Strong intention alone produced 53% completion on a breast self-exam, versus 100% with a when/where plan. A student exercise study went from 39% to 91%.
- **Bryan, Karlan & Nelson (2010)** [10]: a review that separates hard commitments (real costs) from soft ones (psychological costs only). I did not retrieve the full text, so no effect size is reported. Duolingo's streak is a soft commitment [4].

## 3. Scoring rubric for the three volunteer-shift onboarding prototypes

Score each 0 (absent), 1 (partial), 2 (clear). Maximum 16. Each is checkable in screenshots or a click-through.

| # | Criterion | Observable check | Source |
|---|---|---|---|
| 1 | **Value before account.** The person sees real shifts, or holds a shift, before any account wall. | Count taps before a shift is visible. | [1] |
| 2 | **Soft ask first.** Sign-up prompts are dismissible with a plain "Later". Dismiss is not styled as a loss. | Look at the dismiss control's label and weight. Is there a later hard gate? | [1] |
| 3 | **Self-chosen goal.** The volunteer picks their own target (hours or shifts per month), modest default. | Is the target editable? A heavy pre-selected tier fails. | [1][2] |
| 4 | **One-step first win.** A single small action registers as progress without meeting the whole goal. | After the first signup, does a progress mark appear? Does it need the full goal? | [2] |
| 5 | **When/where plan.** It asks which day, time and place they will show up, not only how often. | A day/time picker is present and tied to a real shift. | [8][9] |
| 6 | **Permission after commitment.** Notification consent comes after the goal or plan. Its copy names the person's own shift, with a soft pre-prompt before the system dialog. Never screen one. | Position in the flow and the exact copy. *Inference only: no Duolingo source on timing.* | [1][6] |
| 7 | **Immediate felt progress.** The first completion shows a visible, animated mark that grows. | Compare screens before and after the first action. | [4] |
| 8 | **Slack, not guilt.** Missing or rescheduling is easy and the copy is neutral, with no streak-loss threat. | Can a shift move or cancel in two taps? Is the copy blame-free? | [4][5] |

Evidence strength: 1, 3, 4, 8 rest on Duolingo A/B results. 5 is external meta-analysis. 6 is partly inference.

## Sources

1. First Round Review, "The Tenets of A/B Testing from Duolingo's Master Growth Hacker": https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker
2. Duolingo Blog, "Improving the streak": https://blog.duolingo.com/improving-the-streak/
3. Duolingo Blog, "Partial credit: improvements to Duolingo's placement test": https://blog.duolingo.com/partial-credit-improvements-to-duolingos-placement-test/
4. Duolingo Blog, "The habit-building research behind your Duolingo streak": https://blog.duolingo.com/how-duolingo-streak-builds-habit/
5. Duolingo Making, "How Streaks keep Duolingo learners committed": https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals
6. Jorge Mazal (former Duolingo CPO), Lenny's Newsletter, 2023-02-28: https://lennysnewsletter.com/p/how-duolingo-reignited-user-growth
7. Yancey & Settles, KDD 2020: https://research.duolingo.com/papers/yancey.kdd20.pdf
8. Gollwitzer & Sheeran (2006), *Advances in Experimental Social Psychology* 38, 69-119, doi:10.1016/S0065-2601(06)38002-1
9. Gollwitzer (1999), *American Psychologist* 54(7), 493-503, doi:10.1037/0003-066X.54.7.493
10. Bryan, Karlan & Nelson (2010), *Annual Review of Economics* 2, 671-698
