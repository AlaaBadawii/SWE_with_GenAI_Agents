# Exporting Data & Reports

LedgerFlow lets you download your expenses locally as **CSV** spreadsheets, **JSON** datasets, or formatted **PDF** financial reports from the **Export Expenses** modal.

All file generation happens inside your browser; no expense data is sent over the network.

![Export Expenses Modal](../assets/export-modal.png)

---

## Opening the Export Modal

Click the **Export** button in the top-right header from any tab (**Dashboard**, **Analytics**, or **Expenses**) to open the **Export Expenses** dialog.

> **Automatic filter pre-fill**: If you currently have a category or date range active in the Dashboard/Expenses filter bar, LedgerFlow automatically switches the export scope to **Filter by Date & Category**, copies your active category, date bounds, and sort order, and displays a **Pre-filled from active filters** badge. *(Note: free-text search queries are not carried into the export modal.)*

---

## Step-by-Step Export Workflow

1. **Choose an Export Format (Step 1)**
   - **CSV (`Spreadsheet`)**: Standard comma-separated spreadsheet compatible with Microsoft Excel, Apple Numbers, and Google Sheets. Includes `Date`, `Category`, `Description`, `Amount (USD)`, `Expense ID`, `Created At`, and `Updated At` columns, plus built-in formula-injection neutralization (`=`, `+`, `-`, `@` values are safely prefixed with `'`).
   - **JSON (`Structured`)**: Machine-readable `schemaVersion: "1.0"` document containing `exportedAt`, `currency` (`USD`), active `filters`, optional `summary`, and the full typed `expenses` array for backups or scripts.
   - **PDF (`Report`)**: Print-ready multi-page US Letter report with an indigo LedgerFlow header banner, filter scope strip, optional 4-card Financial Summary and color-coded Category Breakdown table, wrapped Expense Details table, grand total footer, and `Page X of Y` numbering.

2. **Choose a Data Scope (Step 2)**
   - **All Expenses**: Includes every recorded expense regardless of date or category.
   - **Filter by Date & Category**:
     - **Date Range**: Enter **From date** and/or **To date**, or click a quick preset (**All dates**, **This month**, **Last 30d**, **Last 90d**).
     - **Categories**: Click **All Categories** or toggle any combination of the 6 categories (`Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, `Other`).
     - Click **Reset filters** at any time to clear date and category filters inside the modal.

3. **Set Sort Order & Optional Custom Filename**
   - **Sort Order**: Order exported rows by **Newest first**, **Oldest first**, **Highest amount**, or **Lowest amount**.
   - **Custom Filename (optional)**: Leave blank to let LedgerFlow generate a descriptive filename automatically (for example, `ledgerflow-expenses-all-2026-12-25.csv` or `ledgerflow-expenses-food-2026-12-01_to_2026-12-25-2026-12-25.pdf`). If you enter a custom name (up to 80 characters), LedgerFlow strips unsafe characters and appends the correct `.csv`, `.json`, or `.pdf` extension automatically.

4. **Include Financial Summary & Category Breakdown**
   - Checked by default. Leave enabled to embed totals, average/min/max amounts, date coverage, top category, and per-category spending totals in your **CSV**, **JSON**, or **PDF** export. Uncheck it if you only want the raw expense records.

5. **Review the Live Export Preview**
   - Confirm the resolved filename badge and the 4 preview tiles (**Records**, **Total Spending**, **Average**, **Top Category**).

6. **Download**
   - Click **Download CSV**, **Download JSON**, or **Download PDF** in the bottom-right footer.
   - **Expected outcome**: Your browser downloads the file immediately, the modal closes, and a green toast confirms the exported expense count, filename, and file size.

> **Tip**: Press `Escape` or click outside the dialog at any time to close without exporting.

---

## Troubleshooting & Notes

- **Download button is disabled**: Check for one of three conditions:
  1. You have no recorded expenses yet (add an expense or click **Load sample data** in the footer).
  2. Your custom **From date** is later than **To date** (fix the highlighted date field).
  3. Zero expenses match your selected date range and categories (use the inline **Reset filters** or **Export all** buttons in the preview box).
- **Accented or non-English characters in PDF**: Standard Latin accents (such as `Café`) are transliterated cleanly (`Cafe`), and smart quotes/dashes are normalized to ASCII. Non-Latin scripts (such as Arabic, CJK, or emoji) are omitted in PDF output; choose **CSV** or **JSON** to preserve full UTF-8 text.

---

## Related Guides

- [Getting Started with LedgerFlow](./getting-started.md)
- [Managing Expenses](./managing-expenses.md)
- [Using the Analytics Dashboard](./analytics-dashboard.md)
- [Modular Data Export System Reference (Developer)](../dev/export-system.md)
