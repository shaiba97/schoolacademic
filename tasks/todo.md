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
- [x] Step 4 (remaining): needed-documents checklist (birth certificate, previous report card, transfer certificate, medical record, passport photo) in the Review step; multi-guardian support ("Add guardian" button + extra guardian entries saved via POST /students/:id/guardians/new after admission); enriched success preview (student ID + ID-as-password note).
- [x] Step 5 (print designs): ID card front/back (`components/print/id-card-print.tsx`); transfer certificate (`components/print/transfer-certificate-print.tsx`); bonafide certificate (`components/print/bonafide-print.tsx`); dismissal notice (`components/print/dismissal-notice-print.tsx`). All use §1 tokens, level-based palettes, and RGB/CMYK toggle.
- [x] Step 5 (print wiring): created `components/print/print-preview-dialog.tsx` reusable dialog (RGB/CMYK toggle, Print/Download); wired into student row actions (Print ID card, Issue bonafide, Issue transfer certificate, Issue dismissal notice); added bulk Print ID cards button with dialog for selected students.
- [x] Step 5 (student details): added Issued documents and Fees status tabs to student detail page.
- [x] Step 5 (import wizard): created CSV import wizard at /students/import with upload, column mapping, validation, preview, and batch import.

## Step 6 — Page 10-12 Academic grades overview + setup wizards, Grade details, Class details
- [x] Grades overview page at `/academics/grades` with derived grade rows (class/student/capacity counts) from the class list.
- [x] Grade details at `/academics/grades/[level]/[grade]` with Classes, Subjects, Teachers tabs.
- [x] Class details at `/academics/grades/[level]/[grade]/[id]` with Profile, Subjects, Timetable, Students, Teachers tabs.
- [x] Three setup wizards: Subjects (catalogue CRUD), Classes (via ClassForm in grade context), Timetable (week grid editor).
- [x] Class form with level/grade/track/gender/className/capacity validation.
- [x] Grade-level subject assignment and teacher assignment tabs.
- [x] Check: `npx tsc --noEmit` passes.

## Phase 4 — Pages 13-16 Exams
- [x] Page 13 Exams list (`components/exams/exam-wizard-view.tsx`) — rewritten as a table (exam name, grade, classes, subjects, start/end date, status, students, rooms, View/Edit actions), empty state, quick-wizard links, loading skeletons, error banner.
- [x] Page 14 Create exam (`components/exams/create-exam-form.tsx`) — converted to a 5-step Stepper (Details → Subjects → Timetable → Students & Rooms → Review), added exam type selector (Regular/Backlog, secondary-only Backlog), Review summary.
- [x] Page 15 Exam details (`components/examinations/exam-detail-client.tsx`) — added Students tab (seat/room), Timetable tab (slot list), metadata grid (classes/subjects/totals), kept Subjects and Rooms tabs.
- [x] Page 16 Hall ticket A4 (`components/print/hall-ticket-print.tsx`) — printable A4 hall ticket with exam/room/student details, subjects schedule table, instructions, signatures, stamp, QR placeholder; wired into hall-tickets-client.
- [x] Check: `npx tsc --noEmit` passes.
- [x] Check: `npm run build` passes.

## Step 8 — Pages 17-21 Teachers, Departments, Documents, Settings
- [x] Teachers page at `/teachers` with live API data and department filtering.
- [x] Departments page at `/departments` with live API data.
- [x] Documents pages at `/documents/certificates` and `/documents/academic`.
- [x] Settings page at `/settings` with document colour palettes per level and §1 design tokens reference.
- [x] Settings nav entry added to sidebar.
- [x] Check: `npx tsc --noEmit` passes.

## Phase 6 — Finish
- [x] RTL fixes in graduations-client.tsx and admission-personal-step.tsx (text-left→text-start, ml-2→ms-2, pr-10→pe-10, right-2→end-2).
- [x] RTL fixes in students/admissions/page.tsx (text-left→text-start, pr-10→pe-10, right-2→end-2, ml-2→ms-2).
- [x] Full check: `npx tsc --noEmit` passes.
- [x] Full check: `npm run build` passes.
- [ ] `npm run lint` reports pre-existing errors (36) in mock/hooks.ts and api files; not introduced by this work.

