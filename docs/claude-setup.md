# Claude setup for this repo

What is installed, grouped by job, and which one to pick when several overlap. Skill folders have to stay flat (`.claude/skills/<name>/`), so the grouping lives here rather than in folders.

**Two agents, one set of rules.** Claude Code and Codex both work here. The rules live in `AGENTS.md` and `app/AGENTS.md`: Codex reads those files itself, and each `CLAUDE.md` only imports the one beside it. Claude's memory folder and skills aren't visible to Codex, so a rule both need goes in `AGENTS.md`. Codex loads just the root file when it starts at the root, which is why that file tells it to read `app/AGENTS.md`.

## Skills by department

**Motion** (project skills, from `emilkowalski/skills`)
- Build: `animate`, `choreograph` (several elements together), `gestures` (drag and swipe)
- Review: `review-animations` (one diff), `improve-animations` (whole codebase, plan only), `animation-performance` (dropped frames)
- Decide: `find-animation-opportunities`, `remove-animations`, `animation-vocabulary` (name an effect)

**Design and polish**
- `impeccable` (plugin): critique, audit, polish, document the design system. Its hook scans UI files after each edit.
- `ui-ux-pro-max` (plugin, `ui-ux-pro-max-skill` 2.15.0): searchable local data for UI/UX decisions: styles, palettes, font pairings, UX guidelines, icons, chart types and stack-specific implementation. Use it to pick a direction or check a rule, not to score a finished screen.
- `unslop` (plugin): remove the AI-generated look, find a direction.
- `emil-design-eng`, `apple-design`: interaction details and physical feel.
- `better-typography` (project skill, from `jakubkrehel/skills`): type scale, spacing, wrapping, numerals and punctuation.
- `learn-taste`: turn design corrections into rules in `app/DESIGN.md`. The reasons from November are in `docs/design-taste.md`. Edited here to find that guide, so `skills update` would undo it.

**Prototyping and testing UI**
- `prototype`: side-by-side variants before committing to one.
- `break-ui`: worst-case data behind a toggle.
- `chrome-devtools-mcp` (plugin): a11y, console, performance on browser-runnable pages. For the Electron window use Playwright's `_electron` (see `app/tests/e2e/app.ts`).

**Components**
- `pick-ui-library`, `ask-sonner`, and the `shadcn` MCP server (`.mcp.json`). It is pinned to an exact version, because `shadcn@latest` asks npm on every start and timed out. `scripts/verify-setup.ps1` fails its `Pin` row when a newer version is out; bump the number in `.mcp.json` then.

**Code quality**
- `ponytail` (plugin): smallest-change mode, plus `/ponytail-review` and `/ponytail-audit`.
- `code-review`, `simplify`, `security-review` (built in).
- `fable-playbook` (project skill): how to plan, split and verify a multi-step task here.

**Understanding the code**
- `graphify`: knowledge graph in `graphify-out/` (code and docs).
- `codebase-memory` (MCP + hooks): symbol and call graph.
- `floorplan` (own copy in `~/.claude/skills`, plugin off): the visual map in `floorplan/`.
- `rederive` (own copy in `~/.claude/skills`, plugin off, because the plugin finds no import links on Windows): quiz yourself on the design decisions before FBLA Q&A.
- `understand-anything` (plugin): `/understand` builds a graph with layers and guided tours, `/understand-dashboard` shows it in a browser, `/understand-explain` deep-dives one file, `/understand-onboard` writes a walkthrough. Building the graph runs subagents, so it costs tokens; run it only when asked.

**Writing**
- `humanizer` (plugin): make prose read less like AI.

**Setup checks**
- `env-smoke-test` + `scripts/verify-setup.ps1` + `test-env/`: verify plugins and MCP servers load.

## When tools overlap

- **Four code maps.** For "what calls this / what does this touch", ask `codebase-memory` (it indexes itself). For "how does this feature connect to the docs and design", ask `graphify`. For an exact string or a file you can already name, just grep or read it. No map has to come first.
- **`understand-anything` vs the other maps.** It is for a person learning the code (tours, dashboard, Q&A prep), not for looking things up mid-task.
- **Three design reviewers.** `impeccable` for a scored critique or an audit, `unslop` when the problem is "looks generated", `emil-design-eng` for how one component feels. Running all three on one screen mostly repeats findings.
- **Design data vs. design reviewers.** `ui-ux-pro-max` answers "what should this look like" with its data (palettes, pairings, guidelines) before a screen exists. Once a screen exists and needs judging, use `impeccable` or `unslop` instead.
- **Two animation reviewers.** `review-animations` for a change, `improve-animations` for a roadmap.

## Keeping context light

- Every installed skill costs a description line in every session, used or not. Remove skills that can't apply (the Swift, Expo and mobile-web skills were removed for this reason).
- `AGENTS.md` at the root stays a short index. Detail goes in the file the index points to, and in Claude `app/CLAUDE.md` only loads when work happens in `app/`.
- `handoff.md` holds only what is true now. Finished work moves to `docs/history.md`, which nobody has to read at the start of a session.
- The user-level hooks in `~/.claude/settings.json` run `codebase-memory-mcp hook-augment` on every Grep, Glob, Bash and Read. If sessions feel noisy, that is the first thing to trim.
- `.claude/skills/*` are links to `.agents/skills/*`, but Git on Windows stores them as full copies, so each skill is in the repo twice. Harmless; `.graphifyignore` already skips both.
