# Graph Report - fblacode26-27  (2026-11-28)

## Corpus Check
- 149 files · ~95,281 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 5, .css 2, .tsbuildinfo 2)

## Summary
- 1191 nodes · 4050 edges · 65 communities (49 shown, 16 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 160 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d5fef703`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Database and Project Guides
- shadcn-registry.md
- Button
- types.ts
- Redesign Prototype Forms
- Design System Components
- Installer Config
- Package Manifest
- journey/main.tsx
- cn
- app-shell.tsx
- shadcn Config
- Matching and Fill-a-Shift
- Runtime Dependencies
- npm Scripts
- electron
- End-to-End Tests
- Lint Config
- README and FBLA Criteria
- shadcn Chart
- Layered Request Architecture
- Brand and First-Run Story
- Ledger, Profile and Prototypes
- Claude Tooling and Handoff
- Node TS Config
- Web TS Config
- 21st Design Context
- Project Docs Index
- Figma Direction Contract
- Design Taste Notes
- Redesign Critique
- Build Tooling Config
- Product Brief
- Architecture Doc
- Deck and Handled Objects
- Design Rules and Tints
- Critique Snapshot
- Rota Logo Concept
- Root TS Config
- ServeHub handoff (2026-11-15)
- 30-Degree Negative-Space Channel
- Handbill logo concept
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
- worst-case.ts
- schemas.ts
- recommendations.ts
- session.tsx
- app/ — the Turnout Electron app
- help.ts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 148 edges
2. `Button()` - 77 edges
3. `react` - 52 edges
4. `useQuery()` - 41 edges
5. `lucide-react` - 40 edges
6. `PageBody()` - 39 edges
7. `run()` - 38 edges
8. `PageHeader()` - 38 edges
9. `useMutation()` - 38 edges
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

## Communities (65 total, 16 thin omitted)

### Community 0 - "Database and Project Guides"
Cohesion: 0.06
Nodes (121): Shape of the code, all(), Db, one(), openDb(), run(), tx(), SCHEMA (+113 more)

### Community 1 - "shadcn-registry.md"
Cohesion: 0.18
Nodes (10): empty(), block (97), example (239), font (52), hook (1), internal (13), lib (1), style (2) (+2 more)

### Community 2 - "Button"
Cohesion: 0.06
Nodes (140): UI, SendBack(), LogHours(), FriendlyError(), home(), PublicOnly(), RequireRole(), RouteError() (+132 more)

### Community 3 - "types.ts"
Cohesion: 0.16
Nodes (30): ApiMap, ActivityFilter, ActivityInput, CreateAdminInput, LogHoursInput, LoginInput, ProfileInput, ReviewHoursInput (+22 more)

### Community 4 - "Redesign Prototype Forms"
Cohesion: 0.06
Nodes (53): CreateAccountForm(), Errors, Field(), focusFirst(), SignInForm(), useBusy(), without(), FEATURED (+45 more)

### Community 5 - "Design System Components"
Cohesion: 0.06
Nodes (31): Buttons, Capacity Bar (signature), Cards / Containers, Chips (Pills), Colors, Components, Figures tween, never jump (count-up.tsx), Date Tile (+23 more)

### Community 6 - "Installer Config"
Cohesion: 0.06
Nodes (33): appId, appImage, artifactName, asarUnpack, directories, buildResources, dmg, artifactName (+25 more)

### Community 7 - "Package Manifest"
Cohesion: 0.09
Nodes (28): author, description, devDependencies, electron-builder@^26.15.3, @electron-toolkit/tsconfig@^2.0.0, @playwright/test@^1.65.0, prettier@^3.9.10, react@^19.3.0 (+20 more)

### Community 8 - "journey/main.tsx"
Cohesion: 0.05
Nodes (58): @fontsource-variable/geist@^5.3.0, react-dom@^19.3.0, ActivityRow, HourRow, MarkProps, OPTIONS, Panel(), Prototype() (+50 more)

### Community 9 - "cn"
Cohesion: 0.06
Nodes (101): DeckItem, FanDeck(), FieldProps, FormField(), numberValue(), LoadingSkeleton(), Shape, AlertDialog() (+93 more)

### Community 10 - "app-shell.tsx"
Cohesion: 0.12
Nodes (27): AppShell(), count(), MENU, NAV, NavItem, Section(), SidebarData, useSidebarData() (+19 more)

### Community 11 - "shadcn Config"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 12 - "Matching and Fill-a-Shift"
Cohesion: 0.22
Nodes (16): Dealt for you (recommendation cards), Suggested volunteers panel (admin activity page), Capabilities and Constraints, Positioning, Offline Help assistant (shared/help.ts), How it meets the prompt (requirements table), Recommended for you scoring (skills 50, availability 30, interests 20), Automatic waitlist promotion (+8 more)

### Community 13 - "Runtime Dependencies"
Cohesion: 0.12
Nodes (16): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @electron-toolkit/utils@^4.0.0, lucide-react@^1.69.0, radix-ui@^1.8.1, react-router@^8.5.1, recharts@^3.8.0 (+8 more)

### Community 14 - "npm Scripts"
Cohesion: 0.12
Nodes (16): scripts, build, build:linux, build:mac, build:unpack, build:win, dev, format (+8 more)

### Community 15 - "electron"
Cohesion: 0.50
Nodes (3): electron@^44.7.2, api, electron

### Community 16 - "End-to-End Tests"
Cohesion: 0.24
Nodes (6): launch(), shot(), Bridge, logout(), menu(), @playwright/test

### Community 17 - "Lint Config"
Cohesion: 0.15
Nodes (12): @electron-toolkit/eslint-config-prettier@^3.0.1, @electron-toolkit/eslint-config-ts@^4.0.0, eslint@^9.39.5, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.7, @electron-toolkit/eslint-config-prettier, @electron-toolkit/eslint-config-ts (+4 more)

### Community 18 - "README and FBLA Criteria"
Cohesion: 0.15
Nodes (8): FBLA rating sheet criteria, How it meets the prompt, How it's built, Libraries and licenses, Run it, ServeHub, Validation that checks meaning, not just format, tx helper (BEGIN IMMEDIATE, does not nest)

### Community 19 - "shadcn Chart"
Cohesion: 0.22
Nodes (12): ChartConfig, ChartContainer(), ChartContext, ChartContextProps, ChartLegendContent(), ChartStyle(), ChartTooltipContent(), getPayloadConfigFromPayload() (+4 more)

### Community 20 - "Layered Request Architecture"
Cohesion: 0.21
Nodes (7): ApiMap API contract (shared/api.ts), AppError (only intentional service error), Ctx and RBAC guards (requireUser/requireAdmin/requireVolunteer), Single IPC channel 'api' returning Result, Preload bridge window.api.call, Renderer useQuery / useMutation hooks, Sign up request end to end

### Community 21 - "Brand and First-Run Story"
Cohesion: 0.27
Nodes (8): Brand mark (BrandMark, tally bars with fifth stroke cut), Sign-up-sheet clipboard animation (animate-write, animate-tick, animate-strike), Slot marks (signature capacity display), Welcome (first-run setup) and sign-in, direction C, Riverside Community Partners (example organization), Demo accounts, seedDemo (demo nonprofit seed), First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)

### Community 22 - "Ledger, Profile and Prototypes"
Cohesion: 0.18
Nodes (9): Entries ledger (EntryLedger, Reports All entries), My profile (volunteer) layout, Navigation, TypeMark tile, Name and logo prototype page (brand.html), Entries prototype page (entries.html), prototype skill (side-by-side variants), Skills by department (+1 more)

### Community 23 - "Claude Tooling and Handoff"
Cohesion: 0.22
Nodes (10): Brand Commitments, graphify update after code edits, Turnout architecture, codebase-memory symbol and call graph, graphify knowledge graph (graphify-out/), Abandoned Hallmark prototype (Overprint, Furrow, Console), Handoff next steps, Rename to Turnout and new tally mark (+2 more)

### Community 24 - "Node TS Config"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, composite, ignoreDeprecations, paths, types, extends, include (+2 more)

### Community 25 - "Web TS Config"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, composite, jsx, paths, extends, include, @renderer/* (+2 more)

### Community 26 - "21st Design Context"
Cohesion: 0.20
Nodes (9): Avoid, Components, Constraints, Decisions, Must, Project, Project Design Context, Sources (+1 more)

### Community 27 - "Project Docs Index"
Cohesion: 0.24
Nodes (9): 21st generated design context (servehub), Design System: Turnout, Product purpose: recruit, schedule, track volunteers, Turnout README, Root CLAUDE.md doc index, Turnout (FBLA Coding & Programming 2026-27), Claude setup for this repo, Keeping context light (+1 more)

### Community 28 - "Figma Direction Contract"
Cohesion: 0.29
Nodes (9): ServeHub renderer surface (all screens), Figma screens (Login, Volunteer Dashboard, Browse, Help, Admin Impact, Hour Approvals), ServeHub Figma file tJfyvE4fPnORzU8PZv0IHr, Figma Tokens page (Color Light/Dark, Scale), chart-bar-default block, dashboard-01 block, login-03 block, shadcn registry (471 items) (+1 more)

### Community 29 - "Design Taste Notes"
Cohesion: 0.20
Nodes (9): Could be an automatic check, Data and layout (from the worst-case test, `?data=worst`), Learned in testing, Needs your answer, Automatic check: no transition-all, ServeHub design taste, Tooling, Worst-case data lessons (?data=worst) (+1 more)

### Community 30 - "Redesign Critique"
Cohesion: 0.22
Nodes (8): Redesign Prototype Critique (22/40), Design Health Score (Nielsen heuristics), Personas Alex, Sam, Jordan, Graphite dark default theme, Content-Security-Policy (self only), Renderer index.html (CSP, root, main.tsx), Redesign prototype page (current vs unslopped), Graphite redesign (commit 380f41d)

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

### Community 36 - "Design Rules and Tints"
Cohesion: 0.33
Nodes (5): UI conventions (useQuery/useMutation, FormField, PageHeader, tokens), Activity tints (TYPE_STYLE, typeGradient), Design do's and don'ts, Organization name setting (useSession().org), Shift card band (TypeBand)

### Community 37 - "Critique Snapshot"
Cohesion: 0.29
Nodes (6): Design Health Score (pre-fix, as assessed), Design Specificity, Minor, Persona red flags, Priority Issues, Questions

### Community 38 - "Rota Logo Concept"
Cohesion: 0.40
Nodes (6): c-rota.svg (Rota logo concept), Rota mark: lowercase r letterform, Rota arm (quarter-ring segment), Rota = posted shift roster, Rota single gap between stem and arm, Rota stem (40x144 rectangle)

### Community 39 - "Root TS Config"
Cohesion: 0.33
Nodes (5): compilerOptions, baseUrl, paths, files, references

### Community 40 - "ServeHub handoff (2026-11-15)"
Cohesion: 0.33
Nodes (5): 1. Goal, 2. Current state, 4. Changes made, 6. Specific next steps, ServeHub handoff (2026-11-15)

### Community 41 - "30-Degree Negative-Space Channel"
Cohesion: 0.50
Nodes (5): 30-Degree Negative-Space Channel (Missing Fifth Stroke), Four Vertical Tally Bars, Turnout Logo (a-turnout.svg), Open Spot a Volunteer Fills, Slot Marks Capacity Signature

### Community 42 - "Handbill logo concept"
Cohesion: 0.40
Nodes (5): Handbill logo concept (b-handbill.svg), Flyer sheet silhouette, Missing fourth tab (someone signed up), Tear-off tabs (five slots, 20.8 wide, 8-unit slits), Volunteer sign-up metaphor

### Community 44 - "figma.md"
Cohesion: 0.50
Nodes (3): Accessibility notes shown in the mockups, Pages and frames, ServeHub — Figma design

### Community 46 - "package.json"
Cohesion: 0.67
Nodes (3): devDependencies, shadcn@^4.23.0, shadcn

### Community 61 - "worst-case.ts"
Cohesion: 0.25
Nodes (9): DataToggle(), MODES, COUNTS, DataMode, dataMode(), Obj, TEN_SKILLS, walk() (+1 more)

### Community 62 - "schemas.ts"
Cohesion: 0.10
Nodes (19): zod@^4.6.7, activityFilterSchema, activitySchema, availabilitySchema, certificateCodeSchema, createAdminSchema, email, idsSchema (+11 more)

### Community 63 - "recommendations.ts"
Cohesion: 0.25
Nodes (10): Handlers, FREE_DAY, MIN_MATCH, minutes(), scoreActivity(), timeOf(), weekdayOf(), Recommendation (+2 more)

### Community 64 - "session.tsx"
Cohesion: 0.15
Nodes (17): applyDataMode(), api(), ApiError, Args, filled(), LiveCheck, Mutation, Query (+9 more)

### Community 66 - "help.ts"
Cohesion: 0.32
Nodes (7): answer(), Faq, FAQS, normalize(), STOP_WORDS, SYNONYMS, Role

## Ambiguous Edges - Review These
- `Demo accounts` → `First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)`  [AMBIGUOUS]
  app/README.md · relation: conceptually_related_to

## Knowledge Gaps
- **27 isolated node(s):** `@electron-toolkit/tsconfig/tsconfig.node.json`, `@electron-toolkit/tsconfig/tsconfig.web.json`, `PDF dark-theme print fix (reports.savePdf)`, `codebase-memory symbol and call graph`, `Turnout README` (+22 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 313 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Motion` connect `Design System Components` to `Button`, `Design Rules and Tints`?**
  _High betweenness centrality (0.139) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `useQuery()` (e.g. with `UI` and ``src/renderer` (React 19 + react-router hash routes + Tailwind 4 + shadcn/ui)`) actually correct?**
  _`useQuery()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@electron-toolkit/tsconfig/tsconfig.node.json`, `@electron-toolkit/tsconfig/tsconfig.web.json`, `PDF dark-theme print fix (reports.savePdf)` to the rest of the system?**
  _27 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Database and Project Guides` be split into smaller, more focused modules?**
  _Cohesion score 0.0610336208981698 - nodes in this community are weakly interconnected._
- **Why does `Accessibility: WCAG 2.2 AA, reduced motion` connect `Design Rules and Tints` to `Matching and Fill-a-Shift`, `Design System Components`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Should `Button` be split into smaller, more focused modules?**
  _Cohesion score 0.05970352237182103 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Demo accounts` and `First-run setup (setupStatus, createOrganization, loadExample, migrateLegacyInstall)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._