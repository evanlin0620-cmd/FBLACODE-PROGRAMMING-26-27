# Sign-up look prototype: verdict (2026-12-17)

**Question.** How should Turnout's sign-up use icons, the Turnout mark and motion? The flow itself (pick a shift → plan →
goal → account) was settled on 2026-12-13 and was not reopened.

**Method.** Three structurally different variants ran on `/signup?variant=A|B|C`, each built by a different model:

| Variant | Idea | Built by |
|---|---|---|
| A, Type-led shifts | The activity type's tile and icon run from the filters to the rows to the picked summary | GPT 6.3 Astra |
| B, Mark Counts | A large Turnout mark replaces the progress bar; the fifth green stroke lands on account creation | Sonnet 5.5 |
| C, Shift Ticket | A ticket for the chosen shift fills in as you answer, with the mark printed on it | GPT 6.2 Astra |

Judges that hadn't built anything:
- **The harness** (`shoot.mjs`). It walked every variant at 1280 and 960, in light and dark. All 12 runs finished, with no page errors and no horizontal overflow.
- **The motion-timing unit test**, which all three variants pass.
- **GPT 6.2 Sol.** It scored seven criteria with file and screenshot evidence. The full scoring is in `VERDICT-REVIEW.md`.

| | Total /28 |
|---|---|
| A Type-led shifts | **25** |
| C Shift Ticket | 20 |
| B Mark Counts | 14 |

**Answer: A.**
- C lost points for the serif, the handwritten face and mono captions used outside the places DESIGN.md allows.
- B lost points because it made the plan answers optional, its strength meter never filled, and its side rail breaks the one-column rule.

**Folded into the real sign-up:**
- From A:
  - Type tiles on the filter chips and shift rows, keeping the 4px type-tint edge DESIGN.md asks for.
  - The organization and "Example data" moved into the header, so the headline no longer breaks.
  - Labelled progress segments.
  - A full-width picked-shift summary on the account step, so it no longer squeezes at 960.
  - A thicker strength meter.
  - Direction-aware stage changes.
- From C: the plan resets when you switch to another shift.

**Not taken:**
- B's fifth-stroke celebration. Account creation lands on the dashboard straight away, and holding it back for an animation would make people wait.
- C's answer moving into its slot. It costs a view transition per tap and adds little.

Source is kept in `source/` (it no longer compiles: the app's switcher was removed). Screenshots are in `shots/`.
