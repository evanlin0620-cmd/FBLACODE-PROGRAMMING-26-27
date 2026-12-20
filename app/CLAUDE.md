# app/ — the Turnout Electron app

## Commands (run from `app/`)

```bash
npm run test:e2e     # builds, then Playwright drives the real app; refreshes tests/e2e/screenshots
npm run test:qa      # builds, then runs tests/qa against a production-scale throwaway database (see docs/qa/inventory.md)
```

Before calling UI or service work done: typecheck, `npm test`, and `npm run test:e2e` for anything a user can see. Run lint as `npx eslint src tests` (40 s; `npm run lint` also walks other folders). Seven errors predate this work: five `react-refresh/only-export-components` (`form.tsx`, `button.tsx`, `tabs.tsx`, two in `session.tsx`) and two `set-state-in-effect` (`hooks.ts`, `profile.tsx`); don't count them as yours. The thousands of `prettier/prettier` warnings are line-ending noise.

## Shape of the code

UI → `api('name', input)` → preload → `main/ipc.ts` → `services/` → `db/`. Each layer talks only to the next. Details: `../docs/architecture.md`.


## UI

- The organization's name comes from `useSession().org`. Capacity is drawn with `Slots` / `SpotsRow`; a shift card starts with `TypeBand`, coloured by `lib/activity-style.ts`.
- Use color tokens (`text-text-2`, `bg-card`) so dark mode works. The full design rules are in `DESIGN.md`; read it before changing how something looks.
- Smallest supported window is 960x640. Check there as well as 1280x800.
