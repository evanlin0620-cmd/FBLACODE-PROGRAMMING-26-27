# Graph Report - fblacode26-27  (2026-12-10)

## Corpus Check
- 142 files · ~95,563 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 5, .css 1)

## Summary
- 1114 nodes · 3739 edges · 71 communities (54 shown, 17 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 144 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `45a76449`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- profiles.ts
- app/package.json
- FormField
- types.ts
- journey.tsx
- Design System Components
- Installer Config
- ServeHub design taste
- App
- auth.tsx
- app-shell.tsx
- shadcn Config
- Matching and Fill-a-Shift
- Runtime Dependencies
- npm Scripts
- main/index.ts
- harness.mjs
- cn
- README and FBLA Criteria
- shadcn Chart
- Layered Request Architecture
- Brand and First-Run Story
- schemas.ts
- Claude Tooling and Handoff
- Node TS Config
- Web TS Config
- 21st Design Context
- Project Docs Index
- Figma Direction Contract
- Turnout mark: critique log
- recommendations.ts
- Build Tooling Config
- Product Brief
- Architecture Doc
- Deck and Handled Objects
- format.ts
- UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)
- Critique Snapshot
- design-notes.md
- Root TS Config
- eslint.config.mjs
- dialog.tsx
- useWelcome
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
- impact.tsx
- worst-case.ts
- react
- activities.tsx
- hooks.ts
- app/ — the Turnout Electron app
- shadcn-registry.md
- session.tsx
- `src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)
- help.ts
- brand-mark.tsx

## God Nodes (most connected - your core abstractions)
1. `cn()` - 139 edges
2. `Button()` - 66 edges
3. `react` - 44 edges
4. `useQuery()` - 41 edges
5. `PageBody()` - 39 edges
6. `run()` - 38 edges
7. `PageHeader()` - 38 edges
8. `useMutation()` - 38 edges
9. `Loader()` - 37 edges
10. `parse()` - 35 edges

## Surprising Connections (you probably didn't know these)
- `Rules worth knowing` --references--> `tx()`  [INFERRED]
  docs/architecture.md → app/src/main/db/index.ts
- `Could be an automatic check` --references--> `fmtCount()`  [INFERRED]
  docs/design-taste.md → app/src/renderer/src/lib/format.ts
- ``src/shared`` --references--> `Handlers`  [INFERRED]
  docs/architecture.md → app/src/main/ipc.ts
- `4. Changes made` --references--> `checkSkillsExist()`  [INFERRED]
  handoff.md → app/src/main/services/activities.ts
- ``src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)` --references--> `PublicOnly()`  [INFERRED]
  docs/architecture.md → app/src/renderer/src/App.tsx

## Import Cycles
- 2-file cycle: `app/src/main/services/activities.ts -> app/src/main/services/signups.ts -> app/src/main/services/activities.ts`

## Hyperedges (group relationships)
- **Renderer to DB layered request path** — docs_architecture_renderer_hooks, docs_architecture_preload_bridge, docs_architecture_ipc_single_channel, docs_architecture_ctx_rbac, docs_architecture_tx_helper, docs_architecture_db_schema [EXTRACTED 1.00]
- **shadcn blocks used by the Figma mockups** — docs_design_figma_servehub_figma_file, shadcn_registry_sidebar_07, shadcn_registry_login_03, shadcn_registry_dashboard_01, shadcn_registry_chart_bar_default [EXTRACTED 1.00]
- **Usefulness round features (calendar, reminders, fill-a-shift)** — handoff_ics_calendar_export, handoff_shift_reminders, handoff_fill_a_shift, app_design_calendar_button, app_design_suggested_volunteers [EXTRACTED 1.00]
- **The deck: shifts as handled card objects** — app_design_the_deck_direction, app_design_type_band, app_design_signup_deck, app_design_next_shift_ticket, app_design_review_stack, app_design_dealt_for_you [INFERRED 0.85]
- **ServeHub motion system and its rationale** — app_design_motion, app_design_sign_in_hero, docs_design_taste_emil_kowalski_motion_rules, docs_design_taste_calm_working_screens [INFERRED 0.85]

## Communities (71 total, 17 thin omitted)

### Community 0 - "profiles.ts"
Cohesion: 0.06
Nodes (122): Shape of the code, addColumn(), all(), Db, one(), openDb(), run(), tx() (+114 more)

### Community 1 - "app/package.json"
Cohesion: 0.09
Nodes (28): author, description, devDependencies, electron-builder@^26.15.3, @electron-toolkit/tsconfig@^2.0.0, @playwright/test@^1.65.0, prettier@^3.9.10, react@^19.3.0 (+20 more)

### Community 2 - "FormField"
Cohesion: 0.22
Nodes (14): FieldProps, FormField(), Field(), FieldContent(), FieldDescription(), FieldError(), FieldLabel(), FieldLegend() (+6 more)

### Community 3 - "types.ts"
Cohesion: 0.18
Nodes (25): ApiMap, ActivityFilter, ActivityInput, CreateAdminInput, LogHoursInput, ProfileInput, ReviewHoursInput, SetupInput (+17 more)

### Community 4 - "journey.tsx"
Cohesion: 0.14
Nodes (20): Badge(), Countdown(), JourneyRail(), lastRects, Mark, RailChip(), ShiftDeck(), ShiftSheet() (+12 more)

### Community 5 - "Design System Components"
Cohesion: 0.05
Nodes (36): Buttons, Capacity Bar (signature), Cards / Containers, Chips (Pills), Colors, Components, Figures tween, never jump (count-up.tsx), Date Tile (+28 more)

### Community 6 - "Installer Config"
Cohesion: 0.06
Nodes (33): appId, appImage, artifactName, asarUnpack, directories, buildResources, dmg, artifactName (+25 more)

### Community 7 - "ServeHub design taste"
Cohesion: 0.29
Nodes (6): Could be an automatic check, Needs your answer, Automatic check: no transition-all, ServeHub design taste, Worst-case data lessons (?data=worst), Your taste

### Community 8 - "App"
Cohesion: 0.15
Nodes (9): @fontsource/allo@^5.2.2, react-dom@^19.3.0, App(), ErrorBoundary, FriendlyError(), RouteError(), TooltipProvider(), @fontsource/allo (+1 more)

### Community 9 - "auth.tsx"
Cohesion: 0.22
Nodes (20): FanDeck(), filled(), useLiveCheck(), useSession(), AuthFrame(), Brand(), Clipboard(), DEMO (+12 more)

### Community 10 - "app-shell.tsx"
Cohesion: 0.18
Nodes (20): AppShell(), count(), MENU, NAV, NavItem, Section(), SidebarData, useSidebarData() (+12 more)

### Community 11 - "shadcn Config"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 12 - "Matching and Fill-a-Shift"
Cohesion: 0.27
Nodes (13): Dealt for you (recommendation cards), Suggested volunteers panel (admin activity page), Capabilities and Constraints, Positioning, Offline Help assistant (shared/help.ts), Recommended for you scoring (skills 50, availability 30, interests 20), SQLite schema tables (users, activities, signups, invites, hour_logs, ...), shared/recommendations.ts pure scoring (+5 more)

### Community 13 - "Runtime Dependencies"
Cohesion: 0.13
Nodes (15): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^1.69.0, radix-ui@^1.8.1, react-router@^8.5.1, sonner@^2.0.8, tailwind-merge@^3.7.0 (+7 more)

### Community 14 - "npm Scripts"
Cohesion: 0.12
Nodes (16): scripts, build, build:linux, build:mac, build:unpack, build:win, dev, format (+8 more)

### Community 15 - "main/index.ts"
Cohesion: 0.16
Nodes (10): @electron-toolkit/utils@^4.0.0, electron@^44.7.2, APP_PAGE, createWindow(), isAppUrl(), norm(), registerIpc(), api (+2 more)

### Community 16 - "harness.mjs"
Cohesion: 0.07
Nodes (32): launch(), shot(), Bridge, logout(), menu(), card(), f(), HEAD (+24 more)

### Community 17 - "cn"
Cohesion: 0.19
Nodes (17): LoadingSkeleton(), Shape, DropdownMenuCheckboxItem(), DropdownMenuShortcut(), Empty(), EmptyContent(), EmptyDescription(), EmptyHeader() (+9 more)

### Community 18 - "README and FBLA Criteria"
Cohesion: 0.15
Nodes (8): FBLA rating sheet criteria, How it meets the prompt, How it's built, Libraries and licenses, Run it, ServeHub, Validation that checks meaning, not just format, tx helper (BEGIN IMMEDIATE, does not nest)

### Community 19 - "shadcn Chart"
Cohesion: 0.18
Nodes (14): recharts@^3.8.0, ChartConfig, ChartContainer(), ChartContext, ChartContextProps, ChartLegendContent(), ChartStyle(), ChartTooltipContent() (+6 more)

### Community 20 - "Layered Request Architecture"
Cohesion: 0.17
Nodes (10): How it meets the prompt (requirements table), Automatic waitlist promotion, ApiMap API contract (shared/api.ts), AppError (only intentional service error), Ctx and RBAC guards (requireUser/requireAdmin/requireVolunteer), Single IPC channel 'api' returning Result, Preload bridge window.api.call, Renderer useQuery / useMutation hooks (+2 more)

### Community 21 - "Brand and First-Run Story"
Cohesion: 0.27
Nodes (8): Brand mark (BrandMark, tally bars with fifth stroke cut), Sign-up-sheet clipboard animation (animate-write, animate-tick, animate-strike), Slot marks (signature capacity display), Welcome (first-run setup) and sign-in, direction C, Riverside Community Partners (example organization), Demo accounts, seedDemo (demo nonprofit seed), First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)

### Community 22 - "schemas.ts"
Cohesion: 0.10
Nodes (20): activityFilterSchema, activitySchema, availabilitySchema, certificateCodeSchema, createAdminSchema, email, idsSchema, inviteSchema (+12 more)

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

### Community 29 - "Turnout mark: critique log"
Cohesion: 0.18
Nodes (9): Round 0 (a, b, c in the folder above), Round 1 (r1-*), Round 2 (r2-*), Round 3 (r3-*), Round 4 (r4-*): current lead, "Raise a hand", Round 5 (r5-*): the foot that read as a leg, Round 6 (r6-*): production-shaped, Round 7 (r7-here-cut): borrow the tally's cut for distinctiveness (+1 more)

### Community 30 - "recommendations.ts"
Cohesion: 0.17
Nodes (16): Handlers, FREE_DAY, MIN_MATCH, minutes(), recommend(), scoreActivity(), fieldErrors(), timeOf() (+8 more)

### Community 31 - "Build Tooling Config"
Cohesion: 0.22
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

### Community 35 - "format.ts"
Cohesion: 0.26
Nodes (14): sharedBand(), TypeBand(), DeckCard(), Slots(), SpotsRow(), asDate(), chunkCode(), fmtDay() (+6 more)

### Community 36 - "UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)"
Cohesion: 0.20
Nodes (8): Redesign Prototype Critique (22/40), Design Health Score (Nielsen heuristics), Personas Alex, Sam, Jordan, UI conventions (useQuery/useMutation, FormField, PageHeader, tokens), Activity tints (TYPE_STYLE, typeGradient), Design do's and don'ts, Organization name setting (useSession().org), Shift card band (TypeBand)

### Community 37 - "Critique Snapshot"
Cohesion: 0.29
Nodes (6): Design Health Score (pre-fix, as assessed), Design Specificity, Minor, Persona red flags, Priority Issues, Questions

### Community 39 - "Root TS Config"
Cohesion: 0.33
Nodes (5): compilerOptions, baseUrl, paths, files, references

### Community 40 - "eslint.config.mjs"
Cohesion: 0.15
Nodes (12): @electron-toolkit/eslint-config-prettier@^3.0.1, @electron-toolkit/eslint-config-ts@^4.0.0, eslint@^9.39.5, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.7, @electron-toolkit/eslint-config-prettier, @electron-toolkit/eslint-config-ts (+4 more)

### Community 41 - "dialog.tsx"
Cohesion: 0.29
Nodes (8): Dialog(), DialogContent(), DialogDescription(), DialogHeader(), DialogOverlay(), DialogPortal(), DialogTitle(), SendBack()

### Community 42 - "useWelcome"
Cohesion: 0.21
Nodes (13): PublicOnly(), useWelcome(), Data and layout (from the worst-case test, `?data=worst`), Learned in testing, Motion, Tooling, 1. Goal, 2. Current state (+5 more)

### Community 44 - "figma.md"
Cohesion: 0.50
Nodes (3): Accessibility notes shown in the mockups, Pages and frames, ServeHub — Figma design

### Community 46 - "package.json"
Cohesion: 0.38
Nodes (6): dependencies, allo-font@^1.2.4, devDependencies, shadcn@^4.23.0, allo-font, shadcn

### Community 60 - "impact.tsx"
Cohesion: 0.20
Nodes (17): CountUp(), decimals(), Odometer(), RollChar(), HoursTally(), SeasonGrid(), Tooltip(), TooltipContent() (+9 more)

### Community 61 - "worst-case.ts"
Cohesion: 0.25
Nodes (9): DataToggle(), MODES, COUNTS, DataMode, dataMode(), Obj, TEN_SKILLS, walk() (+1 more)

### Community 62 - "react"
Cohesion: 0.32
Nodes (5): DeckItem, TabsList(), tabsListVariants, radix-ui, react

### Community 63 - "activities.tsx"
Cohesion: 0.08
Nodes (125): UI, router, ThemedToaster(), ActivityCard(), CalendarButton(), DateTile(), SignupButton(), TypeMark() (+117 more)

### Community 64 - "hooks.ts"
Cohesion: 0.26
Nodes (9): applyDataMode(), api(), ApiError, Args, LiveCheck, Mutation, Query, ApiName (+1 more)

### Community 66 - "shadcn-registry.md"
Cohesion: 0.18
Nodes (10): empty(), block (97), example (239), font (52), hook (1), internal (13), lib (1), style (2) (+2 more)

### Community 67 - "session.tsx"
Cohesion: 0.27
Nodes (9): onWindowsTheme(), readTheme(), SessionContext, SessionProvider(), SessionValue, ThemePref, windowsDark(), DEFAULT_ORGANIZATION (+1 more)

### Community 68 - "`src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)"
Cohesion: 0.25
Nodes (9): home(), RequireRole(), SetupOnly(), ChartTable(), nowStamp(), today(), ShortShifts(), activity() (+1 more)

### Community 69 - "help.ts"
Cohesion: 0.32
Nodes (7): answer(), Faq, FAQS, normalize(), STOP_WORDS, SYNONYMS, Role

### Community 70 - "brand-mark.tsx"
Cohesion: 0.50
Nodes (4): BARS, Bars(), BrandMark(), LINE

## Ambiguous Edges - Review These
- `Demo accounts` → `First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)`  [AMBIGUOUS]
  app/README.md · relation: conceptually_related_to

## Knowledge Gaps
- **21 isolated node(s):** `@electron-toolkit/tsconfig/tsconfig.node.json`, `@electron-toolkit/tsconfig/tsconfig.web.json`, `codebase-memory symbol and call graph`, `prototype skill (side-by-side variants)`, `Turnout README` (+16 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 304 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Motion` connect `Design System Components` to `useWelcome`, `UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)`, `activities.tsx`?**
  _High betweenness centrality (0.153) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `useQuery()` (e.g. with `UI` and ``src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)`) actually correct?**
  _`useQuery()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@electron-toolkit/tsconfig/tsconfig.node.json`, `@electron-toolkit/tsconfig/tsconfig.web.json`, `codebase-memory symbol and call graph` to the rest of the system?**
  _21 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `profiles.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06383159324335795 - nodes in this community are weakly interconnected._
- **Why does `Accessibility: WCAG 2.2 AA, reduced motion` connect `UI conventions (useQuery/useMutation, FormField, PageHeader, tokens)` to `Matching and Fill-a-Shift`, `Design System Components`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `app/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09113300492610837 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Demo accounts` and `First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._