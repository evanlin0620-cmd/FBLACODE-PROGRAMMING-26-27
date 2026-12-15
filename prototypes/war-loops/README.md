# War Loops: Turnout sign-in, mirrored

The source is Turnout's own sign-in screen (the user's app, so authorized). It was captured in the real app's Chromium (Electron 152) and rebuilt twice, using only that capture:

- **Pencil** (`pencil/index.html`): a static HTML/CSS mirror of the settled screen. Built by Claude Sonnet 5.5.
- **Forge** (`forge/index.html`): the same screen with its entrance motion. Built by GPT 6.3 Astra.

Neither builder read the app's source, and neither build uses an image of the source. Each is one 11 KB HTML file, with the Allo font from `assets/fonts/`.

## Files

| File | What |
|---|---|
| `capture.mjs` | Drives the real app. At 1280×800, 768×1024 and 390×844 it records a settled screenshot, 9 motion frames (motion replayed four times slower), every visible element's box and computed style, and the animation inventory. |
| `spec.json`, `SPEC.md` | The capture, as raw data and as a readable summary. |
| `source/` | The source screenshots and motion frames. |
| `compare.mjs`, `shared.mjs` | The scorer. It renders a build in installed Google Chrome, measures it exactly as the source was measured, and writes `scores.json` and `renders/<build>/` (screenshots, frames and red-on-grey diff images). |

Run `node prototypes/war-loops/capture.mjs` after `cd app && npx electron-vite build`, then `node prototypes/war-loops/compare.mjs`.

## Gates and scores (final, scored by `compare.mjs` independently of the builders)

| | visual ≥0.95 | layout ≥0.90 | content ≥0.98 | style ≥0.90 | motion timing ≥0.90 | motion frames ≥0.90 | motion region ≥0.90 |
|---|---|---|---|---|---|---|---|
| Pencil desktop | 0.982 | 0.979 | 1 | 1 | n/a | n/a | n/a |
| Pencil tablet | 0.978 | 0.974 | 1 | 1 | n/a | n/a | n/a |
| Pencil mobile | 0.980 | 0.976 | 1 | 1 | n/a | n/a | n/a |
| Forge desktop | 0.987 | 0.994 | 1 | 1 | 1 | 0.989 | 0.973 |
| Forge tablet | 0.987 | 0.994 | 1 | 1 | 1 | 0.989 | 0.974 |
| Forge mobile | 0.994 | 1 | 1 | 1 | 1 | 0.994 | 1 |

**Motion region** scores the frames only inside the box where the source moves. That box is found by diffing the source's own frames against its settled screen: the clipboard and the email field's focus ring. A still screen can't carry a weak animation there.

**How the scorer was checked:** an "oracle" page that only showed the source screenshot scored 1.0 visual and 0 on layout, content and style. That confirms the pixel check and the structural checks measure different things.

## How it got here

1. **First build.** Both builders passed every gate on their first scored round (visual 0.959–0.972, Forge layout as low as 0.94).
2. **A stricter scorer.**
   - Added the motion-region gate, because the whole-screen motion score was lenient.
   - Fixed two false misses: `oklab()` against the same colour in `rgb()`, and a 9999px radius against `50%`.
3. **Forge drift.** Measuring at sub-pixel precision showed two constant offsets:
   - the sheet's rows sat 1.5px high
   - the form sat 0.25–0.55px high

   Correcting the gap under the date and the form column's padding took Forge's layout from 0.94 to 0.99.
4. **A capture gap.** The source turns on the Allo stylistic set `font-feature-settings: "ss01"` page-wide. The capture hadn't recorded that property, so neither build had it, and every line of text came out about 2% narrower. That narrower text also made "sign-in" break at its hyphen on tablet. The capture and the scorer now record it. After a recapture both builds failed style (0.857), as they should have; once fixed, the visual scores rose to 0.978–0.994.

## Remaining gaps

- **Motion timing at 1.0 is partly given.** The builders read the durations and delays from `spec.json`, so this score proves they kept them, not that they discovered them. The frame and region scores are the real check.
- **Pencil still has ±1px rounding drift** (layout 0.974–0.979). It isn't a systematic offset like Forge's was, so there's no single cause left to correct.
- **Interactive states weren't captured:** hover, press, typing, errors and dark mode. The capture covers the screen as it opens, with the email field focused.
- **The source doesn't normally render at 390 and 768 wide.** The app's window has a 960×640 minimum, which the capture lifted. Those layouts are the CSS's own fallbacks, not sizes the app ships.
- **Two different Chromiums.** The source renders in Electron's Chromium 152 and the builds in Google Chrome 158. Some of the remaining pixel difference is the two engines, not the builds.
