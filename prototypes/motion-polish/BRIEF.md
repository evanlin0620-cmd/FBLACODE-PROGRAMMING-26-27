# Motion and polish prototype: brief for variant authors (2026-12-20)

PROTOTYPE, throwaway. **Question: how should Turnout's volunteer home and its shift sheet look and move?**
The volunteer home is the most-seen screen; the welcome entrance after sign-in and the shift sheet carry most of the
app's motion. Whatever wins gets folded into the real page and its motion rules applied app-wide.

Settled and staying (don't reopen): the "Agenda" structure (one column, time first): hours as one line with the
tally marks, "needs your hours" rows, the 7-day strip that jumps to a day, then one list of your shifts and suggested
ones grouped by day, each row with its own action; plus the footer links. The same data and the same actions.
You are changing the visual treatment, hierarchy details, and above all the motion, not the information.

## Where it lives
- Route: `#/dashboard?variant=A|B|C|D` in a prototype build. Host: `app/src/renderer/src/dev/prototype/motion/host.tsx`
  (read it; A is the current page). The choice is kept in sessionStorage so the sign-in entrance plays your variant.
- Your variant is ONE file: `variant-b.tsx`, `variant-c.tsx` or `variant-d.tsx` in that folder (replace the placeholder).
  You may add `variant-x-*.tsx` helpers beside it. **Touch nothing else**: not host.tsx, the real pages, components/,
  main.css, DESIGN.md. If you need a new motion token, define it in a `<style>` inside your variant whose values are
  `var(--existing-token)` or `calc()` of them, and list it in your final reply as a proposed token.
- Contract: `export const name = '<2-3 word name>'` and `export default function VariantX(): React.JSX.Element`.
  Start by copying `app/src/renderer/src/pages/volunteer/dashboard.tsx` and build from there. You may build your own
  shift sheet (copy `ShiftSheet` from `components/journey.tsx` into a helper file) or restyle around the real one.
- The shift-sheet opener on each of your own shifts must keep an accessible name ending in `, shift details`
  (the harness clicks the first one).

## Read first
1. `app/DESIGN.md`: tokens, type, "Motion", "Motion timing", "Where it moves", "Interaction rules", "Volunteer home".
2. `app/src/renderer/src/assets/main.css` (every motion token and keyframe), `lib/motion.ts` (`motionMs`, `step`),
   `lib/spring.ts`, `lib/utils.ts` (`entrance`), `components/count-up.tsx`, `components/journey.tsx` (TallyMarks, ShiftSheet).
3. Current look: `app/tests/e2e/screenshots/02-volunteer-dashboard.png`, `02b-shift-sheet.png`, `02c-volunteer-dashboard-960.png`.
4. The audits other agents are writing in `prototypes/motion-polish/audits/` (read whichever exist when you start).

## Hard rules (the harness and the motion test check these)
- **Only compositor properties move**: opacity, transform, translate, scale, rotate. Never animate width, height,
  grid-template-rows, max-height, margin, padding, top/left. Avoid keyframes on clip-path, filter, background-color,
  box-shadow, stroke-dashoffset (the harness flags them). Colour transitions on hover/focus are fine.
- Timing only through tokens: `duration-*` classes, `ease-snappy` / `ease-glide`, `animate-*` utilities, `motionMs()` /
  `step()`, `var(--vt-*)`. `npx vitest run tests/unit/motion-timing.test.ts` (from `app/`) MUST pass: no literal ms,
  hover/press feedback ≤ 100 ms, any sequence < 1000 ms. Nothing makes the person wait for an animation to act.
- `prefers-reduced-motion: reduce` drops movement (opacity at most).
- Colours only through tokens (`bg-card`, `text-text-2`, `TYPE_STYLE[t].tint`...). Light and dark must both work.
- Accessibility: zero axe critical/serious; every control keyboard-reachable with a visible focus ring; icons
  lucide-react, decorative ones `aria-hidden`, icon-only buttons with `aria-label`.
- Fits 1440x900 and 960x640 with no horizontal scroll. `npm run typecheck` (from `app/`) passes.
- Hover, press (scale 0.97, not on focus-visible) and focus feedback on every interactive element.

## Check your own work
Other authors build at the same time: use your own `out-proto-<letter>` folder.
```
cd app && npx electron-vite build --mode prototype --outDir out-proto-b && node ../prototypes/motion-polish/shoot.mjs B out-proto-b
```
Look at `prototypes/motion-polish/shots/B-*.png` (light/dark, 1440/960, home, sheet, 960 scrolled end),
`frames/B/*.png` (entrance, sheet open/close, slowed 10x, labelled in animation ms) and `results-B.json`.
Fix what you see and repeat. Finish when results show no layout-anim, no jank, no axe, no overflow, no errors in all
four runs, and typecheck plus the motion test pass. (Jank can be noise while other builds run; rerun once before
chasing it.)

Final reply: the variant's name, its idea in two lines, proposed tokens if any, and the honest weak spots.
