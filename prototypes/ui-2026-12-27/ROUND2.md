# Round 2: A × C (2026-12-28)

**The user said:** "i like c's look, but b looks sloppy and very crowded, a looks fine and smooth with the animations, so try to mix in both a and c, but also experiment with other styling as well."

So: C's look (flat colour flyers, tear-off tabs, huge day numbers, bold type) with A's calm (sidebar, clear structure, breathing room) and A's smooth motion. B is dropped. Crowded and sloppy are the two failures to avoid: fewer things per screen, one alignment grid, consistent gaps, nothing touching.

| | Lead idea |
|---|---|
| E **Settled** | The faithful mix. A's sidebar and page structure, C's flyers inside it, all of A's motion. The one a judge would call finished. |
| F **Cut-outs** | Styling experiment: illustration and colour. Each kind of activity gets its own picture built from large, round, flat cut-paper shapes (inline SVG), and its own colour pairing. A's structure stays calm so the pictures can be loud. |
| G **In the hand** | Styling experiment: depth and movement. Flyers are paper objects with soft, consistent layers; you pull a tab off to sign up, a flyer opens into its page, logs are thrown to approve, all on A's springs. Colour is calmer than C. |

Each must be recognisably different from the others at a glance, and from A and C.

## Starting point
`app/src/renderer/src/prototype/<e|f|g>/` is a full working copy of C, already wired in. Change anything in it: shell, kit, theme, layouts, pages. Read its LANGUAGE.md, then rewrite that file for your design. A's code is in `src/renderer/src/{components,pages}`, its look in `app/DESIGN.md`, pictures of A and C in `shots/a` and `shots/c`. `MOTION.md` here lists A's animations and how to reuse them (another agent is writing it; until it lands, use DESIGN.md "Motion").

## Must hold
- Everything under "Fixed", "Shape and AI slop" and "Code" in BRIEF.md. Your variant's folder is the only place you may edit. No new dependencies, fonts or remote assets.
- Every screen, feature, message and state C has now still works, for both roles.
- Motion: reuse A's tokens, `lib/motion.ts`, `lib/spring.ts`, `CountUp`, `Odometer`, view transitions. Only opacity and transform move. Feedback within 100 ms, page change 200 ms, entrance once per login. Every animation interruptible or short, and off with reduced motion. Never delay a task for show.
- C's calendar and suggestions stay. Volunteers never see match scores or other volunteers' names. A suggestion gives one plain reason.
- 1280x800 and 960x640, light and dark, no sideways overflow, WCAG AA contrast (measure it), visible focus, full keyboard use. A pull or drag always has a plain button doing the same.
- No crowding: at 1280 a person should be able to say in one sentence what each screen is for. If a screen has more than three groups above the fold, cut or move one.

## Checking
- `TAG=-<yourname> node prototypes/ui-2026-12-27/shoot.cjs <key> [regex]` from the repo root. LOOK at the pictures. Unset ELECTRON_RUN_AS_NODE if Electron won't start.
- Stills don't show motion: for each animation you add, capture 6 to 10 frames with a small Playwright script (copy how shoot.cjs launches; keep the script in your temp folder) and look for jumps, flashes and blank frames.
- `cd app && npx tsc --noEmit -p tsconfig.web.json --composite false` clean for your folder.
- Never commit, checkout, restore or stash. Never touch %APPDATA%. Never run graphify.
