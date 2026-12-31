# Turnout architecture

Turnout is an offline desktop app (Electron) for one nonprofit's volunteer program.
Everything runs on one computer: the UI, the backend logic and a local SQLite file.
There is no server and no network traffic; "emails" are rows in a simulated outbox.

Code lives in `app/src`, split into four layers. Each layer only talks to the one next to it.

```
renderer (React UI)  ──api('name', input)──▶  preload  ──ipcRenderer.invoke('api')──▶  main/ipc.ts
                                                                                          │
                                                       services (rules + RBAC + zod)  ◀──┘
                                                                  │
                                                       db (node:sqlite, one file)
```

`src/shared` is imported by both sides: types, zod schemas, the API contract, time helpers, help content.

## Layers

### `src/main` (Electron main process, the backend)

| File | Job |
|------|-----|
| `index.ts` | Entry point. Opens the DB in `userData/servehub.db`, marks old demo-seeded installs as the example (`migrateLegacyInstall`), keeps to one running copy, registers IPC, handles text size (Ctrl with +, - or 0), creates a sandboxed window (`contextIsolation`, no Node, `sandbox: true`). Blocks navigation away from the app and opens only `https://` links externally. |
| `window-state.ts` | Remembers the window's size, place and maximized state in `userData/window-state.json` (saved after each resize or move and on close). On launch it restores them, shrunk and pulled onto a screen that is connected now. |
| `ipc.ts` | The single IPC channel `api`. Checks the sender is the app's own page, looks up the handler by name, builds a `Ctx`, and always returns `Result` (`{ ok, data }` or `{ ok: false, error }`). `AppError` becomes a friendly message; anything else is logged and returned as `INTERNAL`. Holds the logged-in `session` (main process only, the UI can't forge it). Also owns the actions that open a file dialog: CSV export, print-to-PDF, and saving or picking a backup. The picked backup's path stays here, so the page can't name a file to open. |
| `db/index.ts` | `openDb` (foreign keys on, WAL for files), `tx` (`BEGIN IMMEDIATE` … `COMMIT`/`ROLLBACK`), and the `one` / `all` / `run` query helpers. Registers the SQL function `fold`, which searches use. |
| `db/schema.ts` | `CREATE TABLE IF NOT EXISTS` for users, volunteer_profiles, skills, volunteer_skills, availability, activities, activity_skills, signups (with `reminded_at` and `plan`, added by a guarded ALTER in `db/index.ts` for older databases), invites, hour_logs, notifications, certificates, settings, audit_log. CHECK constraints repeat the key rules (hours 0–24, end after start, capacity > 0). `SCHEMA_VERSION` is written into every backup: **raise it whenever you add a table or column**. |
| `db/seed.ts` | `DATA_TABLES` lists every table that is wiped and restored: **add a new table to it**. `seedDemo`: wipes all tables and loads a demo nonprofit with dates relative to "now". Runs only when someone picks the example organization on Welcome, or resets it in Settings. A fresh install starts empty. Demo logins are in the file header and README. |
| `services/context.ts` | `Ctx = { db, user, now }`, the RBAC guards `requireUser` / `requireAdmin` / `requireVolunteer`, and `parse` (zod → `AppError('VALIDATION', fields)`). Every service starts with a guard. |
| `services/auth.ts` | scrypt password hashing, sign-up (always volunteer), login, coordinators added by a coordinator, and `addVolunteer` (a coordinator makes the account and a temporary password). |
| `services/account.ts` | My account (email, a coordinator's name, password; each needs the current password) and a coordinator resetting a volunteer's password. The example's two “Try as…” accounts are refused. |
| `services/activities.ts` | `loadActivities` (sign-up counts and the viewer's status and waitlist position, plus one batched skills query), list and filter, create/update/cancel/delete, and roster. The public `activities.preview` call lists upcoming open shifts with counts. |
| `services/signups.ts` | Sign up (waitlist when full, no overlapping shifts; signing up again after cancelling makes a new row, so it goes last in line and is reminded again), cancel, `promoteFromWaitlist`, my shifts. All writes in one `tx`. |
| `services/hours.ts` | Log hours (confirmed, finished, ≤ shift length, no duplicates), approval queue, bulk approve/reject, `changeHours` and `withdrawHours` (the volunteer's own entry, only while it waits), `undoApproval` (the message's Undo: 15 s, same coordinator, only while the volunteer hasn't read about it), `reopenHours` (takes back an approval later, with a reason), `approvedTotal`. |
| `services/profiles.ts` | Volunteer profile (skills, interests, availability, goal), admin directory search and volunteer record. `suggestVolunteers` lists everyone who could take a shift, free people first, with how each one's free times fit (the page keeps the unlikely ones behind a button); `invite` refuses people who are busy then. |
| `../shared/recommendations.ts` | Pure scoring (shared, so sign-up can score before an account exists): skills 50 + availability 30 + interest 20, minus 25 when full. No DB access. |
| `services/reports.ts` | Volunteer dashboard, coordinator home stats (incl. shifts that need people), customizable hours report, CSV text, certificate issue/verify. Totals count approved hours only. |
| `services/backup.ts` | Save, check and restore a `.turnout` file (a copy of the whole database). A restore checks the file, keeps a copy of what it replaces in `userData/backups` (everything under 30 days old, and at least the newest five), then swaps all rows in one transaction and logs everyone out. The file is not encrypted. |
| `services/settings.ts` | Organization name, the coordinator contact volunteers see, first-run setup (`setupStatus`, `createOrganization`), loading the example, and `migrateLegacyInstall`. |
| `error-log.ts` | `logError`: unexpected errors go to `errors.log` in the data folder as well as the console. |
| `services/log.ts` | `notify` (outbox row) and `audit` (audit row) write helpers, inbox, mark-read, admin outbox and audit list. |

### `src/preload`

`index.ts` exposes exactly one function to the page: `window.api.call(name, input)` → `ipcRenderer.invoke('api', name, input)`. The page gets no Node, file system or raw IPC. `index.d.ts` types `window.api` for the renderer.

### `src/shared`

| File | Job |
|------|-----|
| `api.ts` | `ApiMap`: every call name with its input and output type. `ipc.ts` must implement all of them (typed `Handlers`), and the renderer's `api()` is typed from it, so a mismatch is a compile error. |
| `schemas.ts` | zod schemas for every form. The UI uses them for messages; the services run them again because the UI is not trusted. `fieldErrors` turns zod issues into `{ field: message }`. |
| `types.ts` | Data types (`Activity`, `HourLog`, `Profile`, …), `ACTIVITY_TYPES`, `WEEKDAYS`, `EXAMPLE_ORGANIZATION`, `DEFAULT_ORGANIZATION`, and `Result<T>`. |
| `errors.ts` | `AppError(code, message, fields?)`, the only error services throw on purpose. |
| `time.ts` | Stamps are local-time strings `YYYY-MM-DDTHH:mm` (they sort in time order, so SQL compares them directly). `toStamp`, `hoursBetween`, `weekdayOf`, `timeOf`, `prettyStamp`. |
| `calendar.ts` | `toIcs`: a shift as an `.ics` calendar file. |
| `fold.ts` | `fold`: lower case without accents, so “nguyen” finds “Nguyễn”. |
| `help.ts` | FAQ content and search for the Help page. |

### `src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)

- `App.tsx`: route tree with role guards (`PublicOnly`, `RequireRole`), error boundary, toaster.
- `lib/api.ts`: typed `api(name, input)`; unwraps `Result` or throws `ApiError(code, message, fields)`.
- `lib/hooks.ts` loads and refreshes data with `useQuery`. `useMutation` guards duplicate submissions, returns field errors and shows other errors in a shared `ACTION_ERROR` toast. The app shell clears it on navigation. `useShowMore` reveals lists a page at a time. `useWelcome` reads and clears the login flag for the home entrance.
- `lib/unsaved.ts` and `components/unsaved.tsx`: `<UnsavedChanges when={…}>` in a form asks before a link, Back or Log out throws it away. Navigate with `state: LEAVE` after saving to skip the question.
- `lib/leaving.ts`: cancellations waiting for Undo. They live outside the page, so Undo survives a page change and every page shows the shift as given up.
- `useKept` (`lib/hooks.ts`) and `useBack` (`components/kit.tsx`): Back returns to the same search, filters and scroll, and the flyer flies back to its place.
- `lib/session.tsx`: mirrors the main-process session (`auth.me`) and the light/dark theme.
- `lib/format.ts`: display formatting (`fmtDay`, `fmtRange`, `fmtHours`, `nowStamp`, `today`, …).
- `lib/utils.ts`: `cn` and `returnFocusOnClose` (focus restore for state-driven dialogs).
- `lib/activity-style.ts` (one icon per activity type; the colours are in `assets/main.css` under `data-activity`), `lib/motion.ts` (reads the timing tokens from `main.css`), `lib/spring.ts` (the spring for things you drag), `lib/chart.ts` (labels for the month bars).
- `components/`, the shared pieces (`app/DESIGN.md` says when to use which):
  - `kit.tsx` supplies page layout, rows, panels, calendars, filters and shift flyers. `FlyerPrint` draws the cropped activity picture and `useFlight` carries it with the flyer to the detail page.
  - `page`: `Loader`, empty and error states, `ShowMore`, and `ChartTable` for screen readers.
  - `app-shell`: the sidebar with counts and the next shifts, and the keyboard shortcuts.
  - `activity`: the sign-up and add-to-calendar buttons. `pull-tab`: the tab you pull off a flyer to sign up, sharing one request with that button.
  - `contact.tsx` is the "Running late?" line, empty until a coordinator fills in the contact. `restore-backup.tsx` is the pick, check and confirm steps, used by Settings and first-run setup.
  - `flyer-sheet.tsx` opens a shift over the volunteer home. The sheet and detail page use `who-is-going.tsx` for the confirmed count and the current volunteer's place.
  - `clipboard.tsx` shows the next shift on the green sign-in and setup wall. It uses public counts and a local list of fictional names matched to `db/seed.ts`. Other occupied lines read “Taken”.
  - `review-stack.tsx` checks hour logs one at a time on the coordinator home.
  - `journey.tsx` draws the countdown and tally strokes. `meter`, `month-bars` and `count-up` show hours and progress. `form` supplies `FormField` with labels and announced errors, and `brand-mark` draws the Turnout mark.
  - `certificate-view.tsx` draws the certificate, issued or as a preview marked not valid.
  - `ui/`: shadcn/ui, restyled.
- `pages/`: `login`, `signup`, `welcome` (first-run setup), `account`, `help`, `notifications`; `volunteer/` (dashboard, browse, activity-detail, shifts, hours, certificate, profile); `admin/` (home, activities = calendar and list, activity = one activity and the new-activity form, approvals, volunteers, reports, system = outbox/audit/settings).
- `dev/`: the worst-case data toggle, only in the stress build.

## A request end to end

Example: a volunteer clicks **Sign up**.

1. `SignupButton` (or letting go of a flyer's pulled tab) calls `join()` from `usePull`, which runs `useMutation('signups.join').run({ activityId })`.
2. `api()` calls `window.api.call('signups.join', input)`; preload forwards it with `ipcRenderer.invoke('api', …)`.
3. `ipc.ts` checks the sender URL, finds the handler, builds `Ctx { db, user: session, now }`.
4. `signups.signUp` runs `requireVolunteer`, `parse(idSchema)`, then one `tx`: re-reads the activity, checks it's open and not started, rejects duplicates and overlapping shifts, counts confirmed, inserts as `confirmed` or `waitlisted`, writes a notification.
5. The result travels back as `{ ok: true, data: { status, position } }`; `usePull` shows a toast and reloads the page's data.

Failures follow the same path back: `AppError` → `{ ok: false, error: { code, message, fields } }` → `ApiError` → field messages under inputs or a toast.

## Rules worth knowing

- Access control is enforced in the services, not in the router or the UI. The UI guards only decide what to show.
- Validation runs twice: zod in the service (trust boundary) and the same schema's messages in the UI. Meaning checks (full, ended, overlap) live only in services.
- Multi-row writes go through `tx`. IPC handlers are synchronous except the two save-dialog actions, so the single main process serialises all DB work.
- Only approved hours count toward totals, reports and certificates.
- Every admin change writes an `audit_log` row; every user-facing event writes a `notifications` row (the simulated email outbox).
- CSV export prefixes cells starting with `= + - @` with `'` so spreadsheet apps don't run them as formulas.

## Tests

- `npm test` (vitest): `tests/unit/*` exercise the services against an in-memory DB (`openDb(':memory:')`, fixed `now`): access control, activities, sign-ups/waitlist, hours, recommendations, reports and CSV.
- `npm run test:e2e` (Playwright + Electron): `tests/e2e/*` boot the built app with `SERVEHUB_DATA_DIR` pointed at a temp folder and walk the main flows, saving screenshots.
- `npm run test:qa` (Playwright + Electron, `playwright.qa.config.ts`): `tests/qa/*` run the app against a production-scale throwaway database. Covers every route and API within budget, workflows W1–W12, the sign-in and sign-up loop (axe, overlap and focus checks) and live window resizing. The criteria and bug log are in `docs/qa/inventory.md`.
- `npm run typecheck` checks the node (main/preload/shared) and web (renderer) projects separately.
