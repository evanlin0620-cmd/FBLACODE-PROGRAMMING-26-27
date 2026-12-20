# Sign-up, motion and icon principles for Turnout

Date: 2026-12-17

Every rule below was read at the linked page. No X or Instagram post could be read directly; the authors' site articles and repos are used instead (see "Could not read").

## 1. Sign-up and onboarding form UX

1. Ask only for email and password at sign-up; collect first and last name later. Source: [Smashing, Form Design Patterns excerpt](https://www.smashingmagazine.com/2018/10/form-design-patterns-excerpt-a-registration-form/), Adam Silver.
2. Put account creation after the user's task, and say at the start that they can create it later. Offer it on the confirmation screen with 3-5 concrete benefits, then ask only for a password. Source: [Baymard, delayed account creation](https://baymard.com/blog/delayed-account-creation), Baymard Institute (42% of sites ask too early; mid-flow prompts were mistaken for a requirement).
3. Use one column; every cut field raises conversion; keep at most 1-2 optional fields, labelled optional. Source: [NN/g, Web Form Design](https://www.nngroup.com/articles/web-form-design/), Nielsen Norman Group.
4. Use staged (wizard) steps only when steps are separable; if steps depend on each other and users go back and forth, merge them. Limit disclosure to two levels. Source: [NN/g, Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/).
5. Validate on field exit, never on focus of an untouched or empty field; empty required fields are checked on submit. Source: [Smashing, Live Validation UX](https://www.smashingmagazine.com/2022/09/inline-validation-web-forms-ux/), Vitaly Friedman.
6. Reward early, punish late: if a field shows an error, re-check on every keystroke and clear it the moment it is fixed; if it was valid, wait for blur before showing a new error. Source: same Smashing article; also [Baymard, inline validation](https://baymard.com/blog/inline-form-validation).
7. Show password rules before typing (not in the label or placeholder), offer a show/hide toggle instead of a confirm field, and use a strength meter (text + colour + bar). Sources: [NN/g, Password Creation](https://www.nngroup.com/articles/password-creation/); [web.dev, Sign-in form best practices](https://web.dev/articles/sign-in-form-best-practices) ("Don't double-up inputs"; `autocomplete="new-password"`, `type="button"` on the toggle).
8. Error copy: say how to fix it, not only what went wrong; put it next to the field; on submit focus the first error; announce with a polite aria-live region. Source: [Vercel Web Interface Guidelines](https://vercel.com/design/guidelines), Rauno Freiberg and Vercel.
9. Button label names the action ("Create account", not "Submit"); keep submit enabled so validation can show errors; after click, disable it, show a spinner and keep the label. Sources: web.dev (above); Vercel guidelines (above; show-delay 150-300 ms, minimum visible 300-500 ms).

## 2. Motion for forms and step transitions

1. UI animation stays under 300 ms; a 180 ms dropdown feels faster than a 400 ms one. Source: [Emil Kowalski, You don't need animations](https://emilkowal.ski/ui/you-dont-need-animations).
2. Feedback like checkboxes and toggles about 100 ms; large changes such as a modal 200-300 ms; 500 ms and up feels like a drag. Enter slightly slower than exit (about 300 ms in, 200-250 ms out). Source: [NN/g, Animation Duration](https://www.nngroup.com/articles/animation-duration/).
3. Use ease-out for entering and exiting elements, and never animate from scale(0); start near 0.9 or higher. Press feedback on buttons is scale(0.97). Source: [Emil Kowalski, 7 practical animation tips](https://emilkowal.ski/ui/7-practical-animation-tips).
4. Animate only to explain cause and effect; skip motion on frequent, low-novelty actions; keep interaction animations to 200 ms or less. Source: [Vercel guidelines](https://vercel.com/design/guidelines) and [Rauno's interfaces README](https://raw.githubusercontent.com/raunofreiberg/interfaces/main/README.md).
5. Use CSS transitions for interactive state (they can be interrupted and retarget mid-way); use keyframes only for fixed one-off sequences. Source: [Jakub Krehel, Details that make interfaces feel better](https://jakub.kr/writing/details-that-make-interfaces-feel-better).
6. Make exits subtler than enters; Jakub's example enter is 900 ms from translateY(8px), blur(8px), opacity 0, with sections staggered 200 ms. That is a marketing-scale value, so scale it down for a form. Same source.
7. Do not animate error text; animated error messages are hard to read. Animate at most the icon. Source: [NN/g, Error message guidelines](https://www.nngroup.com/articles/errors-forms-design-guidelines/).
8. Reduced motion: gate decorative motion behind `prefers-reduced-motion: no-preference`, remove looping attention effects (the web.dev example stops a vibrating sign-up button), keep functional motion, and stop in-flight JS animations when the preference changes. Source: [web.dev, prefers-reduced-motion](https://web.dev/articles/prefers-reduced-motion).

## 3. Icons and logos inside an app UI

1. Pair icons with a visible text label; never hide the label behind hover; only a few icons (home, print, search) are universal. Source: [NN/g, Icon Usability](https://www.nngroup.com/articles/icon-usability/).
2. If an icon takes more than 5 seconds to invent, use words. Same source.
3. Icon-only buttons need an `aria-label`; decorative icons get `aria-hidden`. Source: [Vercel guidelines](https://vercel.com/design/guidelines).
4. One stroke weight across the set, matched to the text: a thin icon may need a bolder stroke beside medium-weight text. Lucide uses a 24 px canvas, 2 px stroke, 1 px safe padding, round joins and caps, 2 px minimum gaps. Sources: Vercel guidelines; [Lucide icon design guide](https://lucide.dev/guide/design/icon-design-guide).
5. Align icons by eye, not geometry: use slightly less padding on the icon side of a button, and fix odd shapes inside the SVG rather than with margins. Source: Jakub Krehel (link above).
6. When an icon appears contextually (for example a check on a valid field), animate opacity, scale and blur together. Same source.
7. Positive validation marks (check or green) are useful but use them sparingly; pair error colour with an icon left of the message for colour-blind users. Sources: Baymard and NN/g error articles (links above).
8. Favicon set: `favicon.ico` 32x32, a square `icon.svg` with a `prefers-color-scheme` style block, `apple-touch-icon.png` 180x180 (logo about 140x140 inside), manifest PNGs 192 and 512 plus a maskable 512 with the logo in the central 409x409. Source: [Evil Martians, How to favicon](https://evilmartians.com/chronicles/how-to-favicon-in-2021-six-files-that-fit-most-needs), Andrey Sitnik.

## Could not read

- X/Twitter and Instagram posts by Emil Kowalski, Rauno Freiberg, Jakub Krehel, Steve Schoger, Adam Wathan and Paco Coursey. None were reachable; articles and repos by the same authors stand in.
- Refactoring UI (the icon-sizing rules): not online in readable form; search found no quotable page.
- Apple HIG app icons and Material 3 easing/duration pages: render by JavaScript and returned only the page title.
- Luke Wroblewski's lukew.com resource page: only a book advert, no rules.
- NN/g logo placement and testimonials/social-proof pages: 404. No source on social proof or logo size was read.
- The Smashing 2018 contact-form article was seen only in search snippets and is not used.
