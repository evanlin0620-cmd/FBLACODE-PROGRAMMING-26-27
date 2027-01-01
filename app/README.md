# Turnout

Turnout is a volunteer management app for nonprofits, built for the FBLA Coding & Programming event (2026-27 topic: *Serving the Community: Nonprofit Volunteer Management*).

Volunteers find shifts, sign up (or join a waitlist), log their hours, and download a service certificate. Coordinators create shifts, approve hours, find volunteers by skill, and report on community impact. It's a desktop app for Windows and Apple Silicon Macs (M1 or newer) that runs fully offline and keeps its data in a local SQLite database.

## Run it

You need Node.js 22.13 or newer (22, 24 or 26).

```bash
npm install
npm run dev          # start the app with live reload
npm test             # unit tests for the business rules
npm run test:e2e     # builds the app and clicks through both roles with Playwright
npm run build:win    # makes a Windows installer in dist/
npm run build:mac    # makes a Mac disk image in dist/ (only works on a Mac)
```

### On a Mac

Without a Mac to build on, GitHub makes the disk image: open the repository's **Actions** tab, choose **mac**, then **Run workflow**. When it finishes, download **Turnout-mac** from the bottom of that run's page and unzip it.

1. Open the `.dmg` and drag Turnout into Applications.
2. Open Turnout. macOS blocks it, because the app isn't registered with Apple (that needs a paid developer account). Choose **Done**.
3. Go to **System Settings → Privacy & Security**, scroll down, and choose **Open Anyway** next to Turnout. Confirm, with your Mac password if it asks. This is needed once.

A fresh install starts empty and opens on **Welcome**. From there you can either set up your own organization (its name and the first coordinator account) or try the example organization, Riverside Community Partners, as a volunteer or a coordinator in one click. Setup runs once for a real organization. While only the example is loaded, its sign-in screen has **Set up your own organization**, which deletes the example and starts fresh after a confirmation. While the example is loaded, a coordinator can restore it at any time in **Settings → Example data → Reset demo data**.

### Demo accounts

These test accounts exist only in the example organization's data, which is always labelled "Example data" in the app.

| Role | Email | Password |
|---|---|---|
| Admin | admin@servehub.test | ServeHub2026 |
| Volunteer | maria@servehub.test | Volunteer2026 |

The other demo volunteers (jordan@, aisha@, ethan@, sofia@, liam@, grace@, noah@servehub.test) use the same volunteer password. While the example is loaded, the sign-in screen also has one-click **A volunteer** and **A coordinator** buttons.

## How it meets the prompt

| Requirement | Where it is |
|---|---|
| Volunteer profiles: contact info, skills, availability, interests | My profile (`pages/volunteer/profile.tsx`, `services/profiles.ts`) |
| Track completed hours | My hours, plus the dashboard's hour tally toward a personal goal and a reminder of finished shifts still owed hours |
| Admin can create, update, and delete activities | Shifts (`pages/admin/activities.tsx`, `services/activities.ts`). Delete is refused once hours are logged; cancel instead. |
| Volunteers browse and sign up for shifts | Find a shift, then Sign up |
| Log hours; admin approves or rejects | My hours and Hours to check (bulk approve; rejecting, or reopening an approval, requires a reason) |
| Community Service certificate | My hours → Get my certificate (saved as a PDF, with a verification code) |
| Search activities by date, skill, or type | Find a shift filters |
| Search volunteers by name or skill | Volunteers ("Spanish" finds translators) |
| Data saved when the app closes | SQLite file in the user's app-data folder (`src/main/db`) |
| Secure login and role-based access | Salted scrypt password hashes. Every backend call checks the role (`services/context.ts`). People change their own password in My account; a coordinator can reset a volunteer's. |
| Validation and no crashes | zod rules check format; services check meaning (see below). Errors show under the field or as a message, never a crash. |
| Bonus: email simulator | Every confirmation, waitlist move, and approval goes to Notifications. Admins see all of them in Sent messages. |
| Bonus: data visualization | Charts on the coordinator home and in Reports |
| Bonus: waitlist | A full shift puts new sign-ups on a waitlist. When someone cancels, the first person moves up automatically and is notified. |

Extras for the rating sheet:
- **Intelligent features:** "Suggested for you" scores each shift out of 100 (skills 50, availability 30, interests 20) and shows the strongest reason. When coordinators look for volunteers, they see who is free then, their skills and interest. The Help assistant answers typed questions offline (`src/shared/help.ts`).
- **Customizable reports:** filter by date range, type, and volunteer, then export to CSV or PDF.
- **Audit log:** records who approved, edited, or cancelled what.
- **Accessibility:** every input has a label, errors are announced to screen readers, focus rings are visible, it works by keyboard (`/` jumps to search, `?` opens Help), dark mode is available, and nothing relies on color alone.

### Validation that checks meaning, not just format

- You can't sign up twice, and you can't hold two shifts that overlap in time.
- Hours must be more than 0, in quarter hours, no more than the shift's length, and logged only after a shift you were confirmed for has ended. You can't log the same shift twice.
- A shift must end after it starts, on the same day, and in the future. Its capacity can't drop below the number of people already confirmed.
- Two availability blocks on the same day can't overlap.

## How it's built

```
Renderer (React UI)  --window.api.call(name, input)-->  Main process
  no Node or database access                             ipc.ts: one router, catches every error
                                                         services/: business rules + role checks
                                                         db/: SQLite schema, transactions, demo data
```

- **TypeScript** everywhere, so the UI and backend share one set of types (`src/shared/api.ts` lists every call).
- **Electron** with `contextIsolation`, `sandbox`, and no `nodeIntegration`. The UI can only call the approved API.
- **SQLite** through Node's built-in `node:sqlite`, so there is no native package to compile. Sign-ups run in a transaction (`BEGIN IMMEDIATE`), so two people can't take the last spot at once.
- **React + Tailwind + shadcn/ui** for the interface. The design is documented in `DESIGN.md`. It started from the team's Figma mockups (see `../docs/design/figma.md`) and has changed since.

```
src/
  main/       index.ts (window + startup), ipc.ts (API router)
              db/ (schema, helpers, seed)  services/ (auth, activities, signups, hours, profiles, reports, settings, log)
  preload/    the one bridge function exposed to the UI
  shared/     types, zod rules, API contract, help FAQ, date helpers (used by both sides)
  renderer/   React app: pages/, components/, lib/
tests/
  unit/       Vitest tests on an in-memory database
  e2e/        Playwright tests on the real app; screenshots saved to tests/e2e/screenshots/
```

## Libraries and licenses

All of these are open source. None are copied into our code; they're installed with npm.

| Library | Version | License | Used for |
|---|---|---|---|
| Electron | 44 | MIT | Desktop app shell |
| electron-vite, Vite | 6, 8 | MIT | Build and dev server |
| @electron-toolkit/utils | 4 | MIT | Window helpers |
| electron-builder | 26 | MIT | Windows installer and Mac disk image |
| React, React DOM | 19 | MIT | User interface |
| React Router | 8 | MIT | Page navigation |
| Tailwind CSS, tailwind-merge, tw-animate-css | 4, 3, 1 | MIT | Styling |
| shadcn/ui components (copied into `components/ui` by the shadcn CLI) | n/a | MIT | Buttons, tables, dialogs, sidebar, and other components |
| Radix UI | 1.8 | MIT | Accessible building blocks under shadcn/ui |
| class-variance-authority | 0.7 | Apache-2.0 | Component variants |
| clsx | 2 | MIT | Class names |
| lucide-react | 1 | ISC | Icons |
| Sonner | 2 | MIT | Toast messages |
| zod | 4 | MIT | Input validation |
| Allo (via @fontsource/allo) | 5 | SIL OFL 1.1 | Font, bundled so it works offline |
| TypeScript | 5.9 | Apache-2.0 | Language |
| Vitest | 5 | MIT | Unit tests |
| Playwright | 1.65 | Apache-2.0 | End-to-end tests and screenshots |

All demo names, organizations, and data are made up.
