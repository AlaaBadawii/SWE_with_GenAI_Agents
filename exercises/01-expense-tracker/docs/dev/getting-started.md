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

`next build` compiles TypeScript, runs ESLint, and statically prerenders `/` (`37.6 kB` route size, `125 kB` First Load JS; `87.1 kB` shared chunks).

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
| `npm test` | `npm run test:export && npm run test:analytics && npm run test:integration` | Runs all 3 automated test suites (46 tests across 13 suites). |
| `npm run test:export` | `node --import ./tests/register-paths.mjs --test tests/export.test.ts` | Runs the 21 unit tests for the modular CSV/JSON/PDF export engine. |
| `npm run test:analytics` | `node scripts/run-tests.mjs` | Compiles and runs the 20 unit tests for the analytics calculation & insights engine. |
| `npm run test:integration` | `node --import ./tests/register-paths.mjs --test tests/integration.test.ts` | Runs the 5 cross-module integration tests verifying analytics and export parity. |

---

## Configuration Files

LedgerFlow requires **no environment variables** (`.env` files are not used because there are no backend services or external API keys).

| File | Key Settings |
| :--- | :--- |
| [`next.config.mjs`](../../next.config.mjs) | Enables `reactStrictMode: true`. |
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

### Automated Test Suites (46 Tests / 13 Suites)

| Suite | Command | File & Runner | Coverage |
| :--- | :--- | :--- | :--- |
| **Export Unit Tests** | `npm run test:export` | [`tests/export.test.ts`](../../tests/export.test.ts) via [`tests/register-paths.mjs`](../../tests/register-paths.mjs) | **21 tests (7 suites)**: ISO date & filter validation (`DATE_RANGE_INVERTED`, invalid dates/categories/scopes); inclusive filtering, all 4 sort orders, cent-accurate summaries (`0.1 + 0.2 === 0.3`), empty datasets; descriptive & sanitized custom filenames (path traversal & duplicate extension prevention); RFC 4180 CSV escaping, CWE-1236 formula-injection protection, optional summary tables; schema `1.0` JSON structure & summary toggle; PDF 1.4 structural validation (`%PDF-1.4`, exact `xref` byte offsets, exact stream `/Length`, text escaping, multi-page pagination for 55 expenses); `generateExport` error codes, mocked DOM `triggerBrowserDownload` success/failure/cleanup, and `formatFileSize`. |
| **Analytics Unit Tests** | `npm run test:analytics` | [`src/lib/analytics/__tests__/analytics.test.ts`](../../src/lib/analytics/__tests__/analytics.test.ts) via [`scripts/run-tests.mjs`](../../scripts/run-tests.mjs) | **20 tests (5 suites)**: Cent-accurate summation, median (empty/odd/even), safe percent change with zero baselines; leap-year ISO date validation, DST-safe day addition, all preset windows (`7d`, `30d`, `this-month`, `last-month`, `ytd`), month-end clamping (`Mar 31 -> Feb 28`), rolling prior windows; bounded 30-day KPIs & category deltas, symmetric multi-category filtering, all-time category delta omission, inverted custom date ranges; adaptive trend bucketing (`daily` <= 31d with zero-spend preservation, `weekly` 32–120d, `monthly` > 120d); empty, single-transaction, spike/concentration, positive savings, filtered-empty, and largest-expense tie-break cases. |
| **Cross-Module Integration Tests** | `npm run test:integration` | [`tests/integration.test.ts`](../../tests/integration.test.ts) via [`tests/register-paths.mjs`](../../tests/register-paths.mjs) | **5 tests (1 suite)**: Identical totals, counts, averages, max amounts, top category, and category breakdowns between `computeAnalyticsDashboard` and `computeExportSummary`; identical custom date & multi-category filtering; exporting `30d` and `this-month` analytics slices cleanly to CSV, JSON, and PDF; consistent safe handling of empty, unmatched, and inverted ranges; immutability of shared `Expense[]` inputs across sequential runs. |

### How the Test Runners Work

- **[`tests/register-paths.mjs`](../../tests/register-paths.mjs)**: Registers a synchronous Node module hook (`module.registerHooks`) that resolves `@/*` imports against `src/` and extensionless relative imports, and transpiles `.ts`/`.tsx` files on the fly using the installed `typescript` compiler API (`ts.transpileModule`).
- **[`scripts/run-tests.mjs`](../../scripts/run-tests.mjs)**: Compiles `src/lib/analytics/__tests__/analytics.test.ts` (and its relative imports) into a temporary OS directory with `tsc` (`commonjs`, `ES2020`, `strict`), executes `node --test` against the compiled `.test.js` files, and deletes the temporary directory in a `finally` block.

> **Coverage Scope**: Automated tests cover the pure TypeScript analytics and export engines plus their integration. React UI rendering, interactive browser flows, and `localStorage` persistence are verified manually (no browser E2E runner such as Playwright is configured in `package.json`).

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
| **`module.registerHooks is not a function` when running `npm test`** | Running an older Node.js release that predates `module.registerHooks`. | Upgrade to Node.js `22.15+` or `24.x` (verified with `v24.14.0`). `npm run test:analytics` works on older Node 18/20 versions because it compiles with `tsc` first. |
| **"Unable to read expenses from localStorage"** or **"Could not save changes to localStorage"** | Browser storage is disabled (e.g., strict privacy mode), corrupted, or exceeds quota. | Enable site storage for `localhost`, or open DevTools -> Application -> Local Storage and inspect/remove `expense-tracker:v1:expenses`. |
| **Sample data does not reappear after deleting everything** | Clearing all expenses saves `[]`, distinguishing an empty ledger from a first visit (`null`). | Click **Load sample data** in the page footer (or in the Analytics empty state), or delete the `expense-tracker:v1:expenses` key in DevTools and refresh. |
| **Non-Latin characters are omitted in exported PDF** | [`src/lib/export/pdf.ts`](../../src/lib/export/pdf.ts) uses built-in Type1 Helvetica (`/WinAnsiEncoding`) and strips non-ASCII characters after NFKD Latin transliteration. | Use **CSV** or **JSON** (UTF-8) when full Unicode preservation is needed. |
| **Stale build errors after switching git branches** | Cached `.next` build artifacts or `tsconfig.tsbuildinfo` from another branch. | Remove `.next` and `tsconfig.tsbuildinfo` inside `exercises/01-expense-tracker` and re-run `npm run typecheck && npm run build`. |

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Data Model, Validation, and Storage](./data-model-and-storage.md)
- [Analytics Dashboard Reference](./analytics-dashboard.md)
- [Modular Data Export System Reference](./export-system.md)
- [End-User Getting Started](../user/getting-started.md)
