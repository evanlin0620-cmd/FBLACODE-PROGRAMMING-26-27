# PROTOTYPE: whole-app redesign, 2026-12-27 (throwaway)

**Question.** What should all of Turnout look like if we took it as far as it can go?
**A** is today's UI. **B, C, D** are three structurally different redesigns, switched with `?variant=` (`cd app && npm run prototype`, Alt+Left/Right).

| | Lead idea |
|---|---|
| B | **Workbench.** A dense, fast, expert tool: list and detail side by side, a command bar (Ctrl+K), keyboard first, tables that earn their space, very little chrome. |
| C | **Noticeboard.** No sidebar. Time is the spine (week and calendar), shifts are posters in their activity colours, editorial type with strong scale contrast. |
| D | **One thing at a time.** A slim rail; each home is a short queue of what to do next with one large action; everything else is one quiet step away. Friendliest to a first-time user. |

Take the idea far. If a better version of it breaks a current convention (layout, density, colour, motion, how a task flows), break it. Do not settle for the current screens restyled.

## Fixed
- Name Turnout, `BrandMark`, the Allo typeface, Lucide icons. Offline; no new dependencies, no remote assets.
- Window 1280x800, smallest 960x640. Light and dark. WCAG 2.2 AA contrast, visible focus, labels on inputs, keyboard use, no meaning by colour alone, reduced motion respected.
- Plain, short, friendly words. Never invent data, scores, testimonials or features the API can't back.
- Two roles. Volunteers never see other volunteers' names.
- Read `app/PRODUCT.md`. `app/DESIGN.md` describes A; you may depart from it.

## Shape and "AI slop" (from two reels the user picked, 2026-12-27)
- **Shape says what the product feels like.** Round reads as friendly and calm, sharp and pointed as tense. Turnout is neighbours helping out, so every variant is round, each in its own way: B soft rectangles, C cut paper, D pills and round strokes. Carry it through buttons, fields, charts, marks and pictures.
- **No pile-up of generated-looking signs:** arrows on buttons and links (Back, Earlier and Later may keep theirs), dots between words (write a comma, colon or sentence), a label above every heading, cream pages, one italic word, sparkles, everything in a card, "quiet" or "real" in copy, numbered sections, pulsing dots, glows, serif display type, coloured left borders, three equal icon cards, pills above a headline, made-up numbers, two-word sentences, sections fading in on scroll, dithering.

## Code
- Your variant lives only in `app/src/renderer/src/prototype/<b|c|d>/`. Edit nothing outside it: not App.tsx, main.css, shared components, or another variant. Other agents work in this checkout now.
- `index.tsx` exports a `ProtoVariant` (../types.ts): `Shell` and `pages` keyed by App.tsx route paths. A route you leave out shows the current page.
- Styles: Tailwind, plus your own `theme.css` imported by your index.tsx with EVERY selector scoped under `html[data-proto="<key>"]`. Override the tokens from `assets/main.css` there, and dialogs and reused components follow.
- Read data with `useQuery` / `api` from `@/lib`, as current pages do. Reuse logic, forms and dialogs freely. Reads are real; main actions may call the real mutations (throwaway data), otherwise a toast "Prototype: not saved". No tests, no persistence, no abstractions.
- Several agents share this checkout: run the shoot script as `TAG=-yourname node ...` so builds do not collide.
- The switcher sits at the bottom centre; keep nothing essential under it.

## Checking
- `node prototypes/ui-2026-12-27/shoot.cjs <key> [regex of screen names]` from the repo root builds only your variant, screenshots each screen at 1280, 960 and dark into `shots/<key>/`, and prints overflow and console errors. LOOK at the pictures.
- `cd app && npx tsc --noEmit -p tsconfig.web.json --composite false` must be clean for your folder (ignore errors in other variants' folders; they are mid-work).
- Never commit, never `git checkout`/`restore`/`stash`, never touch %APPDATA%, never run graphify.
