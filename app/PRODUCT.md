# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Volunteers: often high-school students who need documented community service hours. They browse shifts, sign up, log hours, and download a certificate.
- Nonprofit coordinators (admins): they create activities, approve logged hours, find volunteers with specific skills, and report on community impact.
- FBLA judges watch a live 7-minute demo of the app and then ask questions. They don't use it themselves.

## Product Purpose

Turnout helps a nonprofit recruit, schedule, and track volunteers in one place. A volunteer can find a shift that fits, sign up, and get credit for the hours. A coordinator can fill shifts and see the impact. For the competition, success means a judge watching the demo sees every part of the 2026-27 FBLA prompt working, without errors.

## Positioning

Shift matching that explains itself: each suggested shift says the strongest reason it fits (skills, availability or interests), and coordinators see how each suggested volunteer's free times, skills and interests fit. The waitlist fills open spots automatically. Every certificate has a code an admin can verify. The Help assistant answers typed questions offline.

## Operating Context

- A desktop app (Electron) for Windows and Apple Silicon Macs that runs offline on a laptop with its own SQLite database. The demo runs on battery with no projector.
- Any nonprofit sets Turnout up on first run (its name and first coordinator). Riverside Community Partners is only the example organization, loaded on request and labelled Example data, with demo accounts for both roles. It runs food bank, tutoring, environmental, animal care, senior care, health, fundraising, and event-support activities.
- Two roles with strict separation. Volunteers see only their own records and the catalog. Admins see everything.

## Capabilities and Constraints

- Profiles with skills, availability, interests, and an hour goal. Activity create/edit/cancel/delete. Sign-ups with overlap checks and an automatic waitlist. Hour logging with approve/reject. Search and filters. A coordinator home with the shifts short of people, the hours to check, and charts of approved hours. Customizable reports exported to CSV or PDF. Certificates. Sent messages (simulated email). An audit log. A one-click demo reset. Add to calendar (.ics) for a volunteer's own shifts. "Coming up" reminders created at sign-in for confirmed shifts in the next 7 days. Fill-a-shift assist: coordinators see who could take a shift with open spots, free people first, and invite them in one click. A coordinator contact volunteers can see. Volunteers added by hand. Backup and restore to a file. A 7-minute demo script is in ../docs/demo-script.md.
- The FBLA rating sheet rewards: UX rationale, the user journey, and accessibility features; an interactive help menu with an intelligent Q&A; input validation of both format and meaning; customizable reports; no spelling or navigation errors.
- Window minimum size is 960x640; it's designed at 1280x800.

## Brand Commitments

- Name: Turnout (renamed from ServeHub on 2026-11-25; the demo accounts keep their @servehub.test addresses). The look is described in DESIGN.md. The first mockups are in Figma (file tJfyvE4fPnORzU8PZv0IHr), listed in ../docs/design/figma.md; the app no longer looks like them.
- Voice: plain, short, friendly. No jargon. Errors say what to do next.

## Evidence on Hand

- The demo data is made up (src/main/db/seed.ts). There are no real testimonials, partners, or usage numbers, so none should be shown or invented.

## Product Principles

1. Every rule the prompt asks for is visible in the UI, with a clear message when it blocks something.
2. Show why: match reasons, waitlist position, rejection reasons, and the shift length behind each hour limit.
3. A judge should be able to follow any screen in seconds: one main action per screen, with familiar app patterns.
4. Never lose data. Prefer cancelling to deleting, and show a friendly error page instead of crashing.

## Accessibility & Inclusion

- WCAG 2.2 AA: text contrast of 4.5:1, visible focus rings, a label on every input, full keyboard use, and no meaning carried by color alone.
- Respect reduced motion.
