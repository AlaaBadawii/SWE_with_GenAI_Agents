# Hybrid Export System Reference

This document details the architecture, public module API, report templates, format serializers, security protections, and extension points of LedgerFlow's client-side hybrid export system (`exercises/01-expense-tracker/src/lib/export/` and `src/components/export/`).

> For the comparative analysis of the three earlier prototype branches (`v1`, `v2`, `v3`) that informed this design, see [`code-analysis.md`](../../code-analysis.md).

---

## Design Overview

The hybrid export system combines:

1. **One-click Quick CSV exports** from the split button in [`Header.tsx`](../../src/components/Header.tsx) (`Quick CSV (All)` and `Quick CSV (Filtered)` when dashboard filters are active).
2. **Multi-format Advanced Export Drawer** ([`ExportDrawer.tsx`](../../src/components/export/ExportDrawer.tsx)) supporting **CSV**, **JSON**, and **PDF 1.4**, **4 report templates**, independent date/category filtering, optional dashboard filter sync, custom filenames, optional summary rows, live preview, and **local export history**.
3. **Zero external export dependencies**: CSV, JSON, and PDF 1.4 binary generation run 100% client-side using standard Web APIs (`Blob`, `URL.createObjectURL`, `TextEncoder`, `Uint8Array`).

### Export Data Pipeline

```mermaid
flowchart LR
    Expenses["Expense[]"] --> Filter["filterExpensesForExport()"]
    Filter --> Summary["computeExportSummary()"]
    Filter --> Template["buildTabularReport(templateId)"]
    Summary --> Template
    Template --> Dispatch{"config.format"}
    Dispatch -- csv --> CSV["generateCsvContent()<br/>UTF-8 BOM + CWE-1236 guard"]
    Dispatch -- json --> JSON["generateJsonContent()<br/>{ meta, records }"]
    Dispatch -- pdf --> PDF["generatePdfBytes()<br/>PDF 1.4 + Helvetica Type1"]
    CSV --> Artifact["ExportArtifact<br/>(Blob, byteSize, report, rawPreview)"]
    JSON --> Artifact
    PDF --> Artifact
    Artifact --> Preview["ExportPreviewPane<br/>(Table / Raw / PDF Card)"]
    Artifact --> Download["triggerBlobDownload()<br/>(reuses built Blob)"]
    Download --> History["useExportHistory.recordExport()<br/>(localStorage, max 40)"]
```

---

## Module Map (`src/lib/export/`)

Public orchestration helpers and exports from `types.ts`, `filterExpenses.ts`, `templates.ts`, and `historyStorage.ts` are re-exported from [`src/lib/export/index.ts`](../../src/lib/export/index.ts); the format serializers (`csvExporter.ts`, `jsonExporter.ts`, `pdfExporter.ts`) are internal modules invoked by `buildExportArtifact`.

| File | Responsibility | Key Exports |
| :--- | :--- | :--- |
| [`types.ts`](../../src/lib/export/types.ts) | Contracts, format/template registries, filename sanitization | `ExportFormat`, `ExportTemplateId`, `ExportConfig`, `ExportSummary`, `ExportResult`, `ExportHistoryEntry`, `FormatMetadata`, `ExportTemplateMeta`, `TabularReport`, `EXPORT_FORMATS`, `EXPORT_TEMPLATES`, `getFormatMeta`, `getTemplateMeta`, `sanitizeFilename` |
| [`filterExpenses.ts`](../../src/lib/export/filterExpenses.ts) | Date/category filtering, summary stats, byte formatting | `filterExpensesForExport`, `computeExportSummary`, `formatBytes` |
| [`templates.ts`](../../src/lib/export/templates.ts) | Transforms `Expense[]` into a format-agnostic `TabularReport` | `buildTabularReport` |
| [`csvExporter.ts`](../../src/lib/export/csvExporter.ts) | RFC 4180 CSV serializer with UTF-8 BOM & formula-injection guard | `escapeCsvCell`, `generateCsvContent` |
| [`jsonExporter.ts`](../../src/lib/export/jsonExporter.ts) | Structured `{ meta, records }` JSON serializer | `generateJsonContent` |
| [`pdfExporter.ts`](../../src/lib/export/pdfExporter.ts) | Dependency-free PDF 1.4 binary writer | `generatePdfBytes` |
| [`historyStorage.ts`](../../src/lib/export/historyStorage.ts) | Validated `localStorage` persistence for export audit log | `EXPORT_HISTORY_STORAGE_KEY`, `MAX_HISTORY_ENTRIES`, `loadExportHistory`, `saveExportHistory` |
| [`index.ts`](../../src/lib/export/index.ts) | Orchestration, preview truncation, Blob download, quick CSV | `RAW_PREVIEW_MAX_LINES`, `RAW_PREVIEW_MAX_CHARS`, `ExportArtifact`, `buildExportArtifact`, `resolveExportFilename`, `triggerBlobDownload`, `quickExportCsv` |

---

## Report Templates (`templates.ts`)

Every template transforms filtered `Expense[]` into a unified `TabularReport` (`headers`, `rows`, `rightAlignCols`, `currencyCols`, `colWeights`, optional `summaryRow`, and structured `jsonData`). Because all three serializers consume `TabularReport`, every template works identically across CSV, JSON, and PDF.

| Template ID | Display Name | Sort Order | Columns | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `detailed` | **Detailed Ledger** | `date DESC, createdAt DESC` | `Date`, `Category`, `Description`, `Amount (USD)` | Default template; also used by `quickExportCsv`. |
| `tax-report` | **Tax Report** | `date ASC, createdAt ASC` | `Date`, `Category`, `Tax Tag`, `Description`, `Amount (USD)` | Maps each category via `TAX_TAG_MAP` (see below). |
| `monthly-summary` | **Monthly Summary** | `month DESC` (`YYYY-MM`) | `Month`, `Transactions`, `Total Spend`, `Avg Transaction`, `Top Category` | Aggregates by `YYYY-MM`; identifies top spending category per month. |
| `category-analysis` | **Category Analysis** | `totalSpend DESC` | `Category`, `Transactions`, `Total Spend`, `Share (%)`, `Average`, `Max Expense` | Includes all 6 `EXPENSE_CATEGORIES` (even categories with `0` matching records); computes max iteratively in $O(N)$ time and $O(1)$ stack space. |

### Tax Tag Mapping (`TAX_TAG_MAP`)

| Category | Tax Tag |
| :--- | :--- |
| `Food` | `Meals & Sustenance` |
| `Transportation` | `Travel & Commute` |
| `Entertainment` | `Discretionary / Client` |
| `Shopping` | `Supplies & Equipment` |
| `Bills` | `Utilities & Communications` |
| `Other` | `Miscellaneous` |

---

## Format Serializers

### CSV (`csvExporter.ts`)

- **RFC 4180 Quoting**: Any cell containing `,`, `"`, `\n`, or `\r` is wrapped in double quotes with internal `"` doubled (`""`).
- **Line Endings & Encoding**: Rows are joined with CRLF (`\r\n`) and prefixed with a UTF-8 BOM (`\uFEFF`) so Microsoft Excel on Windows/macOS detects UTF-8 characters automatically.
- **CSV Formula Injection Protection (CWE-1236)**: `escapeCsvCell` checks string values against `/^[\t\r]*[=+\-@]|^[\t\r]/` (excluding pure numbers/percentages like `-12.50` or `10.0%`) and prefixes potentially executable spreadsheet formulas with a single quote (`'`).
- **Summary Row**: Appends `report.summaryRow` when `includeSummaryRow` is `true` and `report.summaryRow` is defined.

### JSON (`jsonExporter.ts`)

Produces 2-space indented UTF-8 JSON with the following envelope:

```json
{
  "meta": {
    "application": "LedgerFlow Expense Tracker",
    "template": "detailed",
    "reportTitle": "LedgerFlow Expense Report",
    "exportedAt": "2026-12-23T04:50:00.000Z",
    "filters": {
      "startDate": null,
      "endDate": null,
      "categories": ["Food", "Transportation", "Entertainment", "Shopping", "Bills", "Other"]
    },
    "summary": {
      "recordCount": 15,
      "totalAmount": 1014.43,
      "averageAmount": 67.63,
      "dateRange": { "from": "2026-09-16", "to": "2026-12-23" }
    }
  },
  "records": []
}
```

- `includeSummaryRow` is ignored for JSON (the toggle is hidden in `ExportConfigPanel` when `format === "json"`) because summary metadata is always embedded in `meta.summary`.

### PDF 1.4 (`pdfExporter.ts`)

A dependency-free raw PDF 1.4 generator (`generatePdfBytes`) that outputs a `Uint8Array`:

- **Page Geometry**: US Letter (`612 × 792 pt`), `44 pt` horizontal margins (`524 pt` content width).
- **Fonts**: Built-in PDF Type1 `/Helvetica` (`/F1`) and `/Helvetica-Bold` (`/F2`).
- **Layout**:
  - Indigo header banner with report title, local generation date (`getTodayISO()`), and date filter scope.
  - 3 KPI summary cards (`EXPENSES INCLUDED`, `TOTAL SPENDING`, `AVERAGE EXPENSE`).
  - Subtitle and included categories strip.
  - Proportional column table computed from `report.colWeights` with zebra striping, right-aligned numeric/currency columns, width-estimated truncation (`estimateTextWidth` / `truncateToWidth`), automatic pagination (`y < 76`) with repeated continuation headers (`startContinuationPage`), optional summary row (which also triggers a proper continuation page if needed), and `Page X of Y` footers.
- **Unicode & Escaping**: `normalizePdfAscii` converts smart quotes/dashes, transliterates `€` (`EUR `), `£` (`GBP `), `¥` (`JPY `), strips Unicode combining diacritics via `NFKD` normalization (e.g., `Café` -> `Cafe`), and replaces remaining non-ASCII characters with `?`. `escapePdfText` escapes `\`, `(`, and `)` to prevent PDF stream injection.
- **Binary Framing**: Writes `%PDF-1.4\n` followed by a 4-byte binary comment (`0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a`), numbered PDF objects, exact `TextEncoder`-measured `xref` byte offsets, and `%%EOF`.

> **Known PDF Trade-off**: Built-in Type1 Helvetica supports ASCII only; non-Latin scripts (e.g., Arabic, CJK, Cyrillic) and emoji are replaced with `?`. Content streams are uncompressed ASCII (no `/FlateDecode`).

---

## Orchestration, Performance & Security

### Key Orchestration Functions (`src/lib/export/index.ts`)

- **`buildExportArtifact(filteredExpenses, summary, config)`**: Builds the `TabularReport`, serializes the selected format into a `Blob`, computes exact `byteSize`, and produces a truncated `rawPreview` for CSV/JSON (`null` for PDF). Intentionally omits `filename` from `config` so typing in the custom filename field never re-serializes artifacts.
- **`resolveExportFilename(rawFilename, format)`**: Calls `sanitizeFilename` (strips trailing `.csv`/`.json`/`.pdf`, replaces disallowed characters with `-`, collapses repeated dots, trims leading/trailing dots and hyphens, falls back to `"expense-report"`) and appends the format's extension.
- **`triggerBlobDownload(blob, filename)`**: Creates an object URL, triggers a synthetic `<a download>` click, removes the anchor, and revokes the URL after a `1000 ms` timeout to avoid Safari/WebKit download race conditions.
- **`quickExportCsv(expenses, filenamePrefix)`**: Sorts expenses newest-first (`date DESC, createdAt DESC`), builds a `detailed` CSV with `includeSummaryRow: false`, downloads `${filenamePrefix}-${getTodayISO()}.csv`, and returns an `ExportResult`.

### Performance Safeguards

- **Closed-drawer short-circuiting**: Inside [`ExportDrawer.tsx`](../../src/components/export/ExportDrawer.tsx), `dateScopedCategoryCounts`, `filteredExpenses`, and `artifactState` all bail out immediately when `isOpen === false`.
- **Single-pass artifact reuse**: Clicking **Export** reuses `artifactState.artifact.blob` directly via `triggerBlobDownload` without re-filtering or re-serializing.
- **Bounded preview rendering**: Table preview displays at most `PREVIEW_ROW_LIMIT = 50` rows ([`ExportPreviewPane.tsx`](../../src/components/export/ExportPreviewPane.tsx)); Raw output preview truncates at `RAW_PREVIEW_MAX_LINES = 200` lines or `RAW_PREVIEW_MAX_CHARS = 50_000` characters while always downloading the complete dataset.

---

## UI Component Structure (`src/components/export/`)

| Component | Responsibility |
| :--- | :--- |
| [`ExportDrawer.tsx`](../../src/components/export/ExportDrawer.tsx) | Slide-over modal container (`role="dialog"`, `aria-modal="true"`), local `ExportConfig` state, `Export` / `History` tab switcher, `Escape` & backdrop dismissal (blocked while `isExporting`), dashboard filter sync (`Use dashboard filters`), and download execution. |
| [`ExportConfigPanel.tsx`](../../src/components/export/ExportConfigPanel.tsx) | Left 5-column configuration pane: 1. Report Template, 2. Export Format, 3. Date Range (+ presets `All Dates`, `This Month`, `Last 30d`, `Last 90d`, `This Year` and inline range validation), 4. Categories (multi-select cards with live date-scoped counts), 5. File Options (custom filename + summary row checkbox). |
| [`ExportPreviewPane.tsx`](../../src/components/export/ExportPreviewPane.tsx) | Right 7-column live preview: 3 KPI cards (`Expenses Included`, `Total Amount`, `Exact File Size`), `Table` / `<FORMAT> Output` toggle, scrollable preview table (up to 50 rows), PDF layout summary card, and truncated dark-theme `<pre>` raw viewer. |
| [`ExportHistoryPanel.tsx`](../../src/components/export/ExportHistoryPanel.tsx) | Displays up to 40 persisted local exports (`templateName`, `format`, `source`, `filename`, timestamp, record count, total amount, byte size) with `Clear History` action and dismissible storage error banner. |
| [`ExportFooter.tsx`](../../src/components/export/ExportFooter.tsx) | Sticky footer showing resolved output filename (or inline download confirmation), `Close` button, and `Export N Expenses` CTA. |

---

## Extending the Export System

### Adding a New Report Template

1. Add the new ID to `ExportTemplateId` and register its metadata in `EXPORT_TEMPLATES` in [`src/lib/export/types.ts`](../../src/lib/export/types.ts).
2. Add the ID to `VALID_TEMPLATES` in [`src/lib/export/historyStorage.ts`](../../src/lib/export/historyStorage.ts) so persisted history entries pass validation.
3. Implement a `TabularReport` branch in `buildTabularReport` inside [`src/lib/export/templates.ts`](../../src/lib/export/templates.ts). CSV, JSON, PDF, and the live preview table will pick it up automatically.

### Adding a New Export Format

1. Add the format ID to `ExportFormat` and register its metadata in `EXPORT_FORMATS` in [`src/lib/export/types.ts`](../../src/lib/export/types.ts), and update the extension-stripping regex in `sanitizeFilename`.
2. Add the ID to `VALID_FORMATS` in [`src/lib/export/historyStorage.ts`](../../src/lib/export/historyStorage.ts).
3. Create a serializer module (e.g., `src/lib/export/markdownExporter.ts`) consuming `TabularReport`.
4. Dispatch to the new serializer inside `buildExportArtifact` in [`src/lib/export/index.ts`](../../src/lib/export/index.ts), and add an icon branch in `renderFormatIcon` inside [`src/components/export/ExportConfigPanel.tsx`](../../src/components/export/ExportConfigPanel.tsx).

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Data Model, Validation, and Storage](./data-model-and-storage.md)
- [End-User Guide: Exporting Data](../user/exporting-data.md)
- [Comparative Export Branch Analysis](../../code-analysis.md)
