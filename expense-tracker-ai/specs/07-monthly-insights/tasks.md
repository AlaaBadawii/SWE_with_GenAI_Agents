# Implementation Plan & Tasks: `07-monthly-insights`

- **Feature ID**: `07-monthly-insights`
- **Revision**: `1.1`
- **Status**: `Verified` (2026-12-29, explicit human Gate 3 acceptance)

> Implementation MUST NOT begin until this specification is explicitly marked `Approved` in [`./README.md`](./README.md) per [`../sdd-protocol.md`](../sdd-protocol.md).

---

## 1. Exact File Footprint

### New Production Files (3)
1. `src/types/monthlyInsights.ts` — Domain interfaces (`CTR-01`)
2. `src/lib/monthlyInsights.ts` — Pure cent-exact monthly insights & budget streak engine (`CTR-02`)
3. `src/components/insights/MonthlyInsights.tsx` — `MonthlyInsights` React component (`CTR-03`)

### New Test Files (1)
1. `tests/monthly-insights.test.ts` — Unit & edge-case tests for `computeMonthlyInsights` and `getDaysInMonthUTC`

### Minimally Modified Existing Files (4)
1. `src/components/Header.tsx` — Extend `ActiveTab` with `"insights"` and add desktop/mobile tab buttons (`CTR-04`)
2. `src/app/page.tsx` — Render `<MonthlyInsights />` on `activeTab === "insights"` and wire callbacks (`CTR-04`)
3. `package.json` — Add `test:insights` script and include it in `test` (`CTR-05`)
4. `tests/integration.test.ts` — Add cross-module parity tests verifying `computeMonthlyInsights` matches `computeMonthlyBudgetSummary` and preserves input immutability

### Documentation Files to Update During Verification
1. `README.md` — Mention the new `Insights` (`MonthlyInsights`) tab/feature
2. `docs/dev/architecture.md` — Document `src/types/monthlyInsights.ts`, `src/lib/monthlyInsights.ts`, `src/components/insights/MonthlyInsights.tsx`, and 5-tab navigation shell
3. `docs/user/getting-started.md` — Add user guidance for the Monthly Insights tab and Budget Streak metric

---

## 2. Phased Implementation Task Breakdown (`TASK-01` – `TASK-08`)

### Phase 0 — Approval & Baseline Gate
- **TASK-01 — Verify Approved Spec & Clean Baseline**:
  - Confirm `specs/07-monthly-insights/README.md` status is `Approved` with explicit human approval recorded.
  - Verify active Git branch is `exercise/multimodal-prompting` (historically isolated during development; superseded by explicit human Gate 3 approval on 2026-12-29 authorizing fast-forward integration into `main`) and confirm verified baselines (`e54342bd0f3af0f7697abb33634bc8f17d95fb9e` / `60f80eef95501ff4ba6618c930285b08480562ea`).
  - Run full baseline verification including production build: `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`.

### Phase 1 — Domain Types & Pure Engine
- **TASK-02 — Define Types (`src/types/monthlyInsights.ts`)**:
  - Implement `BudgetStreakStatus`, `MonthlyInsightCategoryItem`, `MonthlyBudgetStreak`, and `MonthlyInsightsData` strictly per `CTR-01`.
- **TASK-03 — Implement Pure Insights Engine (`src/lib/monthlyInsights.ts`)**:
  - Implement `getDaysInMonthUTC` and `computeMonthlyInsights` per `FR-01`–`FR-04`, `NFR-02`, `NFR-05`, and `CTR-02`:
    - Clock-free `referenceDate` validation (zero `new Date()` / `getTodayLocalISO()` calls) returning the canonical deterministic empty `MonthlyInsightsData` sentinel on invalid input; UTC calendar arithmetic; cent-exact category aggregation via `Map` (filtering `toCents(amount) > 0`); deterministic sorting and Top 3 slicing.
    - Budget validation matching `src/lib/budgets.ts`, integer cross-multiplication daily budget check (`daySpentCents * daysInMonth <= totalBudgetCents`), backward streak walk from `referenceDate` down to day `1`, `lastExceededDate`, and clamped `progressPercentage`.

### Phase 2 — UI Component & Navigation Integration
- **TASK-04 — Implement `MonthlyInsights` Component (`src/components/insights/MonthlyInsights.tsx`)**:
  - Implement `CTR-03`, `FR-02`, `FR-03`, `FR-05`, `FR-07`:
    - Resolve `effectiveReferenceDate` at the UI boundary (`isValidIsoCalendarDate(referenceDate) ? referenceDate : getTodayLocalISO()`) before memoizing `computeMonthlyInsights`.
    - `"Monthly Insights"` header with `monthLabel` and dotted/dashed divider.
    - Accessible interactive SVG Spending Donut chart: non-interactive `role="img"` only for the empty ring (`0` expenses); `role="group"` (never `role="img"`) with independently keyboard-focusable `role="button"` (`tabIndex={0}`) segments for **all** active categories (including categories outside the Top 3) exposing category name, formatted amount, and percentage share via `aria-label`, visible focus styling, `Enter`/`Space` activation, clean full-ring handling for 1 active category, and `aria-hidden="true"` visual center `"Spending"` readout synced with hover/focus.
    - Top 3 categories section with `"Top 3"` badge, vertical colored accent bars (`CATEGORY_STYLES[category].hex`), `CategoryIcon`, canonical labels, USD totals, bidirectional Donut highlight, and optional click-to-filter callback.
    - Dashed-border Budget Streak card with green numeric streak count (`1 day!` / `N days!`), rounded hatched/striped progress pill (`role="progressbar"`), daily target/today spend context, and `no-budget` / `broken` states wired to `onManageBudgets`.
- **TASK-05 — Wire Navigation & Shell (`src/components/Header.tsx`, `src/app/page.tsx`)**:
  - Update `ActiveTab` and add desktop + 5-column mobile `"Insights"` tab button (`FR-06`, `CTR-04`), ensuring zero overflow at `375 px` and clean layout at `768 px` and `1280 px`.
  - Mount `<MonthlyInsights />` in `src/app/page.tsx` passing `referenceDate={todayISO}` and existing hooks/callbacks (`FR-08`).

### Phase 3 — Automated Tests, Runtime QA, & Documentation
- **TASK-06 — Add Unit & Integration Tests (`tests/monthly-insights.test.ts`, `tests/integration.test.ts`, `package.json`)**:
  - Cover all mathematical invariants, leap-year boundaries, tie-breaking, exact daily budget cutoffs, tiny budgets, no-budget/active/broken states, future-dated same-month expenses, prior-month exclusion, clock-free invalid `referenceDate` deterministic empty sentinel, invalid expense dates / sub-cent amounts / invalid budgets, and input immutability.
  - Add cross-module parity test in `tests/integration.test.ts` verifying `computeMonthlyInsights.totalSpending === computeMonthlyBudgetSummary.totalSpentAllCategories` across valid domain datasets and zero mutation across engines.
  - Wire `test:insights` into `package.json`.
- **TASK-07 — Execute Verification Gates & Runtime Browser QA**:
  - Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` (record route size / First Load JS impact).
  - Execute the full Runtime Browser QA checklist in `verification.md`: desktop (`1280×800`), tablet (`768×1024`), and mobile (`375×812`) viewports; Donut/Top 3 hover and keyboard interactions (including non-Top-3 segments); Budget Streak states (`no-budget`, `active`, `broken`) and `BudgetSettingsModal`; expense add, edit, and delete; sample data load and clear; cross-tab `StorageEvent` synchronization; and desktop + mobile screenshots for visual comparison against `docs/multimodal-prompting/napkin-insights-mockup.png`. Explicitly record any environment limitations preventing runtime verification.
- **TASK-08 — Update Documentation & Final Diff Audit**:
  - Update `README.md`, `docs/dev/architecture.md`, and `docs/user/getting-started.md`.
  - Audit full diff confirming untouched modules (`CTR-05`), zero unrelated changes, and complete Gate 3 conformance.
