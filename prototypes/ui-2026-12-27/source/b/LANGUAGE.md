# Workbench

Turnout as a fast desktop tool. Keep the list visible while someone works on the selected record. Give the primary action the strongest blue. Use few borders beyond the rules between rows. No card grids, hero panels, decorative illustrations, nested cards or large empty margins.

**Shape.** Soft rectangles: 10px on anything you press or type in, 14px behind the selected row, 22px on the detail pane, full round on counts, tags and gauges. No square corners and no pills for buttons (that is C and D).

## Where to work

- Add only your routes to your file’s exported `pages` object. The index already spreads it. Leave the six lead routes, shell and shared files alone.
- `volunteer.tsx` owns /activities/:id, /shifts, /hours, /certificate and /profile. Honor /hours?shift=ID.
- `admin.tsx` owns /admin/activities/new, /admin/activities/:id, /admin/volunteers/:id, /admin/reports, /admin/certificates/:code, /admin/outbox, /admin/audit and /admin/settings.
- `other.tsx` owns /login, /signup, /welcome, /notifications, /help and /account. Only the first three are outside Shell. Give those a navy brand strip with BrandMark and a two-column workspace with a compact form and relevant context.
- Use Tailwind plus existing classes. If you need CSS, import your own file with each selector scoped under `html[data-proto="b"]` and unique to your routes.

## Pattern

Read `ui.tsx` and Directory in `people.tsx`. Shell supplies the top nav, Ctrl+K, account commands, footer and a main element with height already constrained. Desk fills it. At 960 the left side has about 625px and the right has 335px including padding. Scroll each side independently. The switcher covers bottom center.

```tsx
<Desk title="My shifts" count={rows.length} actions={action}
  detail={active ? <Details key={active.id} /> : null}>
  <div className="wb-bar"><Find value={q} set={setQ} label="Search shifts" /></div>
  <Columns cols={cols}><span>Shift</span><span>Starts</span></Columns>
  <div className="wb-scroll">
    {rows.map(a => <Row key={a.id} cols={cols} active={a.id === active?.id} select={() => setId(a.id)}>
      <Item title={a.title} sub={a.location}><Mark type={a.type}/></Item>
      <When stamp={a.startAt}/>
    </Row>)}
  </div>
</Desk>
```

- Use `minmax(0,1fr) 110px` or similar for cols. Default to the first filtered row. Row supports arrows, J/K and Enter. Keep links and buttons in detail, never inside Row. Use Empty when nothing matches. Find has the / shortcut.
- Detail is already padded. Start with the h2, then a wb-kicker under it (type mark or person), wb-facts with icon paragraphs, then wb-actions and Section title/extra. Use wb-line for a horizontal group. Omit detail for a full-width page, with the body inside `wb-scroll px-[var(--wb-pad)]`.
- Reuse Item, Person, Mark, Gauge and Section from ui. When, ShiftDetail, Fill, Team and Suggestions come from shifts. Team and Suggestions are admin only. Read real data, reuse API validation and existing forms where helpful.
- Allo 14px body, wb-caption for helper text, wb-copy for paragraphs. Use wb-form for labeled fields, wb-field on controls, wb-btn for secondary actions, wb-btn wb-primary for the main one, wb-link for text actions. Use existing color tokens in dark and light. Include words with statuses.
- No fake data. Keep names private from volunteers. Use the brief’s checks and temp data only. If Electron fails to launch in T3, clear ELECTRON_RUN_AS_NODE for the shoot process.
