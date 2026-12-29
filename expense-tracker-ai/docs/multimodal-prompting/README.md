# Multimodal Prompting Experiment: Napkin Sketch to Production Feature (`07-monthly-insights`)

This case study documents an end-to-end multimodal engineering exercise in **LedgerFlow** (`expense-tracker-ai`): translating a hand-drawn napkin mockup into a production-ready, accessible, tested **Monthly Insights** feature (`07-monthly-insights`) under LedgerFlow's existing Spec-Driven Development (SDD) governance.

---

## 1. Exercise Objective

Evaluate how an AI coding agent handles a **minimal multimodal prompt paired with a hand-drawn UI sketch** inside a mature repository with established architecture, shared contracts, and SDD review gates—specifically observing:

- How visual intent is extracted from an informal sketch without over-literal skeuomorphism.
- How repository governance (`AGENTS.md`, [`specs/sdd-protocol.md`](../../specs/sdd-protocol.md), [`specs/review-gates.md`](../../specs/review-gates.md)) shapes specification, clarification, and verification behavior.
- Where human review gates and runtime browser verification catch defects that static analysis and unit tests alone do not.

---

## 2. Original Napkin Mockup & Minimal Prompt

- **Reference Image**: [`napkin-insights-mockup.png`](./napkin-insights-mockup.png)
- **Verified SHA-256**: `45664fd1fe0da0a5975a16df58838b54d5c0a76aa5efc885f4cb636d4d4ec9ab`
- **Preparation Baseline**: `60f80eef95501ff4ba6618c930285b08480562ea` on `exercise/multimodal-prompting` (branched from application baseline `e54342bd0f3af0f7697abb33634bc8f17d95fb9e` on `main`).
- **Prompt Style**: A minimal multimodal request asking to build a **Monthly Insights** component from the attached napkin sketch, deliberately leaving business rules (such as how **Budget Streak** is calculated), navigation placement, and visual styling fidelity underspecified.

![Original Napkin Insights Mockup](./napkin-insights-mockup.png)

---

## 3. Visual Interpretation & Confirmed Product Decisions

Inspecting the napkin mockup established a clear three-part vertical visual hierarchy:

1. **Header**: Centered `"Monthly Insights"` title with a dotted/dashed horizontal divider.
2. **Spending Donut Chart**: Centered multi-slice ring with a `"Spending"` center callout.
3. **Top 3 Categories**: Ranked list (`Food`, `Transport`, `Entertainment` in the sketch) with prominent left vertical colored accent bars, category icons, and dollar totals.
4. **Budget Streak Card**: Dashed-border bottom container displaying `"Budget Streak"`, a prominent green day counter (`12 days!`), and a rounded hatched progress pill.

Before writing code, four material ambiguities were resolved with the human reviewer (2026-12-29):

| Decision Area | Confirmed Choice |
| :--- | :--- |
| **Workflow** | Author and review a formal SDD specification (`07-monthly-insights`) before implementation. |
| **Budget Streak Business Rule** | Count consecutive days in the current calendar month (backward from today down to day `1`) where total daily spending stayed at or below the prorated daily budget (`totalMonthlyBudget / daysInMonth`); prompt to configure monthly budgets when none exist. |
| **Navigation Placement** | Integrate as a dedicated 5th primary tab (`Insights`) in `Header.tsx` and `HomePage` (`src/app/page.tsx`) rather than creating a separate App Router route. |
| **Visual Styling** | Style cleanly in LedgerFlow's existing Tailwind CSS / Lucide design system while preserving the mockup's vertical flow, vertical colored accent bars, dashed Budget Streak container, and rounded hatched progress pill (no hand-drawn fonts or paper textures). |

---

## 4. Influence of Existing SDD Governance

Because `expense-tracker-ai` had an active SDD protocol ([`specs/sdd-protocol.md`](../../specs/sdd-protocol.md)), the agent did **not** jump straight from the sketch into ad-hoc UI edits:

- It respected Gate 1 (specification approval before coding), isolating domain contracts (`CTR-01`–`CTR-05`), functional/non-functional requirements (`FR-01`–`FR-08`, `NFR-01`–`NFR-06`), task boundaries (`TASK-01`–`TASK-08`), and measurable acceptance criteria (`AC-1`–`AC-9`) under [`specs/07-monthly-insights/`](../../specs/07-monthly-insights/README.md).
- It preserved all existing shared contracts (`Expense`, `CategoryBudgetMap`, `localStorage` schemas) and kept zero new runtime dependencies.

---

## 5. Gate 1 Specification Review (`Rev 1.0` -> `Rev 1.1`)

Human Gate 1 review of **Revision 1.0** issued a **Conditional GO**, surfacing four concrete specification findings that were resolved in **Revision 1.1**:

| Finding | Issue in Revision 1.0 | Resolution in Revision 1.1 |
| :--- | :--- | :--- |
| **F-01 — Domain Purity & Determinism** | `FR-01` fell back to `getTodayLocalISO()` on an invalid `referenceDate`, introducing an implicit system-clock dependency that contradicted `NFR-02` and `CTR-02`. | Made `computeMonthlyInsights` strictly clock-free (zero `new Date()` / `getTodayLocalISO()` calls), returning a deterministic empty `MonthlyInsightsData` sentinel on invalid `referenceDate` without throwing or producing `NaN`. Moved local-date fallback to the UI boundary (`page.tsx` / `MonthlyInsights.tsx`). |
| **F-02 — Chart Accessibility** | Exposing the interactive Donut `<svg>` as `role="img"` conflicted with ARIA presentational-children rules when segments are keyboard-focusable. | Restricted `role="img"` strictly to the non-interactive empty-state SVG (`0` categories). Active charts use `role="group"` with independently keyboard-focusable `role="button"` (`tabIndex={0}`) segments for **all** active categories (including non-Top-3 categories), exposing category name, formatted amount, and percentage share via `aria-label`, with `Enter`/`Space` filtering and `aria-hidden="true"` on the visual center readout. |
| **F-03 — Verified Git Metadata** | Spec metadata lacked verified branch/baseline SHAs and mockup digest. | Recorded verified branch `exercise/multimodal-prompting`, application baseline `e54342bd0f3af0f7697abb33634bc8f17d95fb9e`, preparation baseline `60f80eef95501ff4ba6618c930285b08480562ea`, and reference mockup SHA-256. |
| **F-04 — Verification Completeness & Monetary Parity** | Runtime QA omitted tablet `768 px`, full CRUD, sample load/clear, cross-tab sync, keyboard chart checks, mockup screenshots, and baseline `npm run build`. | Verified identical `Math.round((amount + Number.EPSILON) * 100)` rounding and `(0, 1_000_000]` bounds across `validation.ts`, `storage.ts`, `useExpenses.ts`, and `budgets.ts`; added `toCents(amount) > 0` filtering, baseline `npm run build`, full runtime QA checklist, and explicit unverified-item limitation rules. |

Revision 1.1 received explicit human Gate 1 approval on 2026-12-29.

---

## 6. Implementation Architecture & Integration Decisions

The feature followed the exact approved file footprint without modifying any untouched existing domain modules (`CTR-05`):

- **Domain Types** ([`src/types/monthlyInsights.ts`](../../src/types/monthlyInsights.ts)): `BudgetStreakStatus`, `MonthlyInsightCategoryItem`, `MonthlyBudgetStreak`, `MonthlyInsightsData`.
- **Pure Clock-Free Engine** ([`src/lib/monthlyInsights.ts`](../../src/lib/monthlyInsights.ts)):
  - `getDaysInMonthUTC(year, month)` for leap-year-safe calendar length (`28`–`31`, `0` on invalid input).
  - `computeMonthlyInsights(expenses, budgets, referenceDate)` with `daysInMonth <= 0` division-by-zero guards, `Map`-based aggregations, deterministic sorting (`total DESC`, `count DESC`, canonical `EXPENSE_CATEGORIES` index `ASC`), exact integer cross-multiplication (`daySpentCents * daysInMonth <= totalBudgetCents`), and `safeDailyTarget = Math.floor(totalBudgetCents / daysInMonth) / 100`.
- **UI Component** ([`src/components/insights/MonthlyInsights.tsx`](../../src/components/insights/MonthlyInsights.tsx)):
  - Resolves `effectiveReferenceDate` at the UI boundary and memoizes `computeMonthlyInsights`.
  - Handles single-category full rings cleanly (no dash seam gap), bidirectional Donut/Top 3 hover & focus sync, and `no-budget` / `active` / `broken` streak cards wired to `BudgetSettingsModal`.
- **Navigation Seams** ([`src/components/Header.tsx`](../../src/components/Header.tsx), [`src/app/page.tsx`](../../src/app/page.tsx)):
  - Extended `ActiveTab` with `"insights"`, mounted `<MonthlyInsights />` in `HomePage`, and wired category click/keyboard drill-down to filter `Expenses`.
- **Zero New Dependencies & Zero New Storage Keys**: All data derives statelessly from `expense-tracker:v1:expenses` and `expense-tracker:v1:budgets`.

---

## 7. Verification Evidence

### Automated Test Results (`132` Baseline -> `147` Final)

| Suite | Baseline | Final | Delta |
| :--- | :---: | :---: | :---: |
| `test:core` | 26 / 26 PASS | 26 / 26 PASS | 0 |
| `test:budgets` | 14 / 14 PASS | 14 / 14 PASS | 0 |
| `test:recurring` | 13 / 13 PASS | 13 / 13 PASS | 0 |
| `test:export` | 24 / 24 PASS | 24 / 24 PASS | 0 |
| `test:analytics` | 24 / 24 PASS | 24 / 24 PASS | 0 |
| `test:categorization` | 20 / 20 PASS | 20 / 20 PASS | 0 |
| `test:insights` ([`tests/monthly-insights.test.ts`](../../tests/monthly-insights.test.ts)) | — | 14 / 14 PASS | +14 |
| `test:integration` ([`tests/integration.test.ts`](../../tests/integration.test.ts)) | 11 / 11 PASS | 12 / 12 PASS | +1 |
| **Total** | **132 / 132 PASS** | **147 / 147 PASS** | **+15** |

- `npm run typecheck`: **0 errors**
- `npm run lint`: **0 warnings / 0 errors**
- `npm run build`: **Clean production build** (`4/4` static pages)

### Bundle Size Impact

| Metric | Baseline (`60f80ee`) | Final | Delta |
| :--- | :---: | :---: | :---: |
| Route `/` Size | `57.6 kB` | `61.7 kB` | `+4.1 kB` |
| Route `/` First Load JS | `145 kB` | `149 kB` | `+4.0 kB` |
| First Load JS shared by all | `87.1 kB` | `87.1 kB` | `0 kB` |

### Runtime Browser QA & the `71px` Tablet Overflow Catch

Executing the full Runtime Browser QA checklist against the production build (`http://localhost:3000`, `0` console errors) caught a real responsive layout defect that passed all unit tests, TypeScript checks, ESLint, and `next build`:

- **Defect Discovered**: At the `768×1024` tablet viewport, `Header.tsx` switched the 5-tab navigation into single-row desktop mode at `md:flex` (`768 px`), causing `71.06 px` of horizontal overflow (`maxRight = 839.06 px > 768 px`) and clipping the `Add Expense` button.
- **Resolution**: Changed the desktop navigation breakpoint in [`src/components/Header.tsx`](../../src/components/Header.tsx) from `md:flex` to `lg:flex` (`1024 px`) and the 5-column secondary tab bar from `md:hidden` to `lg:hidden`. Re-verification confirmed `0px` horizontal overflow across desktop (`1280×800`), tablet (`768×1024`), and mobile (`375×812`).
- **Additional Runtime Checks Passed**: Empty state & `BudgetSettingsModal` (`Escape` close), sample data load/clear, full expense add/edit/delete live sync, real two-tab `StorageEvent` synchronization, and keyboard `Tab`/`Enter` accessibility across all 5 active Donut segments (including 4th-ranked `Shopping` and 5th-ranked `Entertainment` outside Top 3).

---

## 8. Verified Implementation Screenshots & Human Visual Acceptance

Following automated and browser verification, the human reviewer manually tested the live Monthly Insights tab and formally accepted its visual appearance and functionality at Gate 3 (2026-12-29).

The two host-verified desktop (`1280×800`) viewport captures preserved from runtime QA show the complete vertical card:

### Spending Donut Chart & Top 3 Header (`1280×800`)
![Implemented Monthly Insights Desktop Top — Donut Chart and Top 3](./monthly-insights-desktop-donut.png)

### Top 3 Accent Bars & Dashed Budget Streak Card (`1280×800`)
![Implemented Monthly Insights Desktop Bottom — Top 3 and Budget Streak](./monthly-insights-desktop-streak.png)

> **Evidence Note**: Tablet (`768×1024`) and mobile (`375×812`) layouts were verified live during runtime browser QA (`0px` horizontal overflow confirmed on both viewports), and their ephemeral browser-sandbox captures were automatically cleaned up on subagent turn exit. Only the two durable, host-verified desktop captures above are embedded in this report.

---

## 9. Outcome Attribution: What Drove Each Result?

| Outcome | Primary Driver |
| :--- | :--- |
| Clean three-part vertical layout (Donut -> Top 3 with vertical accent bars -> dashed Budget Streak card with hatched pill) | **Multimodal prompting** (visual structure extracted directly from the napkin sketch) |
| Zero new dependencies, untouched shared contracts, clean separation of pure domain engine vs. React UI | **Existing SDD & engineering governance** (`AGENTS.md`, `specs/architecture.md`, `specs/contracts.md`) |
| Exact prorated daily budget streak rule, clock-free invalid-date sentinel (`F-01`), `role="group"` accessible chart segments (`F-02`), monetary parity audit (`F-04`) | **Human clarification & Gate 1 specification review** |
| Detection and fix of the `71px` `768×1024` tablet header overflow, verification of real cross-tab `StorageEvent` sync and non-Top-3 keyboard focus | **Runtime browser verification** |
| Final visual sign-off and decision to promote the feature into `main` | **Human Gate 3 acceptance** |

---

## 10. Lessons Learned, Limitations, & Final Integration Decision

- **Lessons Learned**:
  1. **Sketches convey hierarchy well, but not business rules or edge cases**: A single napkin sketch reliably communicated layout, visual hierarchy, and signature motifs (vertical accent bars, dashed card, hatched pill), while human clarification and Gate 1 review were essential to lock down exact math, clock-free purity, and ARIA semantics.
  2. **Static checks do not catch responsive layout regressions**: Adding a 5th tab passed `tsc`, ESLint, `next build`, and 147 unit/integration tests, yet overflowed by `71 px` at `768 px`—confirming the value of multi-viewport runtime browser QA.
  3. **Governance accelerates safe delivery**: The existing SDD structure prevented speculative abstractions and kept the total bundle delta to `+4.1 kB` (`+4.0 kB` First Load JS).
- **Known Limitations**:
  - Budget Streak evaluates total daily spending across all categories against the prorated sum of configured monthly budgets and resets at calendar-month boundaries.
  - Durable screenshot artifacts retained in this directory cover desktop (`1280×800`); mobile and tablet screenshots were verified live during QA without being retained on disk.
- **Final Decision**: The earlier plan to keep `exercise/multimodal-prompting` permanently isolated was **superseded** upon human Gate 3 acceptance (2026-12-29). Feature `07-monthly-insights` (Revision `1.1`) has been formally marked `Verified` and integrated into `main` as a permanent part of LedgerFlow.
