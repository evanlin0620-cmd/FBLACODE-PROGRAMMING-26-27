# Graph Report - fblacode26-27  (2026-12-16)

## Corpus Check
- 178 files · ~138,699 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 5, .woff2 4, .css 1)

## Summary
- 1404 nodes · 4266 edges · 83 communities (65 shown, 18 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 171 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f6625478`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- react-dom
- app/package.json
- r11.mjs
- types.ts
- auth.tsx
- Design System: ServeHub
- Installer Config
- seed-scale.mjs
- variant-b.tsx
- cn
- app-shell.tsx
- shadcn Config
- Matching and Fill-a-Shift
- Runtime Dependencies
- npm Scripts
- motion-timing.test.ts
- scale-app.ts
- Turnout mark: critique log
- README and FBLA Criteria
- chart.tsx
- Layered Request Architecture
- Brand and First-Run Story
- schemas.ts
- Claude Tooling and Handoff
- Node TS Config
- Web TS Config
- 21st Design Context
- Project Docs Index
- Figma Direction Contract
- r12.mjs
- page.tsx
- electron.vite.config.ts
- Product Brief
- worst-case.ts
- UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)
- ref_node_fs
- Layers
- Critique Snapshot
- design-notes.md
- Root TS Config
- session.tsx
- app/package.json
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
- Components
- Review stack (admin Impact)
- resize.spec.ts
- compare.mjs
- profiles.ts
- useWelcome
- recommendations.ts
- build-palettes.mjs
- Colors
- TypeMark tile
- radix-ui
- help.ts
- alert-dialog.tsx
- ref_node_fs
- app/ — the Turnout Electron app
- auth-loop.spec.ts
- War Loops: Turnout sign-in, mirrored
- Motion
- brand-mark.tsx
- eslint.config.mjs
- smoothPath
- activities.tsx
- What Duolingo has published about why its onboarding works

## God Nodes (most connected - your core abstractions)
1. `cn()` - 139 edges
2. `Button()` - 66 edges
3. `react` - 47 edges
4. `useQuery()` - 41 edges
5. `PageBody()` - 39 edges
6. `Loader()` - 39 edges
7. `useMutation()` - 39 edges
8. `run()` - 38 edges
9. `PageHeader()` - 38 edges
10. `Approvals()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Rules worth knowing` --references--> `tx()`  [INFERRED]
  docs/architecture.md → app/src/main/db/index.ts
- `Could be an automatic check` --references--> `fmtCount()`  [INFERRED]
  docs/design-taste.md → app/src/renderer/src/lib/format.ts
- `Where it lives` --references--> `useMutation()`  [INFERRED]
  prototypes/onboarding/BRIEF.md → app/src/renderer/src/lib/hooks.ts
- ``src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)` --references--> `activity()`  [INFERRED]
  docs/architecture.md → app/tests/unit/smart.test.ts
- ``src/shared`` --references--> `Handlers`  [INFERRED]
  docs/architecture.md → app/src/main/ipc.ts

## Import Cycles
- 2-file cycle: `app/src/main/services/activities.ts -> app/src/main/services/signups.ts -> app/src/main/services/activities.ts`

## Hyperedges (group relationships)
- **Renderer to DB layered request path** — docs_architecture_renderer_hooks, docs_architecture_preload_bridge, docs_architecture_ipc_single_channel, docs_architecture_ctx_rbac, docs_architecture_tx_helper, docs_architecture_db_schema [EXTRACTED 1.00]
- **shadcn blocks used by the Figma mockups** — docs_design_figma_servehub_figma_file, shadcn_registry_sidebar_07, shadcn_registry_login_03, shadcn_registry_dashboard_01, shadcn_registry_chart_bar_default [EXTRACTED 1.00]
- **Usefulness round features (calendar, reminders, fill-a-shift)** — handoff_ics_calendar_export, handoff_shift_reminders, handoff_fill_a_shift, app_design_calendar_button, app_design_suggested_volunteers [EXTRACTED 1.00]
- **The deck: shifts as handled card objects** — app_design_the_deck_direction, app_design_type_band, app_design_signup_deck, app_design_next_shift_ticket, app_design_review_stack, app_design_dealt_for_you [INFERRED 0.85]
- **ServeHub motion system and its rationale** — app_design_motion, app_design_sign_in_hero, docs_design_taste_emil_kowalski_motion_rules, docs_design_taste_calm_working_screens [INFERRED 0.85]

## Communities (83 total, 18 thin omitted)

### Community 0 - "react-dom"
Cohesion: 0.14
Nodes (10): @fontsource/allo@^5.2.2, react-dom@^19.3.0, App(), ErrorBoundary, FriendlyError(), RouteError(), ThemedToaster(), TooltipProvider() (+2 more)

### Community 1 - "app/package.json"
Cohesion: 0.11
Nodes (19): devDependencies, electron@^44.7.2, electron-builder@^26.15.3, @electron-toolkit/tsconfig@^2.0.0, @playwright/test@^1.65.0, react@^19.3.0, tailwindcss@^4.3.4, @types/react@^19.3.0 (+11 more)

### Community 2 - "r11.mjs"
Cohesion: 0.16
Nodes (13): card(), f(), HEAD, inl(), keys, marks, n, P() (+5 more)

### Community 3 - "types.ts"
Cohesion: 0.17
Nodes (25): ApiMap, ActivityInput, CreateAdminInput, LogHoursInput, LoginInput, ProfileInput, ReviewHoursInput, VolunteerSearch (+17 more)

### Community 4 - "auth.tsx"
Cohesion: 0.05
Nodes (62): home(), RequireRole(), SetupOnly(), TypeMark(), Countdown(), Mark, ShiftSheet(), TallyMarks() (+54 more)

### Community 5 - "Design System: ServeHub"
Cohesion: 0.13
Nodes (13): Design System: ServeHub, Do:, Do's and Don'ts, Don't:, Elevation & Depth, Hierarchy, Layout, Named Rules (+5 more)

### Community 6 - "Installer Config"
Cohesion: 0.06
Nodes (33): appId, appImage, artifactName, asarUnpack, directories, buildResources, dmg, artifactName (+25 more)

### Community 7 - "seed-scale.mjs"
Cohesion: 0.06
Nodes (31): addAct, addASkill, addAudit, addAvail, addLog, addNote, addProfile, addSignup (+23 more)

### Community 8 - "variant-b.tsx"
Cohesion: 0.07
Nodes (33): ProtoProps, VARIANTS, goals, motives, name, toggle(), VariantA(), choice() (+25 more)

### Community 9 - "cn"
Cohesion: 0.14
Nodes (21): AlertDialogMedia(), DropdownMenuCheckboxItem(), DropdownMenuShortcut(), Field(), FieldContent(), FieldDescription(), FieldError(), FieldLabel() (+13 more)

### Community 10 - "app-shell.tsx"
Cohesion: 0.16
Nodes (22): AppShell(), count(), MENU, NAV, NavItem, Section(), SidebarData, useSidebarData() (+14 more)

### Community 11 - "shadcn Config"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 12 - "Matching and Fill-a-Shift"
Cohesion: 0.27
Nodes (13): Dealt for you (recommendation cards), Suggested volunteers panel (admin activity page), Capabilities and Constraints, Positioning, Offline Help assistant (shared/help.ts), Recommended for you scoring (skills 50, availability 30, interests 20), SQLite schema tables (users, activities, signups, invites, hour_logs, ...), shared/recommendations.ts pure scoring (+5 more)

### Community 13 - "Runtime Dependencies"
Cohesion: 0.12
Nodes (16): dependencies, clsx@^2.1.1, @electron-toolkit/utils@^4.0.0, lucide-react@^1.69.0, react-router@^8.5.1, recharts@^3.8.0, sonner@^2.0.8, tailwind-merge@^3.7.0 (+8 more)

### Community 14 - "npm Scripts"
Cohesion: 0.12
Nodes (17): scripts, build, build:linux, build:mac, build:unpack, build:win, dev, format (+9 more)

### Community 15 - "motion-timing.test.ts"
Cohesion: 0.06
Nodes (38): APP_PAGE, createWindow(), isAppUrl(), norm(), fitToArea(), read(), rememberWindowState(), restoreWindowState() (+30 more)

### Community 16 - "scale-app.ts"
Cohesion: 0.14
Nodes (14): Api, call(), MAIN, seededDir(), Session, signIn(), signOut(), start() (+6 more)

### Community 17 - "Turnout mark: critique log"
Cohesion: 0.18
Nodes (9): Round 0 (a, b, c in the folder above), Round 1 (r1-*), Round 2 (r2-*), Round 3 (r3-*), Round 4 (r4-*): current lead, "Raise a hand", Round 5 (r5-*): the foot that read as a leg, Round 6 (r6-*): production-shaped, Round 7 (r7-here-cut): borrow the tally's cut for distinctiveness (+1 more)

### Community 18 - "README and FBLA Criteria"
Cohesion: 0.15
Nodes (8): FBLA rating sheet criteria, How it meets the prompt, How it's built, Libraries and licenses, Run it, ServeHub, Validation that checks meaning, not just format, tx helper (BEGIN IMMEDIATE, does not nest)

### Community 19 - "chart.tsx"
Cohesion: 0.22
Nodes (12): ChartConfig, ChartContainer(), ChartContext, ChartContextProps, ChartLegendContent(), ChartStyle(), ChartTooltipContent(), getPayloadConfigFromPayload() (+4 more)

### Community 20 - "Layered Request Architecture"
Cohesion: 0.17
Nodes (10): How it meets the prompt (requirements table), Automatic waitlist promotion, ApiMap API contract (shared/api.ts), AppError (only intentional service error), Ctx and RBAC guards (requireUser/requireAdmin/requireVolunteer), Single IPC channel 'api' returning Result, Preload bridge window.api.call, Renderer useQuery / useMutation hooks (+2 more)

### Community 21 - "Brand and First-Run Story"
Cohesion: 0.27
Nodes (8): Brand mark (BrandMark, tally bars with fifth stroke cut), Sign-up-sheet clipboard animation (animate-write, animate-tick, animate-strike), Slot marks (signature capacity display), Welcome (first-run setup) and sign-in, direction C, Riverside Community Partners (example organization), Demo accounts, seedDemo (demo nonprofit seed), First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)

### Community 22 - "schemas.ts"
Cohesion: 0.10
Nodes (19): ActivityFilter, activityFilterSchema, activitySchema, availabilitySchema, certificateCodeSchema, createAdminSchema, email, idsSchema (+11 more)

### Community 23 - "Claude Tooling and Handoff"
Cohesion: 0.15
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

### Community 30 - "page.tsx"
Cohesion: 0.22
Nodes (9): class-variance-authority@^0.7.1, Empty(), EmptyContent(), EmptyDescription(), EmptyHeader(), EmptyMedia(), emptyMediaVariants, EmptyTitle() (+1 more)

### Community 31 - "electron.vite.config.ts"
Cohesion: 0.29
Nodes (6): electron-vite@^6.0.0, @tailwindcss/vite@^4.3.4, @vitejs/plugin-react@^6.1.2, electron-vite, @tailwindcss/vite, @vitejs/plugin-react

### Community 32 - "Product Brief"
Cohesion: 0.22
Nodes (8): Accessibility & Inclusion, Evidence on Hand, Operating Context, Platform, Product, Product Principles, Product Purpose, Users

### Community 33 - "worst-case.ts"
Cohesion: 0.11
Nodes (20): DataToggle(), MODES, applyDataMode(), COUNTS, DataMode, dataMode(), empty(), Obj (+12 more)

### Community 34 - "UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)"
Cohesion: 0.20
Nodes (8): Redesign Prototype Critique (22/40), Design Health Score (Nielsen heuristics), Personas Alex, Sam, Jordan, UI conventions (useQuery/useMutation, FormField, PageHeader, tokens), Activity tints (TYPE_STYLE, typeGradient), Design do's and don'ts, Organization name setting (useSession().org), Shift card band (TypeBand)

### Community 35 - "ref_node_fs"
Cohesion: 0.26
Nodes (6): launch(), shot(), Bridge, logout(), menu(), @playwright/test

### Community 36 - "Layers"
Cohesion: 0.25
Nodes (6): App npm commands (dev, typecheck, test, test:e2e, lint), Layers, Rules worth knowing, ServeHub architecture, `src/preload`, Tests

### Community 37 - "Critique Snapshot"
Cohesion: 0.29
Nodes (6): Design Health Score (pre-fix, as assessed), Design Specificity, Minor, Persona red flags, Priority Issues, Questions

### Community 39 - "Root TS Config"
Cohesion: 0.33
Nodes (5): compilerOptions, baseUrl, paths, files, references

### Community 40 - "session.tsx"
Cohesion: 0.16
Nodes (14): api(), ApiError, Query, onWindowsTheme(), readTheme(), SessionContext, SessionProvider(), SessionValue (+6 more)

### Community 41 - "app/package.json"
Cohesion: 0.15
Nodes (12): author, description, axe-core@4.14.1, prettier@^3.9.10, @types/node@^24.19.2, main, name, productName (+4 more)

### Community 42 - "ServeHub design taste"
Cohesion: 0.20
Nodes (9): Could be an automatic check, Data and layout (from the worst-case test, `?data=worst`), Learned in testing, Needs your answer, Automatic check: no transition-all, ServeHub design taste, Tooling, Worst-case data lessons (?data=worst) (+1 more)

### Community 44 - "figma.md"
Cohesion: 0.50
Nodes (3): Accessibility notes shown in the mockups, Pages and frames, ServeHub — Figma design

### Community 46 - "package.json"
Cohesion: 0.38
Nodes (6): dependencies, allo-font@^1.2.4, devDependencies, shadcn@^4.23.0, allo-font, shadcn

### Community 60 - "Components"
Cohesion: 0.18
Nodes (9): Buttons, Capacity Bar (signature), Cards / Containers, Chips (Pills), Components, Date Tile, Empty and Error States, Inputs / Fields (+1 more)

### Community 61 - "Review stack (admin Impact)"
Cohesion: 0.25
Nodes (5): Add to calendar (CalendarButton), Month chart (smoothPath line), Next-shift ticket (volunteer home), Review stack (admin Impact), Sign-up page with fanned deck of shifts

### Community 62 - "resize.spec.ts"
Cohesion: 0.14
Nodes (12): MAIN, resize(), resizeAndSettle(), ROUTES, settle(), SIZES, Content, Layout (+4 more)

### Community 63 - "compare.mjs"
Cohesion: 0.11
Nodes (20): APP, { _electron: electron }, HERE, spec, { chromium }, GATES, HERE, key() (+12 more)

### Community 64 - "profiles.ts"
Cohesion: 0.06
Nodes (127): Shape of the code, addColumn(), all(), Db, one(), openDb(), run(), tx() (+119 more)

### Community 65 - "useWelcome"
Cohesion: 0.28
Nodes (9): PublicOnly(), useWelcome(), Motion, 1. Goal, 2. Current state, 4. Changes made, 5. Failed attempts, 6. Specific next steps (+1 more)

### Community 66 - "recommendations.ts"
Cohesion: 0.17
Nodes (15): Handlers, FREE_DAY, MIN_MATCH, minutes(), scoreActivity(), fieldErrors(), timeOf(), weekdayOf() (+7 more)

### Community 67 - "build-palettes.mjs"
Cohesion: 0.13
Nodes (21): alpha(), build(), css, defs, edge(), ensure(), fromHsl(), here (+13 more)

### Community 68 - "Colors"
Cohesion: 0.33
Nodes (6): Colors, Named Rules, Neutral, Primary, Secondary, Tertiary

### Community 69 - "TypeMark tile"
Cohesion: 0.33
Nodes (5): Entries ledger (EntryLedger, Reports All entries), My profile (volunteer) layout, Navigation, TypeMark tile, PDF dark-theme print fix (reports.savePdf)

### Community 70 - "radix-ui"
Cohesion: 0.29
Nodes (7): radix-ui@^1.8.1, Tabs(), TabsContent(), TabsList(), tabsListVariants, TabsTrigger(), radix-ui

### Community 71 - "help.ts"
Cohesion: 0.32
Nodes (7): answer(), Faq, FAQS, normalize(), STOP_WORDS, SYNONYMS, Role

### Community 72 - "alert-dialog.tsx"
Cohesion: 0.34
Nodes (13): AlertDialog(), AlertDialogAction(), AlertDialogCancel(), AlertDialogContent(), AlertDialogDescription(), AlertDialogFooter(), AlertDialogHeader(), AlertDialogOverlay() (+5 more)

### Community 73 - "ref_node_fs"
Cohesion: 0.10
Nodes (13): dir, app$, { _electron: electron }, here, list, OUT, { _electron: electron }, errs (+5 more)

### Community 75 - "auth-loop.spec.ts"
Cohesion: 0.29
Nodes (4): AXE, CONFIGS, OUT, Screen

### Community 76 - "War Loops: Turnout sign-in, mirrored"
Cohesion: 0.40
Nodes (4): Files, Gates and scores (final, scored by `compare.mjs` independently of the builders), Remaining gaps, War Loops: Turnout sign-in, mirrored

### Community 77 - "Motion"
Cohesion: 0.50
Nodes (3): Figures tween, never jump (count-up.tsx), Hours ring, Motion

### Community 78 - "brand-mark.tsx"
Cohesion: 0.50
Nodes (4): BARS, Bars(), BrandMark(), LINE

### Community 81 - "eslint.config.mjs"
Cohesion: 0.15
Nodes (12): @electron-toolkit/eslint-config-prettier@^3.0.1, @electron-toolkit/eslint-config-ts@^4.0.0, eslint@^9.39.5, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.7, @electron-toolkit/eslint-config-prettier, @electron-toolkit/eslint-config-ts (+4 more)

### Community 85 - "activities.tsx"
Cohesion: 0.06
Nodes (169): UI, router, ActivityCard(), CalendarButton(), DateTile(), sharedBand(), SignupButton(), TypeBand() (+161 more)

### Community 184 - "What Duolingo has published about why its onboarding works"
Cohesion: 0.33
Nodes (5): 1. Duolingo's own evidence, 2. Implementation intentions and commitment devices, 3. Scoring rubric for the three volunteer-shift onboarding prototypes, Sources, What Duolingo has published about why its onboarding works

## Ambiguous Edges - Review These
- `Demo accounts` → `First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)`  [AMBIGUOUS]
  app/README.md · relation: conceptually_related_to

## Knowledge Gaps
- **21 isolated node(s):** `@electron-toolkit/tsconfig/tsconfig.node.json`, `@electron-toolkit/tsconfig/tsconfig.web.json`, `codebase-memory symbol and call graph`, `prototype skill (side-by-side variants)`, `Turnout README` (+16 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 462 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Motion` connect `Motion` to `useWelcome`, `UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)`, `activities.tsx`, `Design System: ServeHub`?**
  _High betweenness centrality (0.153) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `cn()` (e.g. with ``src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)` and `Rules`) actually correct?**
  _`cn()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@electron-toolkit/tsconfig/tsconfig.node.json`, `@electron-toolkit/tsconfig/tsconfig.web.json`, `codebase-memory symbol and call graph` to the rest of the system?**
  _21 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `react-dom` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `Accessibility: WCAG 2.2 AA, reduced motion` connect `UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)` to `Matching and Fill-a-Shift`, `Motion`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `useQuery()` (e.g. with `UI` and ``src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)`) actually correct?**
  _`useQuery()` has 2 INFERRED edges - model-reasoned connections that need verification._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Demo accounts` and `First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._