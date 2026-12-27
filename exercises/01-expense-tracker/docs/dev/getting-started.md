# Developer Getting Started

This guide covers prerequisites, installation, configuration, scripts, automated testing, verification, and troubleshooting for developing **LedgerFlow** (`exercises/01-expense-tracker`).

---

## Prerequisites

- **Node.js** (verified with `v24.14.0`; Next.js 14 requires Node 18.17+, and the export/integration test loader uses `module.registerHooks`, which requires Node `22.15+` / `23.5+` / `24.x`)
- **npm** (verified with `11.9.0`; lockfile is `package-lock.json`)
- A modern desktop or mobile browser with `localStorage` enabled

---

## Installation & Running Locally

All application code, tests, and dependencies live inside `exercises/01-expense-tracker`:

```bash
cd exercises/01-expense-tracker
npm install
```

### Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. On first visit, the app automatically seeds 15 sample expenses into `localStorage` so the Dashboard, Analytics Dashboard, filters, and export modal can be exercised immediately.

### Build & Run for Production

```bash
npm run build
npm run start
```

`next build` compiles TypeScript, runs ESLint, and statically prerenders `/` (`57.6 kB` route size, `145 kB` First Load JS; `87.1 kB` shared chunks).

---

## Available npm Scripts

Defined in [`package.json`](../../package.json):

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `next dev` | Starts the Next.js development server with Fast Refresh on port `3000`. |
| `npm run build` | `next build` | Runs type/lint checks and generates the production build in `.next/`. |
| `npm run start` | `next start` | Serves the production build from `.next/`. |
| `npm run lint` | `next lint` | Runs ESLint with `next/core-web-vitals`. |
| `npm run typecheck` | `tsc --noEmit` | Runs strict TypeScript typechecking without emitting files. |
| `npm test` | `npm run test:core && npm run test:budgets && npm run test:recurring && npm run test:export && npm run test:analytics && npm run test:categorization && npm run test:integration` | Runs all 7 automated test suites (132 tests across 36 suites). |
| `npm run test:core` | `node --import ./tests/register-paths.mjs --test tests/core.test.ts tests/storage-reliability.test.ts` | Runs the 26 unit tests for core date/format/validation utilities and storage reliability. |
| `npm run test:budgets` | `node --import ./tests/register-paths.mjs --test tests/budgets.test.ts` | Runs the 14 unit tests for monthly category budget validation, storage, and progress math. |
| `npm run test:recurring` | `node --import ./tests/register-paths.mjs --test tests/recurring.test.ts` | Runs the 13 unit tests for recurring cadence math, validation, storage, summary, and pattern detection. |
| `npm run test:export` | `node --import ./tests/register-paths.mjs --test tests/export.test.ts` | Runs the 24 unit tests for the modular CSV/JSON/PDF export engine. |
| `npm run test:analytics` | `node scripts/run-tests.mjs` | Runs `tsc --noEmit --incremental false` and executes the 24 unit tests for the analytics engine via `register-paths.mjs`. |
| `npm run test:categorization` | `node --import ./tests/register-paths.mjs --test tests/categorization.test.ts` | Runs the 20 smart categorization unit, security, unlearning, disjointness, and ablation tests. |
| `npm run test:integration` | `node --import ./tests/register-paths.mjs --test tests/integration.test.ts` | Runs the 11 cross-module integration tests verifying analytics, date presets, export, smart categorization, budgets, and recurring expenses parity. |
| `npm run bench:categorization` | `node --import ./tests/register-paths.mjs tests/bench-categorization.ts` | Runs the non-gating prequential dev/holdout ablation and latency benchmark. |

---

## Configuration Files

LedgerFlow requires **no environment variables** (`.env` files are not used because there are no backend services or external API keys).

| File | Key Settings |
| :--- | :--- |
| [`next.config.mjs`](../../next.config.mjs) | Enables `reactStrictMode: true` and baseline HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`). |
| [`tsconfig.json`](../../tsconfig.json) | `strict: true`, `noEmit: true`, `moduleResolution: "bundler"`, path alias `@/*` mapped to `./src/*`. |
| [`tailwind.config.ts`](../../tailwind.config.ts) | Scans `./src/{pages,components,app}/**/*.{js,ts,jsx,tsx,mdx}`; extends `fontFamily.sans` (`Inter` fallback stack) and custom `boxShadow.soft` / `boxShadow.card`. |
| [`postcss.config.mjs`](../../postcss.config.mjs) | Enables `tailwindcss` and `autoprefixer`. |
| [`.eslintrc.json`](../../.eslintrc.json) | Extends `next/core-web-vitals`. |

---

## Testing & Verification

LedgerFlow uses **Node.js's built-in test runner** (`node:test` and `node:assert/strict`) with zero third-party test framework dependencies.

### Running the Full Verification Suite

Before committing changes, run all automated tests alongside static checks and the production build:

```bash
cd exercises/01-expense-tracker
npm test && npm run typecheck && npm run lint && npm run build
```

### Automated Test Suites (132 Tests / 36 Suites)

| Suite | Command | File & Runner | Coverage |
| :--- | :--- | :--- | :--- |
| **Core & Storage Unit Tests** | `npm run test:core` | [`tests/core.test.ts`](../../tests/core.test.ts) & [`tests/storage-reliability.test.ts`](../../tests/storage-reliability.test.ts) via [`tests/register-paths.mjs`](../../tests/register-paths.mjs) | **26 tests (6 suites)**: Shared UTC/DST-safe date & quick-preset utilities (`src/lib/dates.ts`), form & programmatic validation (`src/lib/validation.ts`), currency/date formatting & CSV formula-neutralization delegation (`src/lib/format.ts`), sample dataset/category styles (`src/lib/constants.ts`), and `localStorage` schema normalization, `createdAt`/`updatedAt` backfilling, duplicate ID deduplication, partial-corruption warnings, and `QuotaExceededError` handling (`src/lib/storage.ts`). |
| **Category Budgets Unit Tests** | `npm run test:budgets` | [`tests/budgets.test.ts`](../../tests/budgets.test.ts) via [`tests/register-paths.mjs`](../../tests/register-paths.mjs) | **14 tests (3 suites)**: Budget amount validation (blank unset, positive decimals up to `BUDGET_MAX_AMOUNT`, rejection of zero/negative/>2 decimals); `parseStoredBudgets` and `localStorage` round-trip, malformed JSON/root recovery, partial-corruption warnings, SSR safety, and quota errors; `computeMonthlyBudgetSummary` cent-accurate monthly filtering, `ok`/`warning` (≥80%)/`exceeded` (>100%)/`unset` classification, deterministic sorting, and empty states. |
| **Recurring Expenses Unit Tests** | `npm run test:recurring` | [`tests/recurring.test.ts`](../../tests/recurring.test.ts) via [`tests/register-paths.mjs`](../../tests/register-paths.mjs) | **13 tests (6 suites)**: UTC cadence advancement across all 5 frequencies with month-end and leap-day clamping (`advanceRecurringDate`); `computeInitialNextDueDate` & `isRecurringDue`; form and programmatic validation (`endDate >= startDate`); `localStorage` normalization, dedup, backfill, and quota error handling; `detectRecurringPatterns` monthly/weekly detection and exclusion of already-tracked or irregular items; `computeRecurringSummary` monthly/annualized totals and `buildExpenseInputFromRecurring`. |
| **Export Unit Tests** | `npm run test:export` | [`tests/export.test.ts`](../../tests/export.test.ts) via [`tests/register-paths.mjs`](../../tests/register-paths.mjs) | **24 tests (7 suites)**: UTC ISO date & filter validation (`DATE_RANGE_INVERTED`, invalid dates/categories/scopes); inclusive filtering, all 4 sort orders, cent-accurate summaries (`0.1 + 0.2 === 0.3`), empty datasets; descriptive & sanitized custom filenames (path traversal, duplicate extension, and Windows reserved device-name neutralization); RFC 4180 CSV escaping, hardened CWE-1236 formula-injection protection (including leading whitespace and `|`), optional summary tables; schema `1.0` JSON structure & summary toggle; PDF 1.4 structural validation (`%PDF-1.4`, exact `xref` byte offsets, exact stream `/Length`, text escaping, `[Non-Latin text]` fallback, high-value card fitting, multi-page pagination); `generateExport` error codes, mocked DOM `triggerBrowserDownload` success/failure/deferred `revokeDelayMs` cleanup, and `formatFileSize`. |
| **Analytics Unit Tests** | `npm run test:analytics` | [`src/lib/analytics/__tests__/analytics.test.ts`](../../src/lib/analytics/__tests__/analytics.test.ts) via [`scripts/run-tests.mjs`](../../scripts/run-tests.mjs) | **24 tests (6 suites)**: Cent-accurate summation, median (empty/odd/even), safe percent change with zero baselines; leap-year & `1900..2100` ISO date validation, DST-safe day addition, all preset windows (`7d`, `30d`, `this-month`, `last-month`, `ytd`), month-end clamping (`Mar 31 -> Feb 28`), rolling prior windows; bounded 30-day KPIs & category deltas, symmetric multi-category filtering, all-time category delta omission, inverted custom date ranges; adaptive trend bucketing (`daily` <= 31d with zero-spend preservation, `weekly` 32–120d, `monthly` > 120d) plus bucket caps (`366`/`260`/`240`) and `isTruncated` flags; empty, single-transaction, spike/concentration, positive savings, filtered-empty, malformed-date fallback, and largest-expense tie-break cases. |
| **Smart Categorization Unit Tests** | `npm run test:categorization` | [`tests/categorization.test.ts`](../../tests/categorization.test.ts) via [`tests/register-paths.mjs`](../../tests/register-paths.mjs) | **20 tests (5 suites)**: NFKD/apostrophe/plural/phrase tokenization, prototype-pollution safety (`__proto__`, `constructor`), mathematical guarantees, determinism, abstention, lexical-support guard, sample isolation, exact instant unlearning, habit drift adaptation, dev/holdout disjointness, frozen holdout ablations, 1,000-expense rebuild latency guard, preference storage resilience, lazy model gating, and stale-debounce suppression. |
| **Cross-Module Integration Tests** | `npm run test:integration` | [`tests/integration.test.ts`](../../tests/integration.test.ts) via [`tests/register-paths.mjs`](../../tests/register-paths.mjs) | **11 tests (3 suites)**: Identical totals, counts, averages, max amounts, top category, and category breakdowns between `computeAnalyticsDashboard` and `computeExportSummary`; identical custom date & multi-category filtering; exporting `30d` and `this-month` analytics slices cleanly to CSV, JSON, and PDF; consistent safe handling of empty, unmatched, and inverted ranges; immutability of shared `Expense[]` inputs across sequential runs; `resolveQuickDateRange` parity with analytics/export bounds; deterministic `createdAt` tie-breakers and cent-accurate totals across `format`, `analytics`, and `export`; smart categorization immutability, export cleanliness, and sample isolation; logging a recurring expense via `buildExpenseInputFromRecurring` updating `computeMonthlyBudgetSummary` (`ok` → `exceeded`), aligning with `computeAnalyticsDashboard`, and training `trainCategorizer` without mutating `Expense[]`; and `detectRecurringPatterns` finding repeating history and clearing once tracked. |

### How the Test Runners Work

- **[`tests/register-paths.mjs`](../../tests/register-paths.mjs)**: Registers a synchronous Node module hook (`module.registerHooks`) that resolves `@/*` imports against `src/` and extensionless relative imports, and transpiles `.ts`/`.tsx` files on the fly using the installed `typescript` compiler API (`ts.transpileModule`).
- **[`scripts/run-tests.mjs`](../../scripts/run-tests.mjs)**: Runs a full strict typecheck (`tsc --noEmit --incremental false`) and then executes `node --import ./tests/register-paths.mjs --test src/lib/analytics/__tests__/analytics.test.ts`, unifying `@/*` alias resolution across all seven test suites.

> **Coverage Scope**: Automated tests cover core date/format/validation utilities, `localStorage` normalization/error recovery, the pure TypeScript analytics and export engines, and cross-module integration. React UI rendering and interactive browser flows are verified manually (no browser E2E runner such as Playwright is configured in `package.json`).

### Recommended Manual Verification Checklist

1. **CRUD & Validation**: Add an expense with invalid values (empty description, negative/3-decimal amount, invalid date) to verify inline error messages; then add, edit, and delete a valid expense and reload the page to confirm `localStorage` persistence.
2. **Overview Dashboard & Filtering**: Confirm KPI cards, 6-month trend bars, and the category donut chart update immediately; click a donut segment to toggle category filtering; test search, date presets, and sort options.
3. **Analytics Dashboard**:
   - Switch to the **Analytics** tab and exercise presets (`All time`, `7D`, `30D`, `This month`, `Last month`, `90D`, `YTD`), custom date bounds (including an inverted range), multi-category chips, and `Reset`.
   - Toggle `Spending Over Time` granularity (`Auto`, `Daily`, `Weekly`, `Monthly`) and verify bar vs. area-line switching and hover/keyboard bucket summaries.
   - Verify `Category Distribution`, `Period Comparison` (including `Biggest Category Shifts`), `Highest Spending Categories`, and `Actionable Spending Insights` update together when toggling categories.
4. **Export Modal**:
   - Click **Export** in the header and verify `CSV`, `JSON`, and `PDF` downloads with `Include financial summary & category breakdown` toggled both on and off.
   - Apply a category or date filter on the Dashboard/Expenses view, open **Export**, and confirm the **Pre-filled from active filters** badge and live preview counts match.
   - Enter a custom filename and verify sanitization; test an inverted date range and an unmatched filter to confirm inline validation and disabled submit state.
   - Test a description starting with `=SUM(A1:A2)` in CSV output to confirm it is prefixed with `'` (CWE-1236 mitigation).
5. **Storage Reset**: Use **Clear all data** and **Load sample data** in the footer, verify the Analytics empty state when cleared, and confirm reload behavior.

---

## Troubleshooting

| Issue | Cause | Resolution |
| :--- | :--- | :--- |
| **Port 3000 already in use** | Another local server is bound to `3000`. | Run `npx next dev -p 3001` (or `npx next start -p 3001`). |
| **`module.registerHooks is not a function` when running `npm test`** | Running an older Node.js release that predates `module.registerHooks`. | Upgrade to Node.js `22.15+` or `24.x` (verified with `v24.14.0`). All seven test suites use `tests/register-paths.mjs`. |
| **"Unable to read expenses from localStorage"** or **"Could not save changes to localStorage"** | Browser storage is disabled (e.g., strict privacy mode), corrupted, or exceeds quota. | Enable site storage for `localhost`, or open DevTools -> Application -> Local Storage and inspect/remove `expense-tracker:v1:expenses`. |
| **Sample data does not reappear after deleting everything** | Clearing all expenses saves `[]`, distinguishing an empty ledger from a first visit (`null`). | Click **Load sample data** in the page footer (or in the Analytics empty state), or delete the `expense-tracker:v1:expenses` key in DevTools and refresh. |
| **Non-Latin characters are replaced in exported PDF** | [`src/lib/export/pdf.ts`](../../src/lib/export/pdf.ts) uses built-in Type1 Helvetica (`/WinAnsiEncoding`) and falls back to `"[Non-Latin text]"` when pure non-Latin text cannot be transliterated via NFKD. | Use **CSV** or **JSON** (UTF-8) when full Unicode preservation is needed. |
| **Stale build errors after switching git branches** | Cached `.next` build artifacts or `tsconfig.tsbuildinfo` from another branch. | Remove `.next` and `tsconfig.tsbuildinfo` inside `exercises/01-expense-tracker` and re-run `npm run typecheck && npm run build`. |

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Data Model, Validation, and Storage](./data-model-and-storage.md)
- [Analytics Dashboard Reference](./analytics-dashboard.md)
- [Modular Data Export System Reference](./export-system.md)
- [Smart Expense Categorization Reference](./smart-categorization.md)
- [End-User Getting Started](../user/getting-started.md)
