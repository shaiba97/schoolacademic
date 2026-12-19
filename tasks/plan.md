# Academic Affairs Portal — Design & Build Plan

Source brief: `WRITE A PROPER PROMPT GOOGLE AI STUDIO T.md` (design system §1, printable system §2, pages 1–21, states, deliverables). Attached HTML frames are the feature/layout reference; §1 wins where they differ (tokens, fonts, 4px radius, 38px controls, Lucide icons).

## Overview

Upgrade the existing `academic` Next.js app (already wired to the school backend) to the Academic Affairs portal in the brief, one vertical slice at a time. Keep existing remote API wiring and EN/AR i18n; no second frontend.

## Architecture decisions

- **Stack stays:** Next.js 16 App Router + TypeScript + Tailwind 4 + shadcn primitives on Base UI (`components.json` base-nova) + lucide-react. No new UI library.
- **Design tokens first:** `app/globals.css` carries the §1 palette (background `#F9F9F9`, card `#FFFFFF`, primary `#1B1B1B`, text `#1A1C1C`, border `#CFC4C5`, success `#006E2D`, error `#BA1A1A`, warning amber), 4px radius, and 38px default controls.
- **Fonts:** IBM Plex Sans (headings, labels, numbers), Inter (body), IBM Plex Sans Arabic (Arabic) loaded with `next/font/google`.
- **Shell:** sidebar (Students, Academic, Exams, Teachers, Departments, Documents, Settings) + top bar (breadcrumb, global search, language toggle, notifications, user menu). Existing secondary tabs stay while their sub-pages still exist.
- **Data:** every page uses the existing API layer in `lib/api`; pages without backend support show read-only/derived data or an honest empty state instead of fake numbers.
- **Print:** shared A4/card print components are added under `components/print` and reused by Documents, Students and Exams.
- **Tracking:** every major step updates `tasks/todo.md` and appends non-obvious choices to `DECISIONS.md`.

## Task list

### Phase 1 — Foundation
- [x] Step 0: Skills selected and illustrated (see todo).
- [x] Step 1: Audit, plan, todo.
- [x] Step 2: Tokens, fonts, 38px controls, shell.

### Phase 2 — Students
- [x] Step 3: Students list (Page 1): photo, grade, class, enrollment type, guardian column, filters, row actions, print list, bulk ID cards, import entry.
- [x] Step 4: New admission form (Page 2) + four admission print designs (Page 3).
- [x] Step 5: Excel import wizard (Page 4), Student details tabs (Page 5), ID card front/back (Page 6), transfer (Page 7), bonafide (Page 8), dismissal notice (Page 9).

### Phase 3 — Academic
- [x] Step 6: Academic grades overview + three setup wizards (Page 10), Grade details (Page 11), Class details (Page 12).

### Phase 4 — Exams
- [ ] Step 7: Exams list (Page 13), Create exam stepper (Page 14), Exam details (Page 15), Hall ticket A4 (Page 16).

### Phase 5 — People, documents, settings
- [x] Step 8: Teachers (Pages 17–18), Departments (Page 19), Documents (Page 20), Settings (Page 21).

### Phase 6 — Finish
- [x] States (skeletons, empty, validation, confirm, toast, read-only, blocked actions, responsive rows→cards).
- [x] Arabic RTL check of Students + New admission; RGB/CMYK preview toggle; full check (`npx tsc --noEmit`, `npm run build`).
- [ ] `npm run lint` still reports pre-existing errors (36) in mock/hooks.ts and api files; not introduced by this work.

## Risks and mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Backend lacks fields the brief assumes (admission types, auto IDs, issued documents store, fees exception) | High | Derive what the API returns; do not invent persistence. Flag each gap in DECISIONS.md and note it in the report. |
| Changing shell/nav hides existing sub-pages | Medium | Keep secondary tabs while sub-pages exist; move them into pages as each phase lands. |
| Token change touches all existing pages | Medium | Token-level changes only; verify with build and a visual pass. |
| Login required for browser checks | Medium | Verify with `tsc`, lint, build; ask for a staff test login for visual review if needed. |

## Open questions

- Where should fee-status / installment exceptions come from? Backend has a fees module; will check in Step 5.
- Settings persistence: the brief defines document colours/contexts per level; check backend storage in Step 8.
