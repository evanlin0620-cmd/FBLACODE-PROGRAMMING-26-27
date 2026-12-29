# app/ — the Turnout Electron app

## Checks (run from `app/`)

| Command | Takes | Run it |
|---|---|---|
| `npm run check` | 12 s | after every change: types, unit tests, lint. Must exit 0; there are no known failures to ignore |
| `npm run test:e2e` | 25 s | before calling anything a user can see done; refreshes `tests/e2e/screenshots` |
| `npm run test:breaks` | 1 min | after a layout change: every screen with worst-case, empty and demo data |
| `npm run test:gate` | 7 min | once before a push that changes motion, focus or colour: errors, overflow, axe, focus, animated properties, dropped frames |
| `npm run test:qa` | 1 min | after a query, list or service change: production-scale data (`docs/qa/inventory.md`) |

While you work on one screen, run only its states: `ONLY=approvals npm run test:breaks` (PowerShell: `$env:ONLY='approvals'`, and clear it afterwards). `ONLY` is a regular expression matched against the state's name, and works for `test:gate` too, where the name starts with the config: `ONLY='960-dark.*hours'`. Leave out the leading `/`: Git Bash turns `/hours` into a Windows path. That is enough while you iterate; run the full command once at the end, before the push.

Don't run two of the Playwright commands at once in this folder: they share the machine, which skews the frame and time budgets, and all but `test:breaks` rebuild the same `out/`.

## Shape of the code

UI → `api('name', input)` → preload → `main/ipc.ts` → `services/` → `db/`. Each layer talks only to the next. Details: `../docs/architecture.md`.

- `tx` uses `BEGIN IMMEDIATE` and doesn't nest; `createUser` already runs its own.
- Text searches go through `contains()` in `db/index.ts`, so `%` and `_` stay ordinary characters.
- Don't run Prettier over whole files; it reflows lines you didn't touch.

## UI

- The organization's name comes from `useSession().org`. Build pages from the pieces in `components/kit.tsx`. A shift is a `Flyer` (or a `Row` in a list), coloured by `data-activity={type}`, and its spots are `TearTabs` beside words.
- Use color tokens (`text-text-2`, `bg-card`) so dark mode works. The design rules are in `DESIGN.md`. Before changing how something looks, read its Overview, "Which piece when", Colors, Typography and Do's and Don'ts, plus the section for what you're changing (Motion for anything that moves).
- Every duration, delay and stagger is a token in `assets/main.css`, read in JS through `motionMs()` and `step()`. `motion-timing.test.ts` fails on a literal.
- Constrain grid tracks with `minmax(0,1fr)` and give single-column grids `grid-cols-1`: a bare `1fr`/`auto` track grows to its widest child and overflows.
- Smallest supported window is 960x640. Check there as well as 1280x800.
