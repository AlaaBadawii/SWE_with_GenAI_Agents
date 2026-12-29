# Data Export Feature: Systematic Code & Architecture Analysis

This document provides a technical evaluation of three independent data export implementations built across separate git branches of the **LedgerFlow** Next.js 14 expense tracker (`exercises/01-expense-tracker`), all branching from the same baseline commit (`main` @ `c164e48`).

---

## 0. Baseline Context (`main` @ `c164e48`)

Before evaluating the three feature branches, it is important to note what already existed on `main`:

- **Stack**: Next.js `14.2.18` (App Router, `"use client"` SPA-style dashboard), React `18.3.1`, TypeScript `5.6.3`, Tailwind CSS `3.4.15`, and `lucide-react` `^0.460.0`.
- **Persistence**: Client-side `localStorage` (`expense-tracker:v1:expenses`) managed by `src/hooks/useExpenses.ts` and validated with a per-record type guard (`isValidExpense`) in `src/lib/storage.ts`.
- **Pre-existing Export Code**: `main` already contained `buildExpensesCsv` and `downloadCsv` inside `src/lib/format.ts` (lines 52–82), wired to an **Export CSV** button in `Header.tsx` that exported `filteredExpenses` (the currently filtered view).
- **Cross-Branch Debt Note**: None of the three branches (`v1`, `v2`, `v3`) removed `buildExpensesCsv` or `downloadCsv` from `src/lib/format.ts`, leaving ~31 lines of dead export code on every branch.
- **Zero Dependency Growth**: None of the three branches added third-party npm packages; `package.json` is identical across `main`, `v1`, `v2`, and `v3`.

---

## 1. Branch Analysis: `feature-data-export-v1` (Simple One-Button CSV)

**Commit**: `85e5866` — *"Add simple CSV data export (v1) to dashboard"*  
**Net Diff vs `main`**: 3 files changed, **+43 insertions / -8 deletions**

### 1.1 Files Created / Modified

| Status | File Path | Diff / Size | Summary |
| :--- | :--- | :--- | :--- |
| **Created** | `exercises/01-expense-tracker/src/lib/exportCsv.ts` | +34 lines | Standalone RFC 4180 CSV serializer (`expensesToCsv`) and Blob download trigger (`exportExpensesToCsv`). |
| **Modified** | `exercises/01-expense-tracker/src/app/page.tsx` | +7 / -6 lines | Swapped `downloadCsv(filteredExpenses)` for `exportExpensesToCsv(expenses)`; changed `canExport` to `expenses.length > 0`; updated toast copy. |
| **Modified** | `exercises/01-expense-tracker/src/components/Header.tsx` | +2 / -2 lines | Changed button label from responsive `"Export CSV"` (`hidden sm:inline`) to always-visible `"Export Data"` and updated tooltip to `"Export all expenses as CSV"`. |

### 1.2 Code Architecture Overview

`v1` follows a **minimalist two-layer utility architecture**:

```text
Header.tsx (Export Data button)
   └─ onExportCsv callback ──▶ page.tsx (handleExportCsv + toast feedback)
                                  └─ exportExpensesToCsv(expenses) ──▶ src/lib/exportCsv.ts
```

There are no new React components, hooks, modal layers, or state variables. Export logic is isolated in a single pure/utility module (`src/lib/exportCsv.ts`) consisting of three small functions: `escapeCsvField`, `expensesToCsv`, and `exportExpensesToCsv`.

### 1.3 Key Components & Responsibilities

- **`src/lib/exportCsv.ts`**:
  - `escapeCsvField(value)`: Quotes fields matching `/[",\n\r]/` and doubles internal double quotes (`""`).
  - `expensesToCsv(expenses)`: Maps `Expense[]` into fixed 4-column CSV (`Date`, `Category`, `Amount`, `Description`) joined with CRLF (`\r\n`).
  - `exportExpensesToCsv(expenses)`: Wraps CSV string in a UTF-8 `Blob`, creates an object URL, injects and clicks a temporary `<a download>`, cleans up the DOM node, and revokes the URL.
- **`src/app/page.tsx`**:
  - `handleExportCsv()`: Guards against empty `expenses` array, invokes `exportExpensesToCsv(expenses)`, and pushes a success or error toast via `pushToast`.
- **`src/components/Header.tsx`**:
  - Renders the single `Export Data` trigger button with `disabled={!canExport}` and dynamic `title` tooltip.

### 1.4 Libraries & Dependencies Used

- **Third-party libraries**: None added (reuses existing `lucide-react` `Download` icon).
- **Browser APIs**: `Blob`, `URL.createObjectURL`, `URL.revokeObjectURL`, `document.createElement("a")`, `Date.prototype.toISOString`.

### 1.5 Implementation Patterns & Approaches

- **Functional utility decomposition**: Pure string serialization (`expensesToCsv`) is cleanly separated from DOM side effects (`exportExpensesToCsv`), making `expensesToCsv` trivially unit-testable.
- **Unidirectional callback wiring**: `Header` remains presentational and unaware of the export mechanism (delegating through `onExportCsv`).
- **Scope shift from `main`**: Deliberately exports *all* `expenses` rather than `filteredExpenses`, matching the v1 requirement.

### 1.6 Code Complexity Assessment

- **Cyclomatic Complexity**: Very Low (1–2 per function).
- **Cognitive Load**: Minimal; the entire feature can be read and verified in under 2 minutes.
- **Surface Area**: 34 new lines of code; zero new React state or lifecycle hooks.

### 1.7 Error Handling Approach

- **Empty dataset guard**: Checked at two layers — `canExport={expenses.length > 0}` disables the button in `Header.tsx`, and `if (expenses.length === 0)` in `page.tsx` shows an error toast as a defensive fallback.
- **Runtime failure gap**: No `try/catch` surrounds `exportExpensesToCsv`, `Blob` creation, or `URL.createObjectURL`. If browser download restrictions or malformed runtime data cause an exception, it surfaces as an unhandled error and the user receives no error toast.

### 1.8 Security Considerations

- **CSV Formula Injection (CWE-1236) — Vulnerable**: `escapeCsvField` only handles RFC 4180 delimiters (`"`, `,`, `\n`, `\r`). Descriptions beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` (e.g., `=HYPERLINK(...)` or `=cmd|...`) are exported verbatim and may execute formulas when opened in Microsoft Excel or Google Sheets.
- **XSS / DOM Injection — Safe**: Uses `Blob` + `createObjectURL` + `a.download` with a hardcoded filename pattern; no user-controlled HTML or filename injection.
- **Data Exposure**: Exports the entire `expenses` dataset even when the user has active dashboard filters hiding certain records, which could surprise users expecting only visible rows.

### 1.9 Performance Implications

- **Time & Space Complexity**: $O(N)$ time and $O(N)$ memory to map rows and join strings.
- **Main-thread impact**: Synchronous execution. Instantaneous for typical personal finance datasets (hundreds to ~10k rows); for 100k+ rows, string concatenation and synchronous `Blob` assembly could cause a brief UI stall.
- **Memory cleanup**: Calls `URL.revokeObjectURL(url)` immediately after `link.click()`.

### 1.10 Extensibility & Maintainability Factors

- **Maintainability**: Extremely easy to maintain in its current form, though `src/lib/format.ts` retains duplicated dead CSV helpers (`buildExpensesCsv`, `downloadCsv`) that diverge slightly in column order (`Description, Amount (USD)` vs `Amount, Description`).
- **Extensibility**: Low without refactoring. Adding formats, date/category filtering, custom filenames, or previews requires introducing configuration types, an orchestrator, and dedicated UI components—effectively evolving toward `v2`.

### 1.11 Technical Deep Dive (`v1`)

- **How export works technically**: Clicking `Export Data` calls `handleExportCsv` in `page.tsx`, which invokes `exportExpensesToCsv(expenses)`. `expensesToCsv` maps each record to `[date, category, amount.toFixed(2), description]`, escapes cells, and joins lines with `\r\n`.
- **File generation approach**: Pure client-side in-memory string assembly wrapped in `new Blob([csvContent], { type: "text/csv;charset=utf-8;" })`, downloaded via a synthetic anchor click.
- **User interaction handling**: Single-click, zero-configuration flow with immediate toast confirmation (`"Exported all N expenses to CSV."`). No modal, confirmation, or loading indicator.
- **State management patterns**: Zero new state; reads `expenses` directly from `useExpenses()` and reuses `page.tsx`'s `toasts` state.
- **Edge cases & gaps**:
  - **UTC Date Filename Bug**: Uses `new Date().toISOString().slice(0, 10)` (UTC) instead of local calendar date (`getTodayISO()` in `format.ts`), causing off-by-one-day filenames for users in non-UTC timezones late at night or early in the morning.
  - **Missing UTF-8 BOM**: Unlike `v2` and `v3`, does not prepend `\uFEFF`, so Microsoft Excel on Windows can garble accented/non-ASCII UTF-8 characters in descriptions.
  - **Synchronous `URL.revokeObjectURL`**: Revoking immediately after `link.click()` can occasionally race with download initiation in certain Safari/WebKit versions (a microtask or short `setTimeout` is safer).
  - **Unsorted Output**: Exports `expenses` in raw state order (insertion/edit order) rather than a deterministic date-sorted order.
  - **Mobile Header Crowding**: Removing `hidden sm:inline` from the `"Export Data"` label keeps full text visible on narrow viewports alongside `"Add Expense"`, risking tight header spacing on 320px–375px screens.

---

## 2. Branch Analysis: `feature-data-export-v2` (Advanced Multi-Format Export Drawer)

**Commit**: `703438f` — *"Add advanced multi-format export drawer (v2) with CSV, JSON, PDF, filters, and live preview"*  
**Net Diff vs `main`**: 9 files changed, **+1,465 insertions / -16 deletions**

### 2.1 Files Created / Modified

| Status | File Path | Lines | Summary |
| :--- | :--- | ---: | :--- |
| **Created** | `exercises/01-expense-tracker/src/lib/export/types.ts` | 73 | Domain contracts (`ExportFormat`, `ExportConfig`, `ExportSummary`, `ExportResult`, `FormatMetadata`), `EXPORT_FORMATS` registry, and `sanitizeFilename`. |
| **Created** | `exercises/01-expense-tracker/src/lib/export/filterExpenses.ts` | 57 | Export-scoped filtering/sorting (`filterExpensesForExport`), summary statistics (`computeExportSummary`), and `formatBytes`. |
| **Created** | `exercises/01-expense-tracker/src/lib/export/csvExporter.ts` | 36 | RFC 4180 CSV generator with optional summary row and UTF-8 BOM (`\uFEFF`). |
| **Created** | `exercises/01-expense-tracker/src/lib/export/jsonExporter.ts` | 38 | Structured JSON report generator including `meta` envelope (app name, timestamp, applied filters, summary) and normalized `expenses` array. |
| **Created** | `exercises/01-expense-tracker/src/lib/export/pdfExporter.ts` | 307 | Zero-dependency raw **PDF 1.4** binary generator with Helvetica/Helvetica-Bold Type1 fonts, styled header banner, KPI summary cards, multi-page paginated table, zebra striping, total footer, and exact `xref` byte offsets. |
| **Created** | `exercises/01-expense-tracker/src/lib/export/index.ts` | 93 | Barrel & orchestrator exposing `buildExportArtifact` (returns `Blob`, `byteSize`, `rawPreview`) and async `executeExport`. |
| **Created** | `exercises/01-expense-tracker/src/components/export/ExportDrawer.tsx` | 826 | Full-height split-pane slide-over drawer: format selector, date range + presets, multi-category checklist with live counts, filename & summary-row options, KPI strip, live Table / Raw / PDF-card preview, and async export button. |
| **Modified** | `exercises/01-expense-tracker/src/app/page.tsx` | +29 / -10 | Added `isExportOpen` state, `handleOpenExport`, `handleExportComplete`, `handleExportError`, and mounted `<ExportDrawer />`. |
| **Modified** | `exercises/01-expense-tracker/src/components/Header.tsx` | +8 / -4 | Restyled export button with indigo accent hover, label `"Export"`, and multi-format tooltip. |

### 2.2 Code Architecture Overview

`v2` implements a **clean Strategy/Pipeline architecture** cleanly split between a headless export engine (`src/lib/export/`) and a rich interactive UI shell (`src/components/export/ExportDrawer.tsx`):

```text
Header.tsx ("Export")
   └─ opens ──▶ ExportDrawer.tsx (Local config state + memoized live preview)
                   │
                   ├─ Live preview & byte size ──▶ buildExportArtifact()
                   └─ Export click ──────────────▶ executeExport()
                                                      │
                                        ┌─────────────┴─────────────┐
                                        ▼                           ▼
                              filterExpensesForExport()    computeExportSummary()
                                        │                           │
                                        └─────────────┬─────────────┘
                                                      ▼
                                        Format Strategy Dispatch
                                 ┌──────────────┬──────────────┐
                                 ▼              ▼              ▼
                          csvExporter.ts  jsonExporter.ts  pdfExporter.ts
```

### 2.3 Key Components & Responsibilities

- **`src/lib/export/types.ts`**: Central source of truth for format metadata (`EXPORT_FORMATS`), config state, result payloads, and filename sanitization.
- **`src/lib/export/filterExpenses.ts`**: Pure filtering by category set (`Set<ExpenseCategory>`) and inclusive ISO date range (`startDate`/`endDate`), deterministic sorting (`date DESC, createdAt DESC`), and aggregate calculation (`recordCount`, `totalAmount`, `averageAmount`, `earliestDate`, `latestDate`, `categoryCounts`).
- **`src/lib/export/csvExporter.ts`**: Produces BOM-prefixed CSV with optional `TOTAL` summary footer row.
- **`src/lib/export/jsonExporter.ts`**: Produces pretty-printed (`2`-space indented) JSON wrapping `meta` (application, `exportedAt`, filters, summary) and rounded `expenses`.
- **`src/lib/export/pdfExporter.ts`**: Hand-crafted PDF 1.4 writer building PDF drawing operators (`BT/ET`, `Tf`, `rg`, `Tm`, `Tj`, `re f`, `m/l S`) across multiple pages, then assembling numbered PDF objects (`Catalog`, `Pages`, Type1 Fonts `/F1` & `/F2`, `Page` + content `stream` pairs) with `TextEncoder`-measured `xref` byte offsets.
- **`src/lib/export/index.ts`**: Unifies artifact generation (`buildExportArtifact`) and browser download execution (`executeExport`).
- **`src/components/export/ExportDrawer.tsx`**: Manages the entire user configuration workflow, validation, live KPIs, dual preview modes (`Table` vs raw format output), keyboard escape handling, and loading/success feedback.

### 2.4 Libraries & Dependencies Used

- **Third-party libraries**: None added (reuses `lucide-react` icons and existing `@/lib/constants` & `@/lib/format` utilities).
- **Notable zero-dep engineering**: Rather than installing `jspdf` or `pdf-lib`, `v2` writes standards-compliant PDF 1.4 bytes directly using `TextEncoder` and `Uint8Array`.

### 2.5 Implementation Patterns & Approaches

- **Strategy-style format dispatch**: Each format generator shares the exact signature `(expenses, config, summary) => string | Uint8Array`, orchestrated by `buildExportArtifact`.
- **Derived memoized state**: `ExportDrawer` derives `dateScopedCategoryCounts`, `filteredExpenses`, `summary`, and `artifactPreview` via `useMemo` so KPIs, category badges, and file size stay live without duplicating state.
- **Controlled drawer modal pattern**: Accessible `role="dialog"` + `aria-modal="true"` + `aria-labelledby`, backdrop click-to-close, and `Escape` key handler gated by `!isExporting`.

### 2.6 Code Complexity Assessment

- **Library layer (`src/lib/export/`)**: **Medium complexity, very high clarity**. `types.ts`, `filterExpenses.ts`, `csvExporter.ts`, `jsonExporter.ts`, and `index.ts` are crisp, cohesive, and under 95 lines each.
- **`pdfExporter.ts` (307 lines)**: **High low-level complexity**. Manually manages PostScript-like PDF coordinate math (bottom-left origin `792pt` down to `76pt`), string escaping, pagination state, and binary `xref` tables—powerful and dependency-free, but brittle to modify for rich layouts.
- **`ExportDrawer.tsx` (826 lines)**: **High UI component complexity (monolithic)**. Packs format picker, date presets, category matrix, file options, KPI bar, HTML table preview, PDF card preview, raw code preview, and footer actions into a single file. Should be decomposed into 3–4 subcomponents for long-term readability.

### 2.7 Error Handling Approach

- **Proactive validation**:
  - Detects inverted date ranges (`config.startDate > config.endDate`), displays inline validation copy, replaces the preview pane with an error state, and disables the Export CTA.
  - Detects zero matching records (e.g., all categories unchecked or empty date window), renders an empty-state callout, and disables Export.
- **Async exception handling**: `handleExport` wraps `await executeExport(expenses, config)` in `try / catch / finally`, ensuring `isExporting` always resets and calling `onExportError` to surface an error toast to the user.
- **Minor gap**: `catch` discards the actual error details (always showing a generic message) and `buildExportArtifact` inside `useMemo` is not wrapped in `try/catch` (if an unexpected data anomaly threw during preview generation, it would trigger an unhandled React render error).

### 2.8 Security Considerations

- **Filename Sanitization (`sanitizeFilename`)**: Strips extensions (`.csv`/`.json`/`.pdf`) and replaces non-`[a-zA-Z0-9._-]` characters with `-`, collapsing leading/trailing hyphens and falling back to `"expense-report"`.
  - *Minor edge case*: Dots (`.`) are permitted, so an input like `".."` passes through as `".."` (resulting in `"..csv"`—harmless in modern browsers' `download` attribute, which strips path separators, but stripping leading dots is cleaner).
- **CSV Formula Injection (CWE-1236) — Still Vulnerable**: Like `v1`, `csvExporter.ts` escapes quotes/commas/newlines but does not neutralize cells starting with `=`, `+`, `-`, or `@`.
- **PDF Stream Injection — Properly Mitigated**: `escapePdfText` escapes `\`, `(`, and `)` and strips non-printable/non-ASCII bytes, preventing malformed or injected PDF operators inside `(...) Tj` text strings.
- **Data Privacy**: 100% client-side execution; zero network transmission.

### 2.9 Performance Implications

`v2` has several notable **main-thread performance bottlenecks** that will surface as datasets grow:

1. **Keystroke-triggered full artifact regeneration**: `artifactPreview` depends on the entire `config` object (`[isOpen, dateRangeInvalid, filteredExpenses.length, expenses, config]`). Typing a single character in the **Custom Filename** input mutates `config.filename`, which triggers `buildExportArtifact` synchronously—re-filtering all expenses, recomputing summaries, and **regenerating the entire CSV/JSON string or PDF `Uint8Array` + `Blob` on every keystroke**.
2. **Duplicate filtering & serialization**:
   - `ExportDrawer` runs `filterExpensesForExport` once for `dateScopedCategoryCounts`, a second time for `filteredExpenses`, and a **third time** inside `buildExportArtifact(expenses, config)`.
   - Clicking **Export** calls `executeExport`, which invokes `buildExportArtifact` **again** instead of downloading the already-computed `artifactPreview.blob`.
3. **Unbounded Raw Preview DOM**: Table preview caps rendering at `PREVIEW_ROW_LIMIT = 50`, whereas Raw Output mode renders the **entire** `artifactPreview.rawPreview` CSV/JSON string inside a `<pre>` block with no truncation—potentially freezing the browser on thousands of records.
4. **Artificial UI delay**: `executeExport` hardcodes a `420ms` `setTimeout` sleep before generating the file so the loading spinner is visible.
5. **Uncompressed PDF streams**: `pdfExporter.ts` writes uncompressed ASCII PDF content streams (no `/FlateDecode`), making multi-hundred-page PDFs significantly larger than compressed output.

### 2.10 Extensibility & Maintainability Factors

- **Strengths**:
  - Adding a new format (e.g., XLSX, Markdown, QIF/OFX) is straightforward: add an entry to `EXPORT_FORMATS`, write a pure `xyzExporter.ts`, and add one branch in `buildExportArtifact` (or switch to a registry map `Record<ExportFormat, ExporterFn>`).
  - Clean separation of pure `src/lib/export/` modules makes automated unit testing easy.
- **Maintainability Debt**:
  - `ExportDrawer.tsx` (826 lines) needs splitting (`ExportConfigPanel`, `ExportPreviewPane`, `ExportFooter`).
  - `Header.tsx` still names its callback prop `onExportCsv` even though it opens the multi-format drawer.
  - `src/lib/format.ts` retains unused `buildExpensesCsv` / `downloadCsv`.
  - Custom PDF writer in `pdfExporter.ts` will become hard to maintain if users request Unicode/international scripts, text wrapping, charts, or right-aligned currency columns.

### 2.11 Technical Deep Dive (`v2`)

- **How export works technically**: Opening the drawer initializes local `ExportConfig`. Memoized selectors compute filtered records, summary KPIs, and a live `buildExportArtifact` payload (for exact byte size and raw preview). Clicking Export invokes async `executeExport`, which waits 420ms, builds the `Blob`, downloads it via a temporary `<a>`, and returns `ExportResult` (`filename`, `format`, `recordCount`, `byteSize`) for inline confirmation and toast feedback.
- **File generation approaches**:
  - **CSV**: RFC 4180 escaping, optional `TOTAL` row, UTF-8 BOM (`\uFEFF`), CRLF line endings.
  - **JSON**: Structured `{ meta, expenses }` envelope with `JSON.stringify(payload, null, 2)` and 2-decimal numeric rounding.
  - **PDF**: Direct PDF 1.4 binary generation (`Uint8Array`) with exact `TextEncoder` byte-offset `xref` table, Letter media box (`612 × 792 pt`), Type1 Helvetica/Helvetica-Bold, KPI boxes, and paginated tables.
- **User interaction handling**: Non-blocking slide-over drawer with numbered 4-step configuration pane on the left, live KPIs + Table/Raw preview on the right, date presets (`All Dates`, `This Month`, `Last 30d`, `Last 90d`, `This Year`), category toggle cards with live date-scoped counts, Reset button, inline download status, and disabled controls during export.
- **State management patterns**: `page.tsx` owns only `isExportOpen`; `ExportDrawer` encapsulates `config`, `previewMode`, `isExporting`, and `lastExported`. Note that `config` persists across open/close cycles (since `ExportDrawer` stays mounted while returning `null`), and does *not* inherit the dashboard's active `ExpenseFilters`.
- **Edge cases handled & remaining gaps**:
  - *Handled*: Empty category selection, inverted date ranges, zero matches, empty/special-character filenames, Escape/backdrop dismissal blocked while exporting, multi-page PDF breaks, UTF-8 BOM in CSV.
  - *Gaps*:
    - **PDF Unicode Stripping**: `escapePdfText` replaces every non-ASCII character (`[^\x20-\x7E]`) except curly quotes/dashes with `?`. Accented letters (`Café`), non-USD currency symbols (`€`, `£`), emoji, and non-Latin scripts render as `?` in the PDF.
    - **PDF Proportional Font Truncation & Alignment**: `truncateText(description, 44)` uses character count rather than glyph width (wide characters like `W`/`M` can overlap the Amount column at `x = 492`), and amounts are left-aligned rather than right-aligned.
    - **PDF Summary Row Orphan Page**: If `includeSummaryRow` triggers a page break (`y < 76`), the new page lacks the continuation header and table header, placing the `TOTAL` line directly at `y = 720`.
    - **PDF UTC vs Local Date Mismatch**: `pdfExporter.ts` stamps `Generated YYYY-MM-DD` using UTC (`toISOString().slice(0, 10)`), whereas the default filename in `ExportDrawer` uses local `getTodayISO()`.
    - **PDF Binary Comment Encoding**: `encoder.encode("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n")` UTF-8 encodes `\xFF` into two bytes (`0xC3 0xBF`) each (8 high-bit bytes instead of 4). Offsets remain valid because `headerBytes.length` is used, so PDF readers accept it, though `Uint8Array.from([0x25, 0xFF, ...])` is cleaner.

---

## 3. Branch Analysis: `feature-data-export-v3` (Cloud-Integrated Export & Sync Hub)

**Commits**:
- `853b1c9` — *"Add cloud-integrated export and sync hub (v3) with templates, integrations, email, QR sharing, schedules, and history"*
- `6c6a92b` — *"docs: record expense tracker prompts and Best-of-N findings"*

**Net Diff vs `main`**: 11 files changed (10 code files + `NOTES.md`), **+3,043 insertions / -26 deletions** (+2,850 / -26 code lines)

### 3.1 Files Created / Modified

| Status | File Path | Lines | Summary |
| :--- | :--- | ---: | :--- |
| **Created** | `exercises/01-expense-tracker/src/lib/cloudExport/types.ts` | 106 | Complete domain model: `ExportTemplate`, `CloudIntegration`, `BackupSchedule`, `ShareLink`, `ExportHistoryItem`, `CloudExportState`. |
| **Created** | `exercises/01-expense-tracker/src/lib/cloudExport/storage.ts` | 130 | `localStorage` persistence (`expense-tracker:v3:cloud-export`) and realistic seeded initial state (pre-connected Google Sheets, 1 monthly schedule, 2 history entries). |
| **Created** | `exercises/01-expense-tracker/src/lib/cloudExport/templates.ts` | 208 | Three purpose-built CSV report generators (`tax-report`, `monthly-summary`, `category-analysis`) and `triggerCsvDownload`. |
| **Created** | `exercises/01-expense-tracker/src/lib/cloudExport/qrMatrix.ts` | 109 | Deterministic 25×25 QR-style SVG matrix generator (visual simulation using FNV-1a + xorshift32 hash) and SVG markup builder. |
| **Created** | `exercises/01-expense-tracker/src/hooks/useCloudExport.ts` | 444 | Central React hook orchestrating state, `localStorage` persistence, simulated async cloud jobs (`activeJobs`), template downloads, integrations, email, share links, schedules, and audit history. |
| **Created** | `exercises/01-expense-tracker/src/components/cloudExport/CloudExportHub.tsx` | 1,084 | Full-screen SaaS modal hub with left sidebar navigation across 6 views: Templates, Integrations, Email Delivery, Share & QR, Auto-Backups, and Export History. |
| **Created** | `exercises/01-expense-tracker/src/components/cloudExport/IntegrationsPanel.tsx` | 429 | Featured Google Sheets live-sync card, simulated OAuth connect mini-dialog, and Dropbox / OneDrive / Notion integration grid. |
| **Created** | `exercises/01-expense-tracker/src/components/cloudExport/QrCodeCard.tsx` | 183 | Shareable link card rendering inline SVG QR graphic, SVG download, clipboard copy, expiration/PIN badges, and link revocation. |
| **Modified** | `exercises/01-expense-tracker/src/app/page.tsx` | +127 / -18 | Wired `useCloudExport()`, added a **Cloud Sync & Sharing** quick-actions bar on the Dashboard overview, and passed 21 props into `<CloudExportHub />`. |
| **Modified** | `exercises/01-expense-tracker/src/components/Header.tsx` | +29 / -9 | Replaced `Export CSV` button with animated **Cloud Hub** status button displaying live pulsing connectivity dot, spinning `Syncing...` state, and connected service badge. |
| **Created** | `exercises/01-expense-tracker/NOTES.md` | 193 | Project learning notes and prompt archive (non-runtime documentation). |

### 3.2 Code Architecture Overview

`v3` introduces a **mini-application / SaaS hub architecture** with a dedicated stateful hook, local persistence layer, domain library, and multi-view modal workspace:

```text
Header.tsx ("Cloud Hub" + live status badge)
Dashboard Quick-Actions Bar (Sheets / Share QR / Auto-Backup / History)
   └─ opens specific HubSection ──▶ CloudExportHub.tsx (6-view SaaS modal, 21 props)
                                       ├── Templates view ──▶ templates.ts (real CSV download)
                                       ├── IntegrationsPanel.tsx (simulated OAuth & sync)
                                       ├── Email Delivery view (simulated relay)
                                       ├── Share & QR view ──▶ QrCodeCard.tsx ──▶ qrMatrix.ts
                                       ├── Schedules view (simulated cron + manual Run Now)
                                       └── History view (capped 40-item audit log + Re-export)
                                              ▲
                                              │ state & async actions
                                       useCloudExport.ts (hook + activeJobs counter)
                                              │
                                       storage.ts (localStorage: expense-tracker:v3:cloud-export)
```

**Critical Architectural Distinction (Real vs. Simulated)**:
- **Real, working functionality**: Purpose-built CSV report generation & local download (`Tax Report`, `Monthly Summary`, `Category Analysis`), SVG QR graphic download, clipboard URL copy, and persistent local state/history in `localStorage`.
- **Simulated / Mocked functionality**: OAuth authorization, Google Sheets / Dropbox / OneDrive / Notion syncs, email delivery, shareable URL hosting (`https://share.ledgerflow.app/s/...`), recurring background cron execution, Cloud Vault 5 GB quota meter, and QR data encoding (visual pattern only—**not** ISO/IEC 18004 scannable).

### 3.3 Key Components & Responsibilities

- **`src/lib/cloudExport/templates.ts`**: Transforms raw `Expense[]` into domain-specific analytical views:
  1. **Tax Report**: Ascending date-sorted itemized ledger enriched with a `Tax Tag` column via `TAX_TAG_MAP`.
  2. **Monthly Summary**: Groups by `YYYY-MM`, calculates transaction count, total spend, average transaction, and highest-spend category per month.
  3. **Category Analysis**: Aggregates across all 6 `EXPENSE_CATEGORIES` (sorted by total descending) with count, total, percentage share, average, and max expense.
- **`src/hooks/useCloudExport.ts`**: Single source of truth for cloud export state; tracks concurrent async jobs via `activeJobs`, logs every action to a capped 40-item `history` array, and synchronizes all updates to `localStorage`.
- **`src/components/cloudExport/CloudExportHub.tsx`**: 6-tab SaaS workspace coordinating template preview/selection, email form, share-link creation, schedule management, and history log.
- **`src/components/cloudExport/IntegrationsPanel.tsx`**: Renders the primary Google Sheets sync form (spreadsheet name, worksheet tab, template selector, append/new radio, auto-sync toggle) plus 3 secondary cloud provider cards and an inline simulated OAuth email prompt.
- **`src/components/cloudExport/QrCodeCard.tsx`**: Renders the 25×25 SVG matrix, handles `navigator.clipboard.writeText`, downloads standalone `.svg`, and exposes link revocation.
- **`src/lib/cloudExport/qrMatrix.ts`**: Places QR-like finder, alignment, and timing patterns on a 25×25 boolean grid and fills remaining cells using an FNV-1a hash + xorshift32 PRNG.

### 3.4 Libraries & Dependencies Used

- **Third-party libraries**: None added (reuses `lucide-react` extensively — ~20 icons across the Cloud Hub components).
- **Browser APIs**: `localStorage`, `Blob`, `URL.createObjectURL`, `URL.revokeObjectURL`, `navigator.clipboard.writeText`, `window.setTimeout`.

### 3.5 Implementation Patterns & Approaches

- **Custom hook as feature store (`useCloudExport`)**: Mirrors `useExpenses` by encapsulating state, derived counters (`connectedCount`, `activeSchedulesCount`), and memoized action callbacks.
- **Deep-linking into modal sections**: `page.tsx` exposes `openCloudHub(section)` so dashboard quick-action buttons jump directly to `"integrations"`, `"share"`, `"schedules"`, or `"history"`.
- **Optimistic/animated job tracking**: `activeJobs` integer counter drives global spinners in both `Header.tsx` and the `CloudExportHub` top bar.
- **Unfinished wiring / UI-only state**:
  - `sheetMode` (`"append" | "new"`) in `IntegrationsPanel.tsx` is stored in local component state but never passed to `onSyncNow`.
  - `autoSync` is persisted on each `CloudIntegration`, but `useExpenses` mutations (`addExpense`/`updateExpense`/`deleteExpense`) never trigger automatic syncs.
  - The sidebar `Cloud Vault` progress bar uses a hardcoded Tailwind width (`w-4`) instead of computing a percentage from `totalVaultKb`.

### 3.6 Code Complexity Assessment

- **Overall Complexity**: **Very High** (+2,850 lines of production code across 10 files).
- **Monolithic UI Hub**: `CloudExportHub.tsx` is **1,084 lines** long and accepts **21 props** (heavy prop drilling from `page.tsx`), mixing 5 distinct views, 3 independent form state clusters, and navigation chrome in one component.
- **Hook Complexity**: `useCloudExport.ts` (444 lines) handles 5 distinct domains (templates, integrations, email, share links, schedules/history) in a single hook.

### 3.7 Error Handling Approach

`v3` has the **weakest error handling** relative to its code size:

- **Silent storage failures**: `saveCloudState` catches and silently ignores `localStorage` errors (`catch { // Ignore storage quota errors in demo mode }`), whereas `useExpenses` surfaces storage errors to a visible alert banner.
- **No schema validation on load**: `loadCloudState` only checks `Array.isArray(...)` on top-level arrays, without validating individual objects (corrupt entries in `localStorage` can cause runtime crashes when calling `.toLocaleString()` or `.toFixed()`).
- **Missing `try/catch/finally` in async actions**: None of the async methods in `useCloudExport.ts` (`connectIntegration`, `syncIntegration`, `sendEmailExport`, `createShareLink`, `runScheduleNow`) or their callers in `CloudExportHub.tsx` wrap work in `try/catch/finally`. If any step throws (or if real API calls are plugged in later), `activeJobs`, `isSendingEmail`, `isCreatingLink`, and `runningScheduleId` will remain permanently stuck in loading states.
- **Weak email validation**: Line 193 of `CloudExportHub.tsx` checks `!/^[^\s@]+@[^\s@]+\.[^\s@]+/.test(trimmed.split(",")[0].trim())`:
  - Missing end-of-string anchor (`$`), so `"alice@example.com invalid garbage"` passes.
  - Only validates the *first* comma-separated recipient; invalid 2nd/3rd recipients are accepted silently.
- **Clipboard error swallowing**: `navigator.clipboard.writeText(link.url).catch(() => {})` silently swallows clipboard permission errors yet still displays `"Copied"` and pushes the `"Share link copied to clipboard."` toast!
- **No `expenses.length === 0` guard on History Re-export**: Clicking `Re-export` in the History view triggers a download even when `expenses` is empty (producing a header-only or zeroed CSV), whereas other views disable buttons when `expenses.length === 0`.

### 3.8 Security Considerations

Because `v3` introduces sharing, passcodes, OAuth UX, and external destinations, its security surface is vastly larger than `v1` or `v2`:

- **Plaintext PIN / Passcode Storage & Exposure**: Share link passcodes (`link.passcode`, defaulting to `"2026"`) are stored in plaintext in `localStorage` and rendered openly in the UI (`PIN: 2026`). In a production backend, passcodes must be salted/hashed server-side and never returned in plaintext.
- **Non-Cryptographic Share Tokens**: `token = Math.random().toString(36).slice(2, 10)` yields ~41 bits of predictable PRNG output rather than cryptographically secure randomness (`crypto.getRandomValues` / `crypto.randomUUID`).
- **CSV Formula Injection (CWE-1236) — Vulnerable**: `templates.ts` (`escapeCsv`) does not neutralize leading `=`, `+`, `-`, or `@` characters in expense descriptions before CSV export or email/cloud attachment.
- **Misleading Security & Functionality Signals (UX Trust Risk)**:
  - The UI claims *"an instant scannable QR code"*, *"Cloud Connected"*, and *"Delivered ... to [email]"*, while the QR code is a **non-scannable decorative hash** and no real network delivery occurs. Without explicit "Demo / Simulated" banners on every simulated surface (currently only the OAuth mini-dialog and Google Sheet banner mention "Simulated"), users could falsely assume backups were safely stored off-device or emailed to an accountant.
- **Production Backend Requirements**: Turning `v3` into a real cloud system would require server-side Next.js Route Handlers / backend services, encrypted OAuth token storage (never in browser `localStorage`), CSRF/state validation for OAuth callbacks, rate-limited SMTP/transactional email relay, real signed snapshot storage with server-enforced TTL/revocation, and a background job queue (e.g., cron/worker) for schedules.

### 3.9 Performance Implications

- **Hydration Mismatch Risk (SSR Bug)**: `useCloudExport.ts` initializes state via `useState<CloudExportState>(() => loadCloudState())` and also reloads inside `useEffect`. Because `Header.tsx` and `page.tsx` immediately render `cloud.connectedCount`, `cloud.activeSchedulesCount`, and `cloud.state.history.length`, SSR renders the default seed (`1 connected`, `1 schedule`, `2 history`) while the client's first render reads `localStorage` synchronously—triggering a **React 18 hydration mismatch** whenever saved state differs from defaults (and even on first visit due to `Date.now()` timestamps in `createInitialCloudState()`).
- **Stack Overflow Risk on Large Datasets**: In `templates.ts` (`category-analysis`), `Math.max(...matching.map((e) => e.amount))` spreads the entire category array onto the JS call stack. On very large datasets (~100k+ expenses in a single category), this throws `RangeError: Maximum call stack size exceeded`. A simple `reduce` loop is $O(N)$ with $O(1)$ stack space.
- **Unnecessary Computation While Closed**: In `CloudExportHub.tsx`, `useMemo(() => generateTemplateOutput(selectedTemplate, expenses), [selectedTemplate, expenses])` runs **even when `isOpen === false`** because `if (!isOpen) return null` sits *after* the hook! Every expense add/edit/delete on the main dashboard re-serializes the full CSV template in the background.
- **Artificial Latency**: Five separate `setTimeout` delays (`500ms`–`950ms`) simulate cloud latency.
- **DOM Overhead in `QrCodeCard`**: Renders up to ~300+ individual React `<rect>` elements per share link card; acceptable for a few links, though a single `<path>` would be far lighter if many links accumulate.

### 3.10 Extensibility & Maintainability Factors

- **Strengths**:
  - **Templates concept (`templates.ts`)** is genuinely valuable and cleanly encapsulates analytical aggregations (`Tax Report`, `Monthly Summary`, `Category Analysis`) that neither `v1` nor `v2` offers.
  - Domain types in `src/lib/cloudExport/types.ts` provide a solid blueprint for a future backend API contract.
- **Maintainability Debt**:
  - **21-prop interface** on `CloudExportHub.tsx` and 1,084-line component body make refactoring painful; introducing React Context (or splitting each section into its own subcomponent consuming `useCloudExport`) is essential.
  - **React State Updater Anti-Pattern in `useCloudExport.ts`**: Lines 182–198 of `syncIntegration` mutate outer local variables (`serviceName`, `resolvedTarget`) *inside* a `setState(prev => ...)` callback and read them immediately afterward for `appendHistory` and the return object. Under React 18 automatic batching / StrictMode, functional state updaters may run *after* the enclosing function continues, causing `serviceName` to silently stay `"Cloud Service"` and `resolvedTarget` to stay `""`!
  - **Dead code**: Unused `qrMatrixToSvgString(matrix: boolean[])` stub in `qrMatrix.ts` (lines 83–85) and unused `buildExpensesCsv`/`downloadCsv` in `src/lib/format.ts`.
  - **No filtering or multi-format export**: Despite its size, `v3` lacks `v2`'s date-range/category filtering, custom filename input, JSON output, and PDF report generation (every template is CSV-only, even though `ExportTemplate.recommendedFormat` lists `"CSV" | "JSON"`).

### 3.11 Technical Deep Dive (`v3`)

- **How export works technically**:
  - *Local template downloads*: `downloadTemplate` calls `generateTemplateOutput(templateId, expenses)` to compute a transformed CSV, triggers `triggerCsvDownload` (prepending UTF-8 BOM `\uFEFF`), and appends an `ExportHistoryItem`.
  - *Cloud sync / email / share / schedules*: All compute the CSV via `generateTemplateOutput` (solely to measure `byteSize`), increment `activeJobs`, await a simulated `setTimeout` (`500`–`950ms`), update `CloudExportState` in React state + `localStorage`, and append a history record.
- **File generation approach**:
  - CSV-only for expense data (3 schema templates: itemized + tax tags, monthly rollup, category statistics).
  - SVG file download for QR cards (`buildQrSvgMarkup`, `image/svg+xml`).
  - *Subtle bug*: `generateTemplateOutput` measures `byteSize: new Blob([csv]).size` *before* `triggerCsvDownload` prepends the 3-byte UTF-8 BOM (`"\uFEFF" + csv`), so reported file sizes are 3 bytes smaller than actual downloaded files.
- **User interaction handling**:
  - Entry via animated Header **Cloud Hub** button or Dashboard **Cloud Sync & Sharing** quick-actions bar.
  - Desktop sidebar + mobile horizontal scrollable tab bar switching across 6 sections inside a `90vh` centered modal.
  - `Escape` closes the modal (even while jobs are running—unlike `v2`, which locks dismissal while exporting).
- **State management patterns**:
  - Global feature hook `useCloudExport()` instantiated at `page.tsx` and prop-drilled down into `Header`, the Dashboard status strip, and `CloudExportHub`.
  - Ephemeral form states (`emailTo`, `shareTitle`, `schedName`, `sheetName`, etc.) live inside `CloudExportHub` and `IntegrationsPanel`.
  - `localStorage` persistence under `expense-tracker:v3:cloud-export` with history capped at 40 items (`slice(0, 40)`).
- **Edge cases handled & remaining gaps**:
  - *Handled*: Empty `expenses` disables most export/sync/email/share/run actions; `revoked` share links grey out and hide copy/download/revoke buttons; `formatRelative` clamps negative clock skew with `Math.max(0, ...)`; empty states rendered for share links and history.
  - *Gaps*: Fake non-scannable QR codes; SSR hydration mismatch in `useCloudExport`; state-updater side-effect bug in `syncIntegration`; UTC filename date (`toISOString().slice(0, 10)`); History "Re-export" re-exports *current* expenses rather than the historical snapshot and works even when `expenses` is empty; `activeJobs` never decrements on error; `Math.max(...arr)` stack overflow risk; unvalidated secondary email recipients; no actual cron execution for schedules.

---

## 4. Comprehensive Side-by-Side Comparison Matrix

| Evaluation Dimension | `v1` (Simple CSV) | `v2` (Advanced Local Drawer) | `v3` (Cloud & Collaboration Hub) |
| :--- | :--- | :--- | :--- |
| **Core Philosophy** | Zero-friction utility | Power-user local reporting | Modern SaaS connectivity & workflow |
| **Files Changed / Added** | 3 files (1 new, 2 mod) | 9 files (7 new, 2 mod) | 11 files (9 new, 2 mod; incl. `NOTES.md`) |
| **Net Code Delta** | +43 / -8 lines | +1,465 / -16 lines | +2,850 / -26 lines (excl. `NOTES.md`) |
| **External Dependencies Added** | 0 | 0 | 0 |
| **Export Formats (Real)** | CSV | CSV, JSON, PDF 1.4 | CSV (3 analytical templates) + QR SVG |
| **Real vs. Simulated** | 100% Real | 100% Real | ~25% Real (CSV templates, local log) / ~75% Simulated (OAuth, Cloud Sync, Email, Share URLs, QR encoding, Cron) |
| **Filtering & Scoping** | None (always exports all) | Date range + 5 presets + multi-category checkboxes | None (always exports all) |
| **Data Preview** | None | Live Table (50 rows), Raw CSV/JSON, PDF summary card + byte size | Live 8-row template preview table |
| **Custom Filenames** | No (`expenses-YYYY-MM-DD.csv`) | Yes, with `sanitizeFilename` | No (template-based `ledgerflow-<tpl>-YYYY-MM-DD.csv`) |
| **Analytical Templates** | No (raw rows only) | Summary KPIs + optional `TOTAL` row | Yes (Tax Report, Monthly Summary, Category Analysis) |
| **UTF-8 BOM (Excel)** | No | Yes (`\uFEFF`) | Yes on download (`\uFEFF`) |
| **CSV Formula Injection Guard** | No | No | No |
| **Error Handling Maturity** | Basic (empty guard only; no `try/catch`) | Good (inline validation + `try/catch/finally` + toast) | Weak (silent storage catch, unanchored email regex, no `try/catch/finally`) |
| **Known Runtime Bugs / Risks** | UTC date off-by-one; unsorted output | Rebuilds full PDF/CSV on every filename keystroke; PDF drops Unicode to `?`; unbounded raw `<pre>` | SSR hydration mismatch; `setState` outer-var mutation bug; fake non-scannable QR; `Math.max(...arr)` stack risk; runs memo while closed |
| **Architecture Cleanliness** | Simple & clean (single util) | Strongest `lib/` modularity; monolithic 826-line drawer | Broad domain model, but 1,084-line hub + 21-prop drilling |
| **Production Readiness Today** | **High** (with minor fixes) | **High** (best production-ready feature) | **Prototype / Demo Only** (requires full backend + real QR lib) |

---

## 5. Systematic Evaluation Framework & Scoring Rubric

To make an objective adoption decision, score each version (1–5 scale) across weighted engineering and product criteria:

| Criterion | Weight | `v1` Score | `v2` Score | `v3` Score | Rationale |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **1. Functional Completeness (Working End-to-End)** | 20% | 2.5 | **4.8** | 2.5 | `v2` delivers real CSV, JSON, and multi-page PDF with filters & preview. `v3` has broad UI scope but most cloud/sharing features are simulated. |
| **2. User Experience & Polish** | 20% | 3.0 | **4.7** | 4.2 | `v1` is fastest for 1-click CSV; `v2` balances clarity, live feedback, and zero deception; `v3` looks polished like a SaaS app but misleads on QR/delivery. |
| **3. Code Architecture & Modularity** | 15% | 4.0 | **4.3** | 2.8 | `v2`'s `src/lib/export/` pipeline is clean and testable (only `ExportDrawer.tsx` needs splitting). `v3` suffers from 21-prop drilling and a 1,084-line hub. |
| **4. Reliability, Edge Cases & Error Handling** | 15% | 3.0 | **4.0** | 2.0 | `v2` handles date validation, empty states, and async errors cleanly. `v3` has SSR hydration, `setState` mutation, and unhandled async failure risks. |
| **5. Security & Trustworthiness** | 10% | 3.2 | **3.8** | 1.8 | All three lack CSV formula neutralization. `v3` additionally stores plaintext PINs, uses `Math.random()` tokens, and draws fake QR codes. |
| **6. Performance & Scalability** | 10% | **4.5** | 3.0 | 2.5 | `v1` has near-zero overhead. `v2` regenerates artifacts on filename keystrokes. `v3` computes templates while closed and spreads into `Math.max`. |
| **7. Extensibility & Maintainability** | 10% | 2.5 | **4.5** | 3.2 | `v2`'s typed format strategy cleanly accepts new formats and templates with minimal refactoring. |
| **Weighted Total (out of 5.0)** | **100%** | **3.17** | **4.27** | **2.79** | **`v2` is the clear primary foundation**; select ideas from `v1` and `v3` elevate it further. |

---

## 6. Recommendation: Adopting & Combining the Best of All Three

Rather than picking one branch verbatim, the optimal engineering path is to **adopt `v2` as the core architecture**, preserve **`v1`'s zero-friction speed** as a secondary quick action, and selectively **port `v3`'s working analytical templates and local export history**—leaving simulated cloud integrations out until real backend infrastructure exists.

### Recommended Hybrid Blueprint ("v2.5 Production Export System")

1. **Core Foundation (from `v2`)**:
   - Adopt `src/lib/export/` (`types.ts`, `filterExpenses.ts`, `csvExporter.ts`, `jsonExporter.ts`, `pdfExporter.ts`, `index.ts`) and the slide-over `ExportDrawer` workflow.
   - **Immediate fixes to `v2` before merging**:
     - Remove `filename` from the `artifactPreview` memo dependencies (or compute filename separately) so typing a filename does **not** regenerate CSV/JSON/PDF bytes on every keystroke.
     - Reuse the already-built `artifactPreview.blob` inside `executeExport` (and remove the artificial `420ms` delay, or reduce it to a non-blocking microtask).
     - Truncate `rawPreview` (e.g., first 200 lines / 50 KB) to prevent DOM freezes on large datasets.
     - Split `ExportDrawer.tsx` (826 lines) into `ExportConfigPanel`, `ExportPreviewPane`, and `ExportFooter`.
     - Offer an option to **"Use current dashboard filters"** alongside custom export filters so users aren't forced to re-enter filters they already applied.
     - Replace `pdfExporter.ts` with `pdf-lib` or `jspdf` + `jspdf-autotable` if international/Unicode descriptions or wrapped multi-line descriptions are required; if keeping the zero-dep PDF writer, fix UTC date stamp, right-align amounts, and add header rendering on summary-only overflow pages.

2. **Quick-Action Convenience (from `v1`)**:
   - Provide a **Split Button** in `Header.tsx`: primary click opens the `ExportDrawer` (or triggers 1-click quick CSV export), with a quick dropdown option for *"Quick CSV (All)"* vs *"Advanced Export..."*—giving casual users `v1`'s 1-click speed without sacrificing `v2`'s power.

3. **Analytical Templates & Local History (from `v3`)**:
   - Port `v3`'s **`Tax Report`**, **`Monthly Summary`**, and **`Category Analysis`** transformations (`src/lib/cloudExport/templates.ts`) as a **"Report Preset / Schema"** selector inside `v2`'s `ExportDrawer`, allowing those templates to benefit from `v2`'s date/category filters AND export in CSV, JSON, or PDF!
   - Fix `Math.max(...arr)` in `Category Analysis` using a safe loop/`reduce`.
   - Port `v3`'s **local Export History log** (fixing SSR hydration by loading inside `useEffect`, adding schema validation like `src/lib/storage.ts`, and surfacing storage errors) as a lightweight tab or collapsible drawer section.

4. **Cross-Cutting Hardening (All Branches)**:
   - **Fix CSV Formula Injection (CWE-1236)**: Prefix string cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) or tab before quoting in `escapeCsvCell`.
   - **Standardize local dates**: Replace all `new Date().toISOString().slice(0, 10)` calls with `getTodayISO()` from `src/lib/format.ts`.
   - **Delete dead code**: Remove the unused `buildExpensesCsv` and `downloadCsv` from `src/lib/format.ts` and rename `Header`'s `onExportCsv` prop to `onOpenExport`.
   - **Defer Cloud / Sharing until Backend Exists**: Do not ship `v3`'s simulated OAuth, email relay, fake `share.ledgerflow.app` URLs, or non-scannable `qrMatrix.ts` in a production build. When ready to implement real cloud sharing, add server-side Next.js API routes, real OAuth 2.0 (e.g., Google Sheets API), a real ISO/IEC 18004 QR library (e.g., `qrcode`), cryptographic share tokens (`crypto.randomBytes`), and server-hashed passcodes.
