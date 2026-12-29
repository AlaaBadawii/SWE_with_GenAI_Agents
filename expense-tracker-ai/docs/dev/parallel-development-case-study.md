# LedgerFlow Case Study: Parallel AI-Assisted Development with Git Worktrees

This case study documents how **LedgerFlow** (historically located at `exercises/01-expense-tracker`, later relocated to `expense-tracker-ai`) was extended using parallel AI-assisted development with Git worktrees, grounded directly in repository commit history, diffs, and verified test runs.

It serves as the practical companion to the repository-wide [Parallel AI-Assisted Development with Git Worktrees](../../../docs/parallel-development-with-git-worktrees.md) guide and builds on the historical export experiments evaluated in [`code-analysis.md`](../../code-analysis.md).

---

## 1. Learning Objective & Feature Requirements

The exercise targeted the course lesson **"Allowing Claude Code to Work in Parallel with Git Worktrees"**—using a real multi-feature change in LedgerFlow to practice decomposing work, running coding agents concurrently in isolated worktrees, resolving integration conflicts deliberately, and enforcing verification gates before merging to `main`.

Starting from the baseline LedgerFlow application on `main` (`c164e48`, *"Add exercise 01: Next.js 14 expense tracker application"*), two major features were required:

1. **Modular Data Export System (`feature/data-export`)**:
   - Multi-format client-side export supporting **CSV**, **JSON**, and **PDF 1.4** with zero additional runtime dependencies.
   - Export scoping (`all` vs. `filtered` by date range and categories), 4 sort orders, descriptive auto-generated or sanitized custom filenames, optional embedded financial summaries and category breakdowns, and RFC 4180 + CWE-1236 CSV formula-injection protection.
   - Automated unit test coverage in Node's built-in test runner (`node:test`).
2. **Comprehensive Analytics Dashboard (`feature/analytics-dashboard`)**:
   - Dedicated **Analytics** tab alongside Dashboard and Expenses.
   - Date-range presets (`All time`, `7D`, `30D`, `This month`, `Last month`, `90D`, `YTD`) plus custom date ranges, symmetric multi-category filtering, 4 KPI cards, adaptive Spending Over Time chart (`Auto`, `Daily`, `Weekly`, `Monthly` in bar or area-line mode), Category Distribution, Period Comparison with category shifts, Highest Spending Categories, and deterministic Actionable Spending Insights.
   - Automated unit test coverage in `node:test`.

---

## 2. Feature Decomposition & Parallel Development Strategy

Data export and the analytics dashboard were well suited for parallel execution because their core domain engines and UI hierarchies are largely disjoint:

- **Export domain & UI**: `src/lib/export/*` (`csv.ts`, `json.ts`, `pdf.ts`, `filters.ts`, `filename.ts`, `types.ts`, `index.ts`), `src/components/export/ExportModal.tsx`, and `tests/export.test.ts`.
- **Analytics domain & UI**: `src/types/analytics.ts`, `src/lib/analytics/*` (`calculations.ts`, `dateUtils.ts`, `insights.ts`, `index.ts`, `__tests__/analytics.test.ts`), `src/components/analytics/*` (8 components), and `scripts/run-tests.mjs`.

Only **three shared files** formed the integration seam between both features:

1. `exercises/01-expense-tracker/package.json` — Both branches needed to wire their automated test runner into npm scripts.
2. `exercises/01-expense-tracker/src/app/page.tsx` — Both branches needed to mount their top-level UI (`ExportModal` and `AnalyticsDashboard`) in `HomePage`.
3. `exercises/01-expense-tracker/src/components/Header.tsx` — `feature/data-export` updated the Export button props/label, while `feature/analytics-dashboard` expanded `ActiveTab` and the desktop/mobile tab switchers to add the `Analytics` tab.

---

## 3. Actual Branches & Worktrees Used

All parallel work branched from `main` @ `c164e48`:

| Branch | Commit | Sibling Worktree Path | Role & Diff Summary |
| :--- | :--- | :--- | :--- |
| `feature/data-export` | `23f216c` | `/home/alaabadawii/learning-labs/expense-tracker-export` | Modular CSV, JSON, and PDF export system + 21 unit tests (`13 files changed, +3,192 / -25`). |
| `feature/analytics-dashboard` | `97decc2` | `/home/alaabadawii/learning-labs/expense-tracker-analytics` | Comprehensive analytics dashboard + 20 unit tests (`18 files changed, +3,929 / -34`). |
| `integration/export-analytics` | `0811028` → `be495f6` | Dedicated integration branch | Sequentially merged both feature branches, resolved conflicts, added 5 cross-module integration tests, restored `document` skill, updated README. |
| `main` | `9797bbe` (merge) → `9a39edf` | `/home/alaabadawii/learning-labs/SWE_with_GenAI_Agents` | Verified integration merged into `main`, followed by docs recovery/updates (`fd49a36`, `a5bf618`, `bf0e0f5`) and formalization of the reusable parallel workflow skills (`da32212`, `9a39edf`). |

> **Repository evidence notes**:
> - `97decc2` (`07:57:07 +0200`) and `23f216c` (`07:57:16 +0200`) were committed 9 seconds apart from their respective parallel worktrees.
> - `git worktree list --porcelain` still records the two sibling feature worktree paths (`/home/alaabadawii/learning-labs/expense-tracker-analytics` and `/home/alaabadawii/learning-labs/expense-tracker-export`) as `prunable` because their directories were removed without running `git worktree prune`—a concrete reminder of why worktree metadata lives in the shared `.git/worktrees/` directory.
> - The reusable skills (`.agents/skills/setup-parallel-worktrees/SKILL.md` and `.agents/skills/integrate-parallel-features/SKILL.md`) were formalized and committed in `da32212` immediately after the exercise, standardizing the sibling naming convention to `../<repository-name>-<feature-name>` and codifying the preflight, verification, and cleanup guardrails practiced here.

---

## 4. Alternative Export Implementations (`v1`, `v2`, `v3`) & Preserved Branches

Prior to the parallel worktree exercise, three independent Best-of-N export prototypes—plus a hybrid exploration—were built from the same baseline (`main` @ `c164e48`) and **preserved as independent Git branches** so their trade-offs remain inspectable:

| Branch | Commit(s) | Scope & Code Delta (vs. `c164e48`) | Weighted Score (`code-analysis.md`) | Key Characteristics & Trade-offs |
| :--- | :--- | :--- | :---: | :--- |
| `feature-data-export-v1` | `85e5866` | Simple one-button CSV export (`3 files, +43 / -8`) | `3.17 / 5.0` | Minimalist and zero-friction, but lacks filtering, multi-format output, UTF-8 BOM, `try/catch`, and CWE-1236 formula protection. |
| `feature-data-export-v2` | `703438f` | Advanced multi-format export drawer: CSV, JSON, PDF 1.4, filters, live preview (`9 files, +1,465 / -16`) | **`4.27 / 5.0`** | Strongest headless `src/lib/export/` pipeline and 100% real client-side generation, but monolithic 826-line drawer, keystroke-triggered artifact rebuilds, and no CWE-1236 guard. |
| `feature-data-export-v3` | `853b1c9`, `6c6a92b` | Cloud-integrated export & sync hub + `NOTES.md` (`11 files, +2,850 / -26` code) | `2.79 / 5.0` | Valuable analytical CSV templates and local history concept, but ~75% simulated (OAuth, cloud sync, email, fake non-scannable QR matrix), SSR hydration risk, and 21-prop drilling. |
| `feature-data-export-hybrid` | `a4d52c3` → `0f6f64c` | Hybrid export drawer + `code-analysis.md` + `document` skill + project docs | — | Explored combining `v2`'s drawer with `v3`'s templates and history; its documentation skill (`c600ab2`), project docs (`fd49a36`), and `code-analysis.md` (`a5bf618`) were selectively recovered into `main`. |

All three alternative experiment branches (`feature-data-export-v1`, `feature-data-export-v2`, `feature-data-export-v3`) and `feature-data-export-hybrid` remain untouched in Git (locally and on `origin`) alongside `main`. For the full line-by-line architectural comparison, see [`code-analysis.md`](../../code-analysis.md).

---

## 5. Final Selected Implementation & Integration History

For the parallel worktree integration into `main`, LedgerFlow adopted the clean-room modular implementation on **`feature/data-export` (`23f216c`)** alongside **`feature/analytics-dashboard` (`97decc2`)**.

### Why `feature/data-export` (`23f216c`) Was Selected

Compared against the earlier prototypes, `feature/data-export` addressed the most critical production gaps identified in `code-analysis.md`:

- **Real, dependency-free multi-format export** (CSV, schema-versioned JSON `1.0`, and multi-page PDF 1.4) with zero simulated cloud surfaces.
- **Security hardening**: Implements CWE-1236 CSV formula-injection neutralization (`=`/`+`/`-`/`@` prefixing) and filename sanitization preventing path traversal and duplicate extensions.
- **View-filter auto-sync**: Automatically pre-fills export scope and filters from active Dashboard/Expenses view filters when `ExportModal` opens.
- **Cent-accurate financial math & testability**: Pure TypeScript modules (`src/lib/export/*`) backed by 21 automated `node:test` unit tests.

### Step-by-Step Integration History (`integration/export-analytics` → `main`)

```mermaid
gitGraph
    commit id: "c164e48 baseline"
    branch feature/data-export
    commit id: "23f216c export"
    checkout main
    branch feature/analytics-dashboard
    commit id: "97decc2 analytics"
    checkout main
    branch integration/export-analytics
    merge feature/data-export id: "0811028 merge export"
    merge feature/analytics-dashboard id: "0b5401b merge analytics"
    commit id: "f29098d integration tests"
    commit id: "c600ab2 document skill"
    commit id: "be495f6 README"
    checkout main
    merge integration/export-analytics id: "9797bbe merge to main"
```

1. **`0811028` — Merge `feature/data-export` first**: Cleanly merged into `integration/export-analytics` from `c164e48` with no conflicts (`13 files changed, +3,192 / -25`).
2. **`0b5401b` — Merge `feature/analytics-dashboard` second**:
   - **Conflict 1 — `exercises/01-expense-tracker/package.json`**: Both branches independently added a `"test"` script (`node --import ./tests/register-paths.mjs --test tests/*.test.ts` vs. `node scripts/run-tests.mjs`). Resolved by preserving *both* runners as `test:export` and `test:analytics` and chaining them in `test`:
     ```json
     "test": "npm run test:export && npm run test:analytics",
     "test:export": "node --import ./tests/register-paths.mjs --test tests/*.test.ts",
     "test:analytics": "node scripts/run-tests.mjs"
     ```
   - **Conflict 2 — `exercises/01-expense-tracker/src/app/page.tsx`**: Adjacent import and wiring additions for `AnalyticsDashboard` and `ExportModal`. Resolved by keeping both imports, state hooks, tab views, and modal mounts intact.
   - **Auto-merged overlap — `exercises/01-expense-tracker/src/components/Header.tsx`**: Git auto-merged the `ActiveTab` / `Analytics` tab switcher additions from `feature/analytics-dashboard` with the `onExportClick` / `"Export"` button updates from `feature/data-export`, verified manually and via typecheck/build.
3. **`f29098d` — Cross-module integration tests**: Added `tests/integration.test.ts` (358 lines, 5 tests) and wired `test:integration` into `package.json`'s `npm test` script to verify mathematical and filtering parity between the analytics engine and export engine.
4. **`c600ab2` & `be495f6` — Skill recovery & README update**: Restored `.agents/skills/document/SKILL.md` from `feature-data-export-hybrid` and updated root `README.md`.
5. **`9797bbe` — Merge into `main`**: Merged `integration/export-analytics` into `main` (`31 files changed, +7,688 / -68`).
6. **`fd49a36` → `9a39edf` — Documentation & reusable skills**: Recovered and updated LedgerFlow docs (`fd49a36`, `a5bf618`, `bf0e0f5`) and codified `setup-parallel-worktrees` and `integrate-parallel-features` (`da32212`, `9a39edf`).

---

## 6. Engineering Decisions & Trade-offs

| Decision | Evidence in Repository | Trade-off |
| :--- | :--- | :--- |
| **Zero additional runtime or test dependencies** | `package.json` keeps only Next.js, React, `lucide-react`, TypeScript, Tailwind, and ESLint; PDF 1.4 (`src/lib/export/pdf.ts`), SVG charts, and `node:test` suites require no extra packages. | Keeps install size tiny and eliminates third-party dependency drift across parallel worktrees, at the cost of maintaining a custom PDF 1.4 writer and custom TS test loaders (`tests/register-paths.mjs`, `scripts/run-tests.mjs`). |
| **Pure TypeScript engines separated from React UI** | `src/lib/export/` and `src/lib/analytics/` have zero React/DOM dependencies (except optional `triggerBrowserDownload`). | Enables fast, deterministic Node.js unit and cross-module parity tests (46 tests in ~3.3s), while React UI flows still rely on manual verification (no Playwright/Cypress runner configured). |
| **Composing separate test scripts during merge conflict resolution** | Commit `0b5401b` and `f29098d` in `package.json` (`test:export`, `test:analytics`, `test:integration`). | Preserves each parallel branch's working test harness without forcing a risky last-minute runner rewrite during integration, while running all three under `npm test`. |
| **Preserving `v1`, `v2`, `v3`, and `hybrid` branches** | Local and `origin` branches remain intact alongside `main`. | Adds branch references to maintain, but keeps the Best-of-N comparative history reproducible and auditable alongside `code-analysis.md`. |

---

## 7. Verified Results

Executed against `main` in `exercises/01-expense-tracker` via `npm test && npm run typecheck && npm run lint && npm run build`:

| Verification Gate | Command | Result | Details |
| :--- | :--- | :---: | :--- |
| **Export Unit Tests** | `npm run test:export` | **PASS** | **21 / 21 tests** (7 suites, 0 failed) — filter validation, sorting, cent-accurate summaries, filename sanitization, CSV (RFC 4180 + CWE-1236), JSON (`schemaVersion: "1.0"`), PDF 1.4 structure & pagination, error handling. |
| **Analytics Unit Tests** | `npm run test:analytics` | **PASS** | **20 / 20 tests** (5 suites, 0 failed) — financial math, leap-year & DST-safe date windows, month-end clamping, bounded KPIs & symmetric filters, adaptive trend bucketing, insights & edge cases. |
| **Cross-Module Integration Tests** | `npm run test:integration` | **PASS** | **5 / 5 tests** (1 suite, 0 failed) — identical totals/averages/breakdowns across analytics & export, identical custom date + multi-category filtering, preset slice export to CSV/JSON/PDF, empty/inverted edge cases, input immutability. |
| **Total Automated Tests** | `npm test` | **PASS** | **46 / 46 tests** across 13 suites (`0 failed`, `0 skipped`). |
| **Type Checking** | `npm run typecheck` | **PASS** | `tsc --noEmit` exited with code `0` (strict mode). |
| **Linting** | `npm run lint` | **PASS** | `next lint` — `No ESLint warnings or errors`. |
| **Production Build** | `npm run build` | **PASS** | `next build` (Next.js `14.2.18`) — compiled, type/lint checked, and statically prerendered `/` (`37.6 kB` route size, `125 kB` First Load JS). |

---

## 8. Lessons Learned

1. **Worktrees isolate edits, not integration seams**: Even well-decomposed features converged on `package.json`, `src/app/page.tsx`, and `src/components/Header.tsx`. Mapping shared files before parallelization makes conflict resolution predictable instead of surprising.
2. **Parallel agents independently invent tooling conventions**: `feature/data-export` introduced `tests/register-paths.mjs` (`module.registerHooks`), while `feature/analytics-dashboard` introduced `scripts/run-tests.mjs` (`tsc` to a temp dir). Resolving `package.json` by composing both scripts preserved full coverage immediately without destabilizing either suite.
3. **Cross-module integration tests catch what unit tests cannot**: Adding `tests/integration.test.ts` on `integration/export-analytics` proved that both independently authored engines compute identical totals, averages, and category breakdowns on the same slices and never mutate shared `Expense[]` arrays.
4. **Cleanup must be explicit and metadata-aware**: Removing sibling directories manually left `prunable` entries in `git worktree list`. Separating integration from cleanup—and using `git worktree remove` / `git worktree prune` only after verifying `main`—prevents both data loss and stale repository metadata.
5. **Codifying the workflow turns a one-off exercise into reusable infrastructure**: Distilling the manual steps into `setup-parallel-worktrees` and `integrate-parallel-features` ensures future exercises get preflight checks, dependency analysis, dedicated integration worktrees, and GO/NO-GO gates by default.

---

## Related Documentation

- [Parallel AI-Assisted Development with Git Worktrees](../../../docs/parallel-development-with-git-worktrees.md) — Reusable engineering guide and improvements over the original course workflow.
- [Comparative Export Branch Analysis (`code-analysis.md`)](../../code-analysis.md) — Detailed technical evaluation of `v1`, `v2`, and `v3`.
- [Modular Data Export System Reference](./export-system.md) — Architecture and API reference for the shipped export engine.
- [Analytics Dashboard Reference](./analytics-dashboard.md) — Architecture and calculation reference for the shipped analytics dashboard.
- [Developer Getting Started & Testing](./getting-started.md) — Local setup, scripts, and test runner details.
