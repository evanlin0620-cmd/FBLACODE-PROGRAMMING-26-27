# War Loops capture: Turnout sign-in

**Source.** The sign-in screen (`#/login`, example organization) of the user's own app, captured by `capture.mjs` in the real app (Electron 152, Chromium) at three sizes. The window's 960×640 minimum was lifted for the capture. Machine-readable detail is in `spec.json`: every visible element's box and computed style, the visible text, and the animation inventory. The pictures are in `source/`.

## Layout

| Size | Columns | Left panel | Form column |
|---|---|---|---|
| Desktop 1280×800 | 2 (paper panel 0–685px, form 685–1280px) | Brand, then a 52px serif headline on two lines, the clipboard, then the "Riverside Community Partners · Example data" row and two 70px "Try as…" cards | 360px wide, centred vertically (heading at y 186) |
| Tablet 768×1024 | 2 (panel ~0–410, form ~410–768) | Same stack, headline at 44px on three lines, clipboard larger (it fills the column) | 255px wide, heading at y 298 |
| Mobile 390×844 | 1 | Hidden | Brand moves above the form; everything centred, 338px wide |

## Style

- **Surfaces:** a warm paper panel, rgb(247, 244, 238), on the left and an off-white form side, rgb(255, 252, 245). The clipboard is a tan board with a grey metal clip and a soft drop shadow, holding a white sheet with ruled lines.
- **Type:**
  - Allo, the UI sans, at a 17px root: brand 17/500, form labels and body 14.875px, "Sign in" 25.5/500.
  - The serif headline is "Sitka Heading", 52px on desktop and 44px on tablet.
  - The sheet header uses a monospace face.
  - The names are handwritten in "Ink Free", 17px, ink blue rgb(38, 56, 122).
- **Colour:**
  - ink rgb(31, 27, 22)
  - secondary rgb(77, 68, 58) and rgb(94, 85, 74)
  - primary button rgb(29, 106, 66) with white text
  - the "Example data" tag in amber, rgb(148, 71, 10) on rgb(248, 229, 192)
- **Controls:** 38px inputs with a 1px border and a 6px radius. The email input has a green focus ring, because it is focused on load. The Sign in button is 43px with radius 6.

## Content

Turnout · Every shift's sign-up sheet, in one place · Volunteer sign-up sheet · Creek Cleanup · Sat, Dec 5, 8:00 AM to 12:00 PM · rows 1–6, with Maria Lopez, James Carter, Aisha Rahman and Tom Nguyen in rows 1–4 · 2 spots left · Riverside Community Partners · Example data · Try as a volunteer (Maria Lopez finds shifts and logs hours) · Try as a coordinator (Dana Whitfield approves hours and reports impact) · Sign in · to Riverside Community Partners [Example data]. Volunteers and coordinators use the same sign-in. · Email (you@example.com) · Password (Enter your password) · Sign in · New here? Create an account · Works offline. Your data stays on this computer.

## Motion (desktop and tablet; mobile has none, because the clipboard is hidden)

| What | Animation | Duration | Delay | Curve |
|---|---|---|---|---|
| The clipboard settles onto the desk (blur to sharp, small rise) | `settle` | 600ms | 80ms | cubic-bezier(0.23, 1, 0.32, 1) |
| Each name writes in, left to right | `write` | 560ms | 900 / 1540 / 2180 / 2820ms | linear |
| A tally bar fills as each name lands | transition on `scale` | 200ms | – | ease-snappy |
| "N spots left" ticks down | `tick` | 260ms | – | ease-snappy |
| The fifth tally stroke draws across once all are in | `strike` | 420ms | 160ms | ease-snappy |

The frames in `source/<size>-t<ms>.png` were taken at 0, 250, 600, 1000, 1600, 2400, 3400, 4600 and 6000ms, with motion replayed four times slower so screenshot latency barely shifts them.

## Responsive behaviour

The two-column layout starts at 768px. Below that the paper panel is hidden, and the brand sits above the form. The headline's size changes between desktop and tablet (52 → 44px). The clipboard scales with its column.
