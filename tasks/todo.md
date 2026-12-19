# Academic Affairs Portal — Checklist

Owner: Buffy. Update after each major step.

## Step 0 — Skills (illustrated)
- [x] `planning-and-task-breakdown` — turn the 21-page brief into ordered phases.
- [x] `incremental-implementation` — one vertical slice per step, verify and commit per slice.
- [x] `shadcn` — reuse the installed Base UI primitives; no custom reinvented controls.
- [x] `frontend-ui-engineering` — accessible, responsive, stateful UI (loading/empty/error).
- [x] `frontend-design` — follow the §1 design system; no generic AI defaults.
- [x] `vercel-react-best-practices` — Next 16 / React 19 performance rules.
- [ ] `browser-testing-with-devtools` — load for visual verification when a test login is available.
- [ ] `web-design-guidelines` — load for the UI audit pass in Phase 6.
- [ ] `documentation-and-adrs` — record decisions in `DECISIONS.md` each step.

## Step 1 — Audit and plan
- [x] Route inventory and gaps recorded in `tasks/plan.md`.
- [x] Baseline `npx tsc --noEmit` passes.

## Step 2 — Foundation and shell
- [x] §1 tokens in `app/globals.css` (palette, 4px radius, success/error/warning).
- [x] Fonts: IBM Plex Sans, Inter, IBM Plex Sans Arabic.
- [x] 38px default Button / Input / NativeSelect.
- [x] Shell: sidebar + top bar (breadcrumb, global search, language toggle, notifications, user menu).
- [x] Check: `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Step 3 — Page 1 Students list
- [x] Filters (search, level, grade, class, status, enrollment type) wired to the API.
- [x] Table: photo, student ID, full name, level, grade, class, enrollment type badge, status badge, guardian name+phone, row actions.
- [x] Business-rule banner.
- [x] Print list (A4 PDF) with a print sheet.
- [x] Pagination and selection checkboxes.
- [ ] Deferred to Step 5: row actions Print ID card / Issue bonafide / Issue transfer certificate / Issue dismissal notice; bulk Print ID cards; Import from Excel entry.
- [x] Admission A4 print designs (Page 3): 4 variants (fresh/transfer/repeating/promoted) with RGB/CMYK toggle wired into the admission dialog.
- [x] Step 4 (partial): admission type selector, email contact field, portal access panel, success screen with print/view/new-admission actions.
