# Modular Data Export System Reference

This document details the architecture, public module API, filter validation, filename generation, format serializers (CSV, JSON, and PDF 1.4), UI modal, and extension points of LedgerFlow's client-side data export system (`exercises/01-expense-tracker/src/lib/export/` and `src/components/export/ExportModal.tsx`).

> For the historical comparative evaluation of earlier prototype branches (`v1`, `v2`, `v3`), see [`code-analysis.md`](../../code-analysis.md).

---

## Design Overview

The modular data export system provides:

1. **Three first-class export formats** — **CSV** (spreadsheet-ready), **JSON** (schema-versioned structured dataset), and **PDF 1.4** (formatted multi-page report) — selectable from a single **Export Expenses** modal ([`ExportModal.tsx`](../../src/components/export/ExportModal.tsx)).
2. **Scope, filter, sort, and summary controls** — Export **All Expenses** or **Filter by Date & Category** (with automatic pre-fill from active Dashboard/Expenses view filters), choose from 4 sort orders, enter an optional custom filename, and toggle embedded financial summaries and category breakdowns across all three formats.
3. **Pure, decoupled engine with zero external dependencies** — All filtering, validation, cent-accurate aggregation, filename sanitization, and CSV/JSON/PDF binary generation run in pure TypeScript modules using standard Web APIs (`Blob`, `URL.createObjectURL`, `TextEncoder`, `Uint8Array`), making the entire pipeline directly unit-testable in Node.js.

### Export Data Pipeline

```mermaid
flowchart LR
    Expenses["Expense[]"] --> Validate["validateExportFilters()"]
    Validate -- "errors > 0" --> Err["ExportResult { ok: false, error, errors }"]
    Validate -- "valid" --> Filter["filterExpensesForExport()<br/>Scope, Date, Category, Sort"]
    Filter -- "empty" --> Err
    Filter --> Summary["computeExportSummary()<br/>Cent-accurate totals & breakdown"]
    Filter --> Filename["buildExportFilename()<br/>Descriptive or sanitized custom"]
    Summary --> Dispatch{"options.format"}
    Filter --> Dispatch
    Dispatch -- csv --> CSV["buildCsvExport()<br/>RFC 4180 + CWE-1236 guard"]
    Dispatch -- json --> JSON["buildJsonExport()<br/>schemaVersion 1.0 JSON"]
    Dispatch -- pdf --> PDF["buildPdfExport()<br/>Multi-page PDF 1.4 Uint8Array"]
    CSV --> Payload["ExportPayload<br/>(content, filename, mimeType, sizeBytes, summary)"]
    JSON --> Payload
    PDF --> Payload
    Payload --> Download["triggerBrowserDownload()<br/>Blob + Object URL + cleanup"]
```

---

## Module Map (`src/lib/export/`)

All public types, constants, and functions are re-exported from the barrel module [`src/lib/export/index.ts`](../../src/lib/export/index.ts).

| File | Responsibility | Key Exports |
| :--- | :--- | :--- |
| [`types.ts`](../../src/lib/export/types.ts) | Public contracts, format constants, default filters, MIME types, error codes | `EXPORT_FORMATS`, `ExportFormat`, `ExportScope`, `ExportFilterCriteria`, `ExportOptions`, `ExportValidationErrorCode`, `ExportValidationError`, `ExportSummary`, `ExportPayload`, `ExportResult`, `DEFAULT_EXPORT_FILTERS`, `EXPORT_MIME_TYPES` |
| [`filters.ts`](../../src/lib/export/filters.ts) | Date/filter validation, sorting, filtering, cent-accurate summary stats, human-readable scope descriptions | `roundCurrency`, `isValidIsoDate`, `validateExportFilters`, `sortExpenses`, `filterExpensesForExport`, `computeExportSummary`, `describeFilterScope` |
| [`filename.ts`](../../src/lib/export/filename.ts) | Meaningful automatic filename generation and custom filename sanitization | `sanitizeFilenameStem`, `buildExportFilename` |
| [`csv.ts`](../../src/lib/export/csv.ts) | RFC 4180 CSV formatter with CWE-1236 formula-injection protection and optional summary tables | `escapeCsvCell`, `buildCsvExport` |
| [`json.ts`](../../src/lib/export/json.ts) | Schema-versioned (`1.0`) structured JSON serializer | `JsonExportDocument`, `buildJsonExport` |
| [`pdf.ts`](../../src/lib/export/pdf.ts) | Dependency-free multi-page PDF 1.4 binary writer | `sanitizePdfText`, `buildPdfExport` |
| [`index.ts`](../../src/lib/export/index.ts) | End-to-end orchestrator, browser download helper, byte formatting, barrel re-exports | `generateExport`, `triggerBrowserDownload`, `formatFileSize` + re-exports above |

---

## Validation, Filtering & Summaries (`filters.ts`)

### Filter Validation (`validateExportFilters`)

- When `filters.scope === "all"`, date and category inputs are ignored and validation returns `[]`.
- When `filters.scope === "filtered"`:
  - Non-empty `startDate` and `endDate` must pass `isValidIsoDate` (`YYYY-MM-DD`, UTC-validated real calendar date including leap-year checks, year `1900..2100`).
  - If both `startDate` and `endDate` are valid and `startDate > endDate`, returns `DATE_RANGE_INVERTED`.
  - Every entry in `filters.categories` must belong to `EXPENSE_CATEGORIES`.

### Error Codes (`ExportValidationErrorCode`)

| Code | Field | Trigger Condition |
| :--- | :--- | :--- |
| `INVALID_SCOPE` | `scope` | `filters.scope` is neither `"all"` nor `"filtered"`. |
| `INVALID_START_DATE` | `startDate` | Non-empty `startDate` is not a valid calendar date (`YYYY-MM-DD`). |
| `INVALID_END_DATE` | `endDate` | Non-empty `endDate` is not a valid calendar date (`YYYY-MM-DD`). |
| `DATE_RANGE_INVERTED` | `endDate` | `startDate > endDate` when both dates are valid. |
| `INVALID_CATEGORY` | `categories` | One or more values in `filters.categories` are not in `EXPENSE_CATEGORIES`. |
| `EMPTY_DATASET` | `dataset` | Source `expenses` array is empty, or zero expenses match the active export filters. |
| `UNSUPPORTED_FORMAT` | `format` | `options.format` is not in `["csv", "json", "pdf"]`. |
| `GENERATION_FAILED` | *(omitted)* | Unexpected runtime exception thrown during serialization inside `generateExport`. |

### Filtering, Sorting & Cent-Accurate Aggregation

- **Immutability**: `filterExpensesForExport` and `sortExpenses` never mutate the caller's `expenses` array.
- **Category Semantics**: When `filters.categories` is empty (`[]`) or contains all 6 categories, no category restriction is applied. Otherwise, matching is inclusive (`Set.has(expense.category)`).
- **Date Bounds**: Inclusive string comparison (`expense.date >= startDate` and `expense.date <= endDate`).
- **Sorting (`SortOption`)**: Supports `"date-desc"` (default, tie-broken by `createdAt` DESC), `"date-asc"` (tie-broken by `createdAt` ASC), `"amount-desc"` (tie-broken by `date` DESC), and `"amount-asc"` (tie-broken by `date` DESC).
- **Cent-Accurate Math (`computeExportSummary`)**: Converts each amount via `Math.round(expense.amount * 100)` before summing so decimal combinations like `0.10 + 0.20` produce `0.30` without floating-point drift. Computes `totalExpenses`, `totalAmount`, `averageAmount`, `minAmount`, `maxAmount`, `dateRange` (`earliest`/`latest`), `categoryBreakdown` (only categories with at least one matching expense, sorted by `total DESC`, then category name ASC, with percentages rounded to 1 decimal place), and `topCategory`.

---

## Meaningful Filename Generation (`filename.ts`)

`buildExportFilename({ format, filters, customFilename, generatedDate })` produces descriptive, filesystem-safe filenames capped at `MAX_STEM_LENGTH = 96` characters (excluding the `.csv` / `.json` / `.pdf` extension):

- **Custom filename**: When `customFilename` is non-empty, `sanitizeFilenameStem` strips any trailing `.csv`/`.json`/`.pdf`, applies NFKD accent stripping (e.g., `Résumé` -> `Resume`), removes unsafe filesystem/control characters (`<>:"/\|?*` and `0x00–0x1F`), converts whitespace to hyphens, strips disallowed symbols, collapses hyphens, trims leading/trailing dots, underscores, and hyphens (preventing path traversal such as `../../`), and neutralizes Windows reserved device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`, with or without extensions) by prefixing `export-`. If the sanitized result is empty, it falls back to automatic naming.
- **Automatic naming**:
  - `scope: "all"`: `ledgerflow-expenses-all-YYYY-MM-DD.<ext>`
  - `scope: "filtered"` with 1–2 categories: includes slugified category names (e.g., `ledgerflow-expenses-food-bills-2026-12-25.csv`)
  - `scope: "filtered"` with 3–5 categories: includes `<N>-categories` (e.g., `ledgerflow-expenses-3-categories-from-2026-11-01-2026-12-25.json`)
  - Date segments: `<start>_to_<end>`, `from-<start>`, `through-<end>`, or `filtered` when no category subset or date bound is set.

---

## Format Serializers

### CSV (`src/lib/export/csv.ts`)

- **MIME Type**: `text/csv;charset=utf-8`
- **Columns**: `Date`, `Category`, `Description`, `Amount (USD)`, `Expense ID`, `Created At`, `Updated At`
- **RFC 4180 Quoting & Line Endings**: Cells containing `"`, `,`, `\n`, or `\r` are double-quoted with internal quotes escaped as `""`. Rows are joined with CRLF (`\r\n`). No UTF-8 BOM is prepended.
- **CSV Formula Injection Protection (CWE-1236)**: `escapeCsvCell` checks string values against `FORMULA_TRIGGER_PATTERN = /^(?:[\t\r]|[\s\u00A0]*[=+\-@|])/`—catching leading whitespace or non-breaking spaces before `=`, `+`, `-`, `@`, or `|` as well as leading tabs/carriage returns—and prefixes matching strings with a leading single quote (`'`) so spreadsheet apps do not execute formulas (e.g., `=SUM(A1:A10)` becomes `'=SUM(A1:A10)`). The legacy `buildExpensesCsv` helper in [`src/lib/format.ts`](../../src/lib/format.ts) also delegates cell escaping to `escapeCsvCell`.
- **Optional Summary (`includeSummary: true`)**: Appends a blank line followed by a `Financial Summary` key/value table (`Exported At`, `Filter Scope`, `Total Expenses`, `Total Spending (USD)`, `Average Expense (USD)`, `Minimum Expense (USD)`, `Maximum Expense (USD)`, `Covered Date Range`, `Top Category`) and, when non-empty, a `Category Breakdown` table (`Category`, `Transactions`, `Total (USD)`, `Share (%)`).

### JSON (`src/lib/export/json.ts`)

- **MIME Type**: `application/json;charset=utf-8`
- **Structure (`JsonExportDocument`)**: 2-space indented UTF-8 JSON with `schemaVersion: "1.0"`. When `includeSummary` is `false`, the `summary` property is omitted cleanly from the output object.

```json
{
  "schemaVersion": "1.0",
  "application": "LedgerFlow Expense Tracker",
  "exportedAt": "2026-12-25T07:45:00.000Z",
  "currency": "USD",
  "filters": {
    "scope": "filtered",
    "startDate": "2026-11-01",
    "endDate": "2026-12-31",
    "categories": ["Food", "Bills"],
    "sortBy": "date-desc",
    "description": "Categories: Food, Bills | Date range: 2026-11-01 to 2026-12-31"
  },
  "summary": {
    "totalExpenses": 5,
    "totalAmount": 339,
    "averageAmount": 67.8,
    "minAmount": 18.5,
    "maxAmount": 129.99,
    "dateRange": { "earliest": "2026-11-05", "latest": "2026-12-20" },
    "topCategory": { "category": "Bills", "total": 129.99, "count": 1, "percentage": 38.3 },
    "categoryBreakdown": []
  },
  "expenses": [
    {
      "id": "exp-1",
      "date": "2026-12-20",
      "category": "Food",
      "description": "Coffee & croissant",
      "amount": 18.5,
      "currency": "USD",
      "createdAt": "2026-12-15T12:00:00.000Z",
      "updatedAt": "2026-12-15T12:00:00.000Z"
    }
  ]
}
```

### PDF 1.4 (`src/lib/export/pdf.ts`)

- **MIME Type**: `application/pdf`
- **Output**: Raw `Uint8Array` assembled by `buildPdfExport` using `PdfPageBuilder` and `assemblePdfDocument` with zero external PDF libraries.
- **Page Geometry**: US Letter (`612 × 792 pt`), `40 pt` left/right/top margins, `48 pt` bottom margin (`532 pt` content width).
- **Fonts**: Built-in PDF Type1 `/Helvetica` (`/F1`) and `/Helvetica-Bold` (`/F2`) with `/WinAnsiEncoding`.
- **Report Sections**:
  1. **Brand Banner** (Page 1): Indigo (`#4f46e5`) header bar displaying `LedgerFlow`, `Personal Expense Report`, generation date (`YYYY-MM-DD`), and expense count.
  2. **Filter Scope Strip**: Wrapped summary box showing `Scope: <describeFilterScope(filters)>`.
  3. **Financial Summary** *(when `includeSummary: true`)*: 4 KPI cards (`TOTAL SPENDING`, `TRANSACTIONS` with min/max, `AVERAGE EXPENSE`, `TOP CATEGORY`) with `fitSingleLineText` dynamic font-size scaling/ellipsis truncation to prevent overflow on high-value totals, followed by a zebra-striped **Category Breakdown** table with colored category swatches (`CATEGORY_STYLES[cat].hex`), transaction counts, percentage shares, and totals.
  4. **Expense Details Table**: Columns `DATE`, `CATEGORY`, `DESCRIPTION` (`264 pt` width with word/oversized-word wrapping via `wrapText` and `measureTextWidth`), and right-aligned `AMOUNT`, with alternating row shading, automatic multi-page continuation headers (`Expense Details (continued)`), and a `Total (N expenses)` footer row.
  5. **Page Footers**: Stamped onto every page after pagination completes (`LedgerFlow - Personal Expense Tracker` on the left, `Page X of Y` on the right).
- **Text Sanitization & Escaping**: `sanitizePdfText` maps curly quotes, en/em dashes, ellipses, bullets, and non-breaking spaces to ASCII equivalents, strips Latin combining diacritics via `NFKD` (e.g., `Café` -> `Cafe`), replaces remaining non-printable/non-ASCII characters (`[^\x20-\x7E]`) with spaces, collapses whitespace, and returns `"[Non-Latin text]"` when a non-empty input contains no representable ASCII characters. `escapePdfString` escapes `\`, `(`, and `)` before emitting PDF `(text) Tj` commands.
- **Binary Integrity**: Emits `%PDF-1.4\n`, a 4-byte binary header comment (`0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a`), exact `TextEncoder`-measured `/Length` on every stream, exact byte offsets in `xref`, and `startxref` + `%%EOF`. All of these invariants are asserted in [`tests/export.test.ts`](../../tests/export.test.ts).

> **Known PDF Trade-off**: Built-in Type1 Helvetica renders printable ASCII characters cleanly after NFKD transliteration, while pure non-Latin scripts (e.g., Arabic, CJK, Cyrillic) and emoji fall back to `"[Non-Latin text]"` (or spaces when mixed with ASCII). Content streams are uncompressed ASCII (no `/FlateDecode`).

---

## Orchestration & Browser Download (`index.ts`)

- **`generateExport(expenses, options, now = new Date()): ExportResult`**: Validates format, validates filters, verifies non-empty source and filtered datasets, computes `ExportSummary`, resolves filename, dispatches to the selected serializer, measures exact `sizeBytes`, and returns a discriminated union (`{ ok: true, payload }` or `{ ok: false, error, errors }`).
- **`triggerBrowserDownload(payload, options?: { revokeDelayMs?: number }): { ok: true } | { ok: false; error: string }`**: Guards `window`, `document`, and `URL.createObjectURL` (so calls in Node/SSR return a clean error instead of throwing), creates a `Blob`, triggers a hidden `<a download>` click, removes the anchor, and revokes the object URL inside `finally`—immediately by default, or deferred via `setTimeout` when a positive `revokeDelayMs` is provided (`ExportModal` passes `{ revokeDelayMs: 1000 }` for real browser downloads).
- **`formatFileSize(bytes)`**: Formats byte sizes as `B`, `KB` (1 decimal), or `MB` (2 decimals) for user toast notifications.

---

## UI Component (`src/components/export/ExportModal.tsx`)

`ExportModal` is a centered accessible dialog (`role="dialog"`, `aria-modal="true"`, `aria-labelledby="export-modal-title"`) triggered from the **Export** button in [`Header.tsx`](../../src/components/Header.tsx):

- **Filter Sync on Open**: Runs `buildInitialExportFilters(activeViewFilters)` inside `useEffect` whenever `isOpen` becomes `true`, pre-selecting **Filter by Date & Category** with a **Pre-filled from active filters** badge if the Dashboard/Expenses view currently has a category or date range applied.
- **Configuration Controls**:
  1. **Export Format**: 3-card selector (`CSV`, `JSON`, `PDF`).
  2. **Data Scope**: Segmented toggle (`All Expenses (N)` vs. `Filter by Date & Category`). In filtered mode, shows date presets (`All dates`, `This month`, `Last 30d`, `Last 90d`), `From date` / `To date` inputs with inline validation errors, multi-select category toggle pills (`All Categories` + 6 categories), and `Reset filters`.
  3. **Sort Order & Custom Filename**: 4-option sort selector (`Newest first`, `Oldest first`, `Highest amount`, `Lowest amount`) and optional custom filename input (`maxLength={80}`).
  4. **Summary Toggle**: Checkbox (`Include financial summary & category breakdown`), enabled by default and applied to CSV, JSON, and PDF alike.
- **Live Export Preview** ([`ExportPreviewPanel.tsx`](../../src/components/export/ExportPreviewPanel.tsx)): Displays the live resolved filename badge alongside 4 summary tiles (`Records`, `Total Spending`, `Average`, `Top Category`), or actionable empty-match recovery buttons (`Reset filters`, `Export all`) / validation notices.
- **Submission & Feedback**: Calls `generateExport` + `triggerBrowserDownload(result.payload, { revokeDelayMs: 1000 })`, reports success (`onExportSuccess`) or errors (`onExportError`) as toasts via `HomePage`, and closes automatically on success.

---

## Extending the Export System

### Adding a New Export Format

1. Add the format identifier to `EXPORT_FORMATS` and its MIME type to `EXPORT_MIME_TYPES` in [`src/lib/export/types.ts`](../../src/lib/export/types.ts).
2. Update the extension-stripping regex in `sanitizeFilenameStem` inside [`src/lib/export/filename.ts`](../../src/lib/export/filename.ts).
3. Create a serializer module (e.g., `src/lib/export/markdown.ts`) accepting `(expenses, summary, options)` and export it from [`src/lib/export/index.ts`](../../src/lib/export/index.ts).
4. Add a format branch in `generateExport` inside [`src/lib/export/index.ts`](../../src/lib/export/index.ts) and add a card definition to `FORMAT_OPTIONS` in [`src/components/export/ExportModal.tsx`](../../src/components/export/ExportModal.tsx).
5. Add unit tests in [`tests/export.test.ts`](../../tests/export.test.ts) and cross-module parity checks in [`tests/integration.test.ts`](../../tests/integration.test.ts).

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Data Model, Validation, and Storage](./data-model-and-storage.md)
- [Analytics Dashboard Reference](./analytics-dashboard.md)
- [Developer Getting Started & Testing](./getting-started.md)
- [End-User Guide: Exporting Data & Reports](../user/exporting-data.md)
- [Comparative Export Branch Analysis (Historical)](../../code-analysis.md)
