# Turnout (FBLA Coding & Programming 2026-27)

An offline Electron desktop app for running a nonprofit's volunteer program. The code is in `app/`.
Claude Code and Codex both work from this file: Codex reads it directly, `CLAUDE.md` imports it. Put a new rule here, not in a file only one of them loads.

Read only what the task needs:

| For | Read |
|---|---|
| Where work stands, open decisions | `handoff.md` |
| Any work in `app/`: commands, checks, code conventions | `app/AGENTS.md` (read it before the first edit there) |
| Layers, data flow, what each file does | `docs/architecture.md` |
| Colors, type, components, motion | `app/DESIGN.md` (UI work only; `app/AGENTS.md` says which parts) |
| Users, purpose, FBLA rating criteria | `app/PRODUCT.md` |
| Which skill, plugin or code map to use | `docs/claude-setup.md` |
| Why something was done, past passes | `docs/history.md` (search it, don't read it through) |

Working here:

- Before you start, tell the user in a sentence or two what you plan to do. While you work, give the user a short update alongside your next tool call whenever you start a major new part of the work, change your plan, or launch something slow.
- "When you think you’re done, treat that as your first draft. Have a fresh subagent critique it like a picky expert would, and then take another full pass." Limits: one round; skip it for questions and trivial edits, and if you are a subagent; give the critic the request and the result, not your reasoning; check each finding before acting on it, and tell the user about ideas that would add scope instead of building them; re-run the checks after any change.
- Large, long tasks: use a swarm (the user asked for this as standing practice, 2026-12-28). The newest Opus (now 5.6) and the newest Astra (now 6.3) take the medium-to-large, focused and hard parts, and lead the smaller models. Sonnet 5.6 and Sol take low-to-moderate parts. Haiku 5.5 takes menial work such as sweeps, renames and screenshots. Ordinary tasks need no swarm. Subagents delegate further only when their brief says so.
- Windows, Git Bash and PowerShell. For multi-file text edits use your edit tool or a Node script file: PowerShell 5.1 text cmdlets corrupt UTF-8 punctuation, and inline `node -e` loses backticks in Git Bash.
- Commit and push only when asked. Work on `main`. Other sessions push to it too: fetch first, never force-push.
- Never touch the real data in `%APPDATA%/ServeHub`. Tests use temp folders through `SERVEHUB_DATA_DIR`.
- Once, when code work is finished, run `graphify update .` to refresh the knowledge graph (5 s, no LLM cost).
- When you finish a piece of work, update `handoff.md` to say what is true now and move what it replaces to the top of `docs/history.md`.
