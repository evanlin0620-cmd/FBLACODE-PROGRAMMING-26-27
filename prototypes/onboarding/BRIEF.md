# Onboarding prototype: shared brief for variant authors

PROTOTYPE, throwaway. Question: what should a Duolingo-effective volunteer onboarding look like for Turnout?

## Where it lives
- Route: `/signup?variant=A|B|C` (hash router). Host: `app/src/renderer/src/dev/prototype/onboarding/host.tsx`. Read it first.
- Each variant is ONE file: `variant-a.tsx`, `variant-b.tsx`, `variant-c.tsx` in that folder. Edit only your own file
  (you may add `variant-x-*.tsx` helpers beside it). Do not touch host.tsx, auth.tsx or anything else.
- Contract: `export const name = '<2-3 word name>'` and `export default function VariantX({ deck, onDone }: ProtoProps)`.
  `deck` is the open shifts (`Activity[]`, see `app/src/shared/types.ts`). Call `onDone(state)` at the end with everything
  the flow collected. NOTHING may write: no `useMutation`, no `api(...)` calls. The host shows the state instead.

## Who and what
Turnout is an offline desktop app (Electron, React, Tailwind v4, shadcn) where a nonprofit's volunteers find shifts and log
hours. Users: high-school and adult volunteers, often working toward a school service-hours requirement. Read
`app/PRODUCT.md` and `app/DESIGN.md` (colors, type, motion, do's and don'ts) before drawing anything.
The current sign-up (`SignupPage`/`SignupForm` in `app/src/renderer/src/pages/auth.tsx`) is one page: two questions
(interests, free days), name/email/password, and a fan deck of shifts that re-sorts by match and offers "hold my spot".
Match scoring: `scoreActivity(a, { skills: [], interests, availability: freeDays.map((weekday) => ({ weekday, ...FREE_DAY })) })`
from `@shared/recommendations` (score 0-100; `MIN_MATCH` = 50 is the bar for calling it a fit).

## Duolingo methods to use (do what they do, not how they talk)
- One decision per screen, big tappable choices, a progress bar, Back always available.
- Value before the account: the person gets something real (a matched shift, a held spot) before any form.
- A commitment the person picks themselves (Duolingo's daily goal); say it back to them as a promise.
- Immediate, specific feedback after each answer (the result visibly changes), and one earned celebration, not confetti everywhere.
- Account creation framed as saving progress already made; ask for only what's needed.
- Ask permission for reminders with the reason attached, after the value, not before.

## Rules
- Use the project's tokens and components (`@/components/ui/*`, `Button`, `TypeBand`, `Slots`, `fmtDay`/`fmtTime` from
  `@/lib/format`, `cn`). Colors through tokens (`bg-card`, `text-text-2`, `bg-primary`) so dark mode works. No new
  dependencies, no emoji, no gradients/glows, no mascot.
- Must work at 960x640 (the minimum window) and 1280x800. Full keyboard use, visible focus, labelled controls,
  `prefers-reduced-motion` respected (the CSS already zeroes animations under it; don't add JS-timed motion that ignores it).
- Prototype quality: no tests, minimal error handling. But it must typecheck: run `npm run typecheck` in `app/`.
  Do NOT run `npm run build`, `test:e2e` or `dev` (another agent shares the `out/` folder).
