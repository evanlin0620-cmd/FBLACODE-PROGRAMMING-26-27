# Sign-up look prototype: shared brief for variant authors (2026-12-17)

PROTOTYPE, throwaway. **Question: how should Turnout's sign-up use icons, the Turnout mark (logo) and motion?**

The flow is settled (prototypes/onboarding/VERDICT.md) and stays: **pick a shift → make the plan (travel + company) → season
goal → create account**, with "Create an account without a shift" always one click away, full shifts saying "Join
waitlist" / "you'd be #N", and nothing saved until the account step. Keep every one of those facts and the same copy
intent. You are changing the visual and motion language, not the steps.

## Where it lives
- Route: `/signup?variant=A|B|C` (hash router). Host: `app/src/renderer/src/dev/prototype/signup-look/host.tsx`. Read it.
- Your variant is ONE file, `variant-a.tsx`, `variant-b.tsx` or `variant-c.tsx` in that folder (replace the placeholder).
  You may add `variant-x-*.tsx` helpers beside it. **Touch nothing else**: not host.tsx, auth.tsx, main.css, DESIGN.md.
- Contract: `export const name = '<2-3 word name>'` and `export default function VariantX({ deck, onDone }: ProtoProps)`.
  `deck` is the open shifts (`Activity[]`, `app/src/shared/types.ts`). At the end call `onDone({...})` with everything
  collected (shift id or null, travel, company, goal, fullName, email). NO writes: no `useMutation`, no `api(...)`.
- Put `data-proto-next` on the ONE primary action of each stage (the first stage: the first shift's pick button). Label
  account fields exactly "Full name", "Email", "Password". The judge harness relies on both.

## Read first
1. `app/src/renderer/src/pages/auth.tsx`, `SignupFlow` and its helpers (Toggle, Strength, PickedCard, TRAVEL, COMPANY,
   goal options): the real flow you are re-skinning. Reuse its imports freely (`TypeMark`, `TYPE_STYLE`, `Slots`,
   `BrandMark`, `TallyMarks`, `fmtDay`, `fmtRange`, `spotsLabel`, `scoreActivity`, `signupSchema`, ui components).
2. `app/DESIGN.md` (tokens, type, Brand mark rules, Motion timing) and `docs/research/signup-ui-principles.md`.
3. Current screenshots: `app/tests/e2e/screenshots/00a-signup-pick.png`, `00b-signup-plan-960.png`, `00c-signup-account-960.png`.

Problems we already see in the real page: activity-type chips have no icons while the summary card does (icons used
inconsistently); the "Example data" badge breaks the headline mid-sentence; at 960 the summary card on the account step
squeezes the shift into a narrow wrapping column; the password strength bars are 2px hairlines; the mark (logo) appears
only as a 24px header glyph and the page never uses its "four counted, the fifth is you" idea.

## Hard rules (the judge checks these)
- Colours only through tokens (`bg-card`, `text-text-2`, `bg-primary`, `TYPE_STYLE[t].tint`...). Works in dark mode.
- Motion only through existing tokens: `duration-*` classes, `ease-snappy`/`ease-glide`, the `animate-*` utilities in
  main.css, `motionMs()`/`step()` from `lib/motion.ts`, `var(--vt-*)`. A `<style>` block is allowed only if every time in
  it is a `var(--...)`. `npx vitest run tests/unit/motion-timing.test.ts` (from `app/`) MUST pass: no literal ms, hover or
  press feedback ≤ 100 ms, transitions < 1000 ms.
- `prefers-reduced-motion: reduce` drops movement (opacity at most). Hover/press feedback ≤ 100 ms. Nothing animates on
  keystrokes except validation clearing.
- Icons: lucide-react only, one stroke width per size, every icon either paired with a visible label or with an
  `aria-label`; decorative ones `aria-hidden`.
- Fits 1280x800 and 960x640 with no horizontal scroll; the primary action of each stage visible without scrolling at
  1280x800. Keyboard-operable, visible focus.
- `npm run typecheck` (from `app/`) passes.

## Check your own work
Other authors build at the same time: always use your own `out-proto-<your letter>` folder, never `out` or `out-proto`.
```
cd app && npx electron-vite build --mode prototype --outDir out-proto-x && node ../prototypes/signup-look/shoot.mjs X out-proto-x
```
Look at `prototypes/signup-look/shots/X-*.png` (light/dark, 1280/960, every stage) and `results-X.json` (stages, done,
foldMisses, overflow, errors). Fix what you see, then repeat. Finish when `done` is true for all four runs of your variant,
no errors, no overflow, typecheck and the motion test pass.

Final reply: the variant's name, its idea in two lines, and the honest weak spots.
