# LedgerFlow Project Vision

- **Status**: `Approved` (2026-12-27)
- **Baseline Commit**: `767eda8`
- **Target Project**: `exercises/01-expense-tracker`

---

## 1. Purpose & Problem Statement

LedgerFlow is a lightweight, privacy-first, client-side personal expense tracker built with Next.js 14 (App Router), React 18, TypeScript 5 (strict), and Tailwind CSS 3. It allows individuals to record, inspect, analyze, and export personal USD expenses directly in their browser with zero backend servers, accounts, or external data transmission.

## 2. Target Users & Stakeholders

- **Primary Users**: Individuals managing personal day-to-day expenses locally in a desktop or mobile browser who value instant responsiveness, clarity, and strict data privacy.
- **Maintainers / Reviewers**: Engineers evolving LedgerFlow incrementally while preserving zero-dependency simplicity, strict typing, accessibility, and reliable local storage.

## 3. Scope: Implemented vs. Planned Behavior

### Confirmed Implemented Behavior
- Expense CRUD across 6 closed categories (`Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, `Other`) with UTC calendar validation (`2000..2100` on form input; `1900..2100` on storage load) and cent-accurate USD rounding (`(0, 1_000_000]`).
- Atomic `localStorage` persistence under `"expense-tracker:v1:expenses"` with schema normalization, malformed-record recovery warnings, first-visit 15-item sample seeding, and cross-tab `StorageEvent` synchronization.
- Overview dashboard (4 KPI cards, Monthly Category Budgets card, 6-month trend bar chart, interactive category donut), filterable/sortable Transactions view, and shared modal accessibility (`useModalAccessibility`).
- Monthly Category Budgets (`src/lib/budgets.ts`, `src/hooks/useBudgets.ts`, `src/components/budgets/`) stored under `"expense-tracker:v1:budgets"` with per-category limits, `ok`/`warning`/`exceeded` progress indicators, and click-to-filter category rows.
- Recurring Expenses & Pattern Detection (`src/lib/recurring.ts`, `src/hooks/useRecurringExpenses.ts`, `src/components/recurring/`) stored under `"expense-tracker:v1:recurring"` with 5 cadences, header due-count badge, one-click occurrence logging, and repeating-pattern detection.
- Comprehensive Analytics Dashboard (`src/lib/analytics/` + `src/components/analytics/`) with date presets, custom ranges, multi-category cross-filtering, adaptive trend charts, period comparisons, and rule-based spending insights.
- Modular Data Export (`src/lib/export/` + `src/components/export/`) supporting RFC 4180 CSV with CWE-1236 formula neutralization, JSON `schemaVersion: "1.0"`, and dependency-free multi-page PDF 1.4.
- Smart Expense Categorization MVP (`04-ml-expense-categorization`): A zero-dependency, 100% client-side, suggest-only 2-tier categorization assistant derived exclusively from current eligible `Expense[]` records, delivering immediate cold-start utility, 1-shot personal merchant recall, smooth personalization, and mathematically exact unlearning.

### Explicit Project Non-Goals
- Backend servers, external databases, cloud sync, authentication, or telemetry/analytics beacons.
- Heavyweight runtime dependencies (charting libraries, PDF libraries, client-side neural/WASM ML runtimes, or cloud LLM APIs).
- Expanding or making the 6-category taxonomy user-editable without an explicit contract revision.
- Silent auto-mutation of user financial data.

## 4. Objectives & Constraints

### Functional Objectives
- Fast, intuitive daily expense capture with reliable validation and immediate visual feedback.
- Accurate, cent-consistent financial summaries across Overview, Analytics, and Export views.
- Non-intrusive, explainable category suggestions that preserve full user control.

### Non-Functional Objectives
- **Privacy & Local-Only Execution**: Zero outbound network calls; financial data remains strictly on-device.
- **Reliability & Data Integrity**: Atomic persistence, safe error handling, exact unlearning on deletion, and deterministic pure domain logic.
- **Accessibility**: Keyboard-navigable dialogs (`Escape`, `Tab` trap, focus restoration), semantic buttons, non-shifting UI targets, and polite screen-reader announcements.
- **Lean Footprint**: Minimal runtime dependencies (`next`, `react`, `react-dom`, `lucide-react`) and strict TypeScript (`strict: true`).

### Technical Constraints
- Node native test runner (`node:test`, `node:assert/strict`) via `tests/register-paths.mjs` (zero test-framework dependencies).
- Next.js 14.2.18 App Router SPA shell (`src/app/page.tsx`, `"use client"`), SSR-safe browser API guards (`typeof window === "undefined"`).
- Baseline security headers in `next.config.mjs`.

## 5. Success Criteria

- All 132 automated tests across 7 suites (core, budgets, recurring, export, analytics, categorization, integration) pass with zero regressions.
- `npm run typecheck`, `npm run lint`, and `npm run build` pass with zero errors.
- Shared data, storage, export, analytics, and modal accessibility contracts remain backward-compatible.
- Documentation (`README.md`, `docs/dev/`, `docs/user/`) accurately reflects verified behavior.
