# Graph Report - fblacode26-27  (2026-12-13)

## Corpus Check
- 157 files · ~112,377 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 5, .css 1)

## Summary
- 1267 nodes · 4000 edges · 76 communities (57 shown, 19 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 147 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8700d696`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- profiles.ts
- app/package.json
- r11.mjs
- types.ts
- journey.tsx
- Design System Components
- Installer Config
- seed-scale.mjs
- App.tsx
- schemas.ts
- app-shell.tsx
- shadcn Config
- Matching and Fill-a-Shift
- Runtime Dependencies
- npm Scripts
- main/index.ts
- scale-app.ts
- Turnout mark: critique log
- README and FBLA Criteria
- shadcn Chart
- Layered Request Architecture
- Brand and First-Run Story
- impact.tsx
- Claude Tooling and Handoff
- Node TS Config
- Web TS Config
- 21st Design Context
- Project Docs Index
- Figma Direction Contract
- r12.mjs
- QA inventory at production scale
- Build Tooling Config
- Product Brief
- Architecture Doc
- Deck and Handled Objects
- flows.spec.ts
- UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)
- Critique Snapshot
- design-notes.md
- Root TS Config
- activity.tsx
- session.tsx
- ServeHub design taste
- .mcp.json
- figma.md
- package.json
- src-renderer-src.md
- Layout: 240px sidebar and 64px page head
- index.d.ts
- demo-script.md
- [env-smoke-test] page loaded console log
- audit_log rows for every admin change
- Local-time stamps YYYY-MM-DDTHH:mm
- AI-sounding text fixture
- format.ts
- auth-loop.spec.ts
- resize.spec.ts
- activities.tsx
- hooks.ts
- app/ — the Turnout Electron app
- worst-case.ts
- build-palettes.mjs
- @playwright/test
- help.ts
- Button
- recommendations.ts
- page.tsx
- shoot.mjs
- shadcn-registry.md
- smoothPath

## God Nodes (most connected - your core abstractions)
1. `cn()` - 138 edges
2. `Button()` - 66 edges
3. `react` - 44 edges
4. `useQuery()` - 41 edges
5. `PageBody()` - 39 edges
6. `run()` - 38 edges
7. `PageHeader()` - 38 edges
8. `useMutation()` - 38 edges
9. `Approvals()` - 38 edges
10. `Loader()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `Rules worth knowing` --references--> `tx()`  [INFERRED]
  docs/architecture.md → app/src/main/db/index.ts
- `Could be an automatic check` --references--> `fmtCount()`  [INFERRED]
  docs/design-taste.md → app/src/renderer/src/lib/format.ts
- ``src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)` --references--> `activity()`  [INFERRED]
  docs/architecture.md → app/tests/unit/smart.test.ts
- ``src/shared`` --references--> `Handlers`  [INFERRED]
  docs/architecture.md → app/src/main/ipc.ts
- `4. Changes made` --references--> `checkSkillsExist()`  [INFERRED]
  handoff.md → app/src/main/services/activities.ts

## Import Cycles
- 2-file cycle: `app/src/main/services/activities.ts -> app/src/main/services/signups.ts -> app/src/main/services/activities.ts`

## Hyperedges (group relationships)
- **Renderer to DB layered request path** — docs_architecture_renderer_hooks, docs_architecture_preload_bridge, docs_architecture_ipc_single_channel, docs_architecture_ctx_rbac, docs_architecture_tx_helper, docs_architecture_db_schema [EXTRACTED 1.00]
- **shadcn blocks used by the Figma mockups** — docs_design_figma_servehub_figma_file, shadcn_registry_sidebar_07, shadcn_registry_login_03, shadcn_registry_dashboard_01, shadcn_registry_chart_bar_default [EXTRACTED 1.00]
- **Usefulness round features (calendar, reminders, fill-a-shift)** — handoff_ics_calendar_export, handoff_shift_reminders, handoff_fill_a_shift, app_design_calendar_button, app_design_suggested_volunteers [EXTRACTED 1.00]
- **The deck: shifts as handled card objects** — app_design_the_deck_direction, app_design_type_band, app_design_signup_deck, app_design_next_shift_ticket, app_design_review_stack, app_design_dealt_for_you [INFERRED 0.85]
- **ServeHub motion system and its rationale** — app_design_motion, app_design_sign_in_hero, docs_design_taste_emil_kowalski_motion_rules, docs_design_taste_calm_working_screens [INFERRED 0.85]

## Communities (76 total, 19 thin omitted)

### Community 0 - "profiles.ts"
Cohesion: 0.06
Nodes (124): Shape of the code, addColumn(), all(), Db, one(), openDb(), run(), tx() (+116 more)

### Community 1 - "app/package.json"
Cohesion: 0.07
Nodes (43): author, description, devDependencies, axe-core@4.14.1, electron-builder@^26.15.3, @electron-toolkit/eslint-config-prettier@^3.0.1, @electron-toolkit/eslint-config-ts@^4.0.0, @electron-toolkit/tsconfig@^2.0.0 (+35 more)

### Community 2 - "r11.mjs"
Cohesion: 0.16
Nodes (13): card(), f(), HEAD, inl(), keys, marks, n, P() (+5 more)

### Community 3 - "types.ts"
Cohesion: 0.17
Nodes (26): ApiMap, ActivityFilter, ActivityInput, CreateAdminInput, LogHoursInput, LoginInput, ReviewHoursInput, SetupInput (+18 more)

### Community 4 - "journey.tsx"
Cohesion: 0.12
Nodes (25): TypeMark(), Badge(), Countdown(), DeckCard(), JourneyRail(), lastRects, Mark, RailChip() (+17 more)

### Community 5 - "Design System Components"
Cohesion: 0.06
Nodes (31): Buttons, Capacity Bar (signature), Cards / Containers, Chips (Pills), Colors, Components, Figures tween, never jump (count-up.tsx), Date Tile (+23 more)

### Community 6 - "Installer Config"
Cohesion: 0.06
Nodes (33): appId, appImage, artifactName, asarUnpack, directories, buildResources, dmg, artifactName (+25 more)

### Community 7 - "seed-scale.mjs"
Cohesion: 0.06
Nodes (31): addAct, addASkill, addAudit, addAvail, addLog, addNote, addProfile, addSignup (+23 more)

### Community 8 - "App.tsx"
Cohesion: 0.16
Nodes (17): App(), ErrorBoundary, FriendlyError(), home(), PublicOnly(), RequireRole(), RouteError(), router (+9 more)

### Community 9 - "schemas.ts"
Cohesion: 0.10
Nodes (20): activityFilterSchema, activitySchema, availabilitySchema, certificateCodeSchema, createAdminSchema, email, idsSchema, inviteSchema (+12 more)

### Community 10 - "app-shell.tsx"
Cohesion: 0.13
Nodes (25): AppShell(), count(), MENU, NAV, NavItem, Section(), SidebarData, useSidebarData() (+17 more)

### Community 11 - "shadcn Config"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 12 - "Matching and Fill-a-Shift"
Cohesion: 0.22
Nodes (16): Dealt for you (recommendation cards), Suggested volunteers panel (admin activity page), Capabilities and Constraints, Positioning, Offline Help assistant (shared/help.ts), How it meets the prompt (requirements table), Recommended for you scoring (skills 50, availability 30, interests 20), Automatic waitlist promotion (+8 more)

### Community 13 - "Runtime Dependencies"
Cohesion: 0.11
Nodes (18): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @electron-toolkit/utils@^4.0.0, @fontsource/allo@^5.2.2, lucide-react@^1.69.0, radix-ui@^1.8.1, react-router@^8.5.1 (+10 more)

### Community 14 - "npm Scripts"
Cohesion: 0.12
Nodes (17): scripts, build, build:linux, build:mac, build:unpack, build:win, dev, format (+9 more)

### Community 15 - "main/index.ts"
Cohesion: 0.12
Nodes (16): electron@^44.7.2, APP_PAGE, createWindow(), isAppUrl(), norm(), registerIpc(), fitToArea(), read() (+8 more)

### Community 16 - "scale-app.ts"
Cohesion: 0.14
Nodes (14): Api, call(), MAIN, seededDir(), Session, signIn(), signOut(), start() (+6 more)

### Community 17 - "Turnout mark: critique log"
Cohesion: 0.12
Nodes (14): 1. Goal, 2. Current state, 4. Changes made, 6. Specific next steps, ServeHub handoff (2026-11-15), Round 0 (a, b, c in the folder above), Round 1 (r1-*), Round 2 (r2-*) (+6 more)

### Community 18 - "README and FBLA Criteria"
Cohesion: 0.18
Nodes (7): FBLA rating sheet criteria, How it meets the prompt, How it's built, Libraries and licenses, Run it, ServeHub, Validation that checks meaning, not just format

### Community 19 - "shadcn Chart"
Cohesion: 0.18
Nodes (14): recharts@^3.8.0, ChartConfig, ChartContainer(), ChartContext, ChartContextProps, ChartLegendContent(), ChartStyle(), ChartTooltipContent() (+6 more)

### Community 20 - "Layered Request Architecture"
Cohesion: 0.19
Nodes (8): ApiMap API contract (shared/api.ts), AppError (only intentional service error), Ctx and RBAC guards (requireUser/requireAdmin/requireVolunteer), Single IPC channel 'api' returning Result, Preload bridge window.api.call, Renderer useQuery / useMutation hooks, Sign up request end to end, tx helper (BEGIN IMMEDIATE, does not nest)

### Community 21 - "Brand and First-Run Story"
Cohesion: 0.27
Nodes (8): Brand mark (BrandMark, tally bars with fifth stroke cut), Sign-up-sheet clipboard animation (animate-write, animate-tick, animate-strike), Slot marks (signature capacity display), Welcome (first-run setup) and sign-in, direction C, Riverside Community Partners (example organization), Demo accounts, seedDemo (demo nonprofit seed), First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)

### Community 22 - "impact.tsx"
Cohesion: 0.17
Nodes (27): CountUp(), StateLine(), TallyMarks(), When(), Panel(), Tooltip(), TooltipContent(), TooltipTrigger() (+19 more)

### Community 23 - "Claude Tooling and Handoff"
Cohesion: 0.14
Nodes (14): Graphite dark default theme, Brand Commitments, Content-Security-Policy (self only), Renderer index.html (CSP, root, main.tsx), graphify update after code edits, Turnout architecture, codebase-memory symbol and call graph, graphify knowledge graph (graphify-out/) (+6 more)

### Community 24 - "Node TS Config"
Cohesion: 0.20
Nodes (9): compilerOptions, baseUrl, composite, paths, types, extends, include, @shared/* (+1 more)

### Community 25 - "Web TS Config"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, composite, jsx, paths, extends, include, @renderer/* (+2 more)

### Community 26 - "21st Design Context"
Cohesion: 0.20
Nodes (9): Avoid, Components, Constraints, Decisions, Must, Project, Project Design Context, Sources (+1 more)

### Community 27 - "Project Docs Index"
Cohesion: 0.18
Nodes (11): 21st generated design context (servehub), Design System: Turnout, Product purpose: recruit, schedule, track volunteers, Turnout README, Root CLAUDE.md doc index, Turnout (FBLA Coding & Programming 2026-27), Claude setup for this repo, Keeping context light (+3 more)

### Community 28 - "Figma Direction Contract"
Cohesion: 0.29
Nodes (9): ServeHub renderer surface (all screens), Figma screens (Login, Volunteer Dashboard, Browse, Help, Admin Impact, Hour Approvals), ServeHub Figma file tJfyvE4fPnORzU8PZv0IHr, Figma Tokens page (Color Light/Dark, Scale), chart-bar-default block, dashboard-01 block, login-03 block, shadcn registry (471 items) (+1 more)

### Community 29 - "r12.mjs"
Cohesion: 0.25
Nodes (13): big, brandRow(), column(), f(), file(), mark(), P, shape() (+5 more)

### Community 30 - "QA inventory at production scale"
Cohesion: 0.22
Nodes (8): Budgets: the pass/fail judge, Every route must, Features, acceptance criteria and edge cases, How to run, Open item (handoff), QA inventory at production scale, Roles and routes, Sign-in and sign-up loop (`tests/qa/auth-loop.spec.ts`)

### Community 31 - "Build Tooling Config"
Cohesion: 0.29
Nodes (6): electron-vite@^6.0.0, @tailwindcss/vite@^4.3.4, @vitejs/plugin-react@^6.1.2, electron-vite, @tailwindcss/vite, @vitejs/plugin-react

### Community 32 - "Product Brief"
Cohesion: 0.22
Nodes (8): Accessibility & Inclusion, Evidence on Hand, Operating Context, Platform, Product, Product Principles, Product Purpose, Users

### Community 33 - "Architecture Doc"
Cohesion: 0.25
Nodes (6): App npm commands (dev, typecheck, test, test:e2e, lint), Layers, Rules worth knowing, ServeHub architecture, `src/preload`, Tests

### Community 34 - "Deck and Handled Objects"
Cohesion: 0.25
Nodes (5): Add to calendar (CalendarButton), Month chart (smoothPath line), Next-shift ticket (volunteer home), Review stack (admin Impact), Sign-up page with fanned deck of shifts

### Community 35 - "flows.spec.ts"
Cohesion: 0.29
Nodes (5): launch(), shot(), Bridge, logout(), menu()

### Community 36 - "UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)"
Cohesion: 0.12
Nodes (13): Redesign Prototype Critique (22/40), Design Health Score (Nielsen heuristics), Personas Alex, Sam, Jordan, UI conventions (useQuery/useMutation, FormField, PageHeader, tokens), Activity tints (TYPE_STYLE, typeGradient), Design do's and don'ts, Entries ledger (EntryLedger, Reports All entries), My profile (volunteer) layout (+5 more)

### Community 37 - "Critique Snapshot"
Cohesion: 0.29
Nodes (6): Design Health Score (pre-fix, as assessed), Design Specificity, Minor, Persona red flags, Priority Issues, Questions

### Community 39 - "Root TS Config"
Cohesion: 0.33
Nodes (5): compilerOptions, baseUrl, paths, files, references

### Community 40 - "activity.tsx"
Cohesion: 0.22
Nodes (30): UI, ActivityCard(), CalendarButton(), DateTile(), sharedBand(), SignupButton(), TypeBand(), unsent (+22 more)

### Community 41 - "session.tsx"
Cohesion: 0.25
Nodes (10): api(), onWindowsTheme(), readTheme(), SessionContext, SessionProvider(), SessionValue, ThemePref, windowsDark() (+2 more)

### Community 42 - "ServeHub design taste"
Cohesion: 0.20
Nodes (9): Could be an automatic check, Data and layout (from the worst-case test, `?data=worst`), Learned in testing, Needs your answer, Automatic check: no transition-all, ServeHub design taste, Tooling, Worst-case data lessons (?data=worst) (+1 more)

### Community 44 - "figma.md"
Cohesion: 0.50
Nodes (3): Accessibility notes shown in the mockups, Pages and frames, ServeHub — Figma design

### Community 46 - "package.json"
Cohesion: 0.38
Nodes (6): dependencies, allo-font@^1.2.4, devDependencies, shadcn@^4.23.0, allo-font, shadcn

### Community 60 - "format.ts"
Cohesion: 0.15
Nodes (20): ChartTable(), chunkCode(), COUNT, DATE, DAY, fmtCount(), fmtMonthYear(), HOURS (+12 more)

### Community 61 - "auth-loop.spec.ts"
Cohesion: 0.29
Nodes (4): AXE, CONFIGS, OUT, Screen

### Community 62 - "resize.spec.ts"
Cohesion: 0.28
Nodes (6): MAIN, resize(), resizeAndSettle(), ROUTES, settle(), SIZES

### Community 63 - "activities.tsx"
Cohesion: 0.06
Nodes (122): BARS, Bars(), BrandMark(), LINE, CertificateView(), DeckItem, FanDeck(), FieldProps (+114 more)

### Community 64 - "hooks.ts"
Cohesion: 0.18
Nodes (11): ApiError, ACTION_ERROR, Args, filled(), LiveCheck, Mutation, Paged, Query (+3 more)

### Community 66 - "worst-case.ts"
Cohesion: 0.22
Nodes (12): DataToggle(), MODES, applyDataMode(), COUNTS, DataMode, dataMode(), empty(), Obj (+4 more)

### Community 67 - "build-palettes.mjs"
Cohesion: 0.13
Nodes (21): alpha(), build(), css, defs, edge(), ensure(), fromHsl(), here (+13 more)

### Community 69 - "help.ts"
Cohesion: 0.32
Nodes (7): answer(), Faq, FAQS, normalize(), STOP_WORDS, SYNONYMS, Role

### Community 70 - "Button"
Cohesion: 0.21
Nodes (16): ShowMore(), Button(), buttonVariants, spinnerTone, fmtWhen(), useShowMore(), AnswerCard(), HelpPage() (+8 more)

### Community 71 - "recommendations.ts"
Cohesion: 0.19
Nodes (14): Handlers, FREE_DAY, MIN_MATCH, minutes(), scoreActivity(), fieldErrors(), timeOf(), weekdayOf() (+6 more)

### Community 72 - "page.tsx"
Cohesion: 0.28
Nodes (12): EmptyState(), ErrorPanel(), LoadingSkeleton(), Shape, Empty(), EmptyContent(), EmptyDescription(), EmptyHeader() (+4 more)

### Community 73 - "shoot.mjs"
Cohesion: 0.14
Nodes (7): app$, { _electron: electron }, here, list, OUT, { _electron: electron }, errs

### Community 74 - "shadcn-registry.md"
Cohesion: 0.22
Nodes (8): block (97), example (239), font (52), hook (1), internal (13), lib (1), style (2), theme (5)

## Ambiguous Edges - Review These
- `Demo accounts` → `First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)`  [AMBIGUOUS]
  app/README.md · relation: conceptually_related_to

## Knowledge Gaps
- **21 isolated node(s):** `@electron-toolkit/tsconfig/tsconfig.node.json`, `@electron-toolkit/tsconfig/tsconfig.web.json`, `codebase-memory symbol and call graph`, `prototype skill (side-by-side variants)`, `Turnout README` (+16 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 395 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Motion` connect `Design System Components` to `activity.tsx`, `UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)`, `impact.tsx`?**
  _High betweenness centrality (0.141) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `useQuery()` (e.g. with `UI` and ``src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)`) actually correct?**
  _`useQuery()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@electron-toolkit/tsconfig/tsconfig.node.json`, `@electron-toolkit/tsconfig/tsconfig.web.json`, `codebase-memory symbol and call graph` to the rest of the system?**
  _21 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `profiles.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06325932132383745 - nodes in this community are weakly interconnected._
- **Why does `Accessibility: WCAG 2.2 AA, reduced motion` connect `UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)` to `Matching and Fill-a-Shift`, `Design System Components`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `app/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Demo accounts` and `First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._