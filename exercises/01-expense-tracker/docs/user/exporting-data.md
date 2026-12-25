# Exporting Data & Reports

LedgerFlow lets you download your expenses locally as **CSV**, **JSON**, or print-ready **PDF** reports—either in a single click from the header or with full customization and live preview in the **Export Expense Report** drawer.

All file generation happens inside your browser; no expense data is sent over the network.

---

## Option 1: One-Click Quick CSV Export

Use the dropdown chevron (`v`) on the right side of the **Export** button in the header for instant CSV downloads:

- **Quick CSV (All)**: Immediately downloads all recorded expenses sorted newest-first as `ledgerflow-expenses-YYYY-MM-DD.csv`.
- **Quick CSV (Filtered)**: Appears automatically whenever dashboard filters (search, category, or date range) are active, downloading only the matching expenses as `ledgerflow-filtered-expenses-YYYY-MM-DD.csv`.

Quick CSV files include a UTF-8 BOM for clean opening in Microsoft Excel and neutralize spreadsheet formula triggers (`=`, `+`, `-`, `@`) for security. Every Quick CSV download is also recorded in your local **Export History**.

---

## Option 2: Advanced Export Drawer

Click the primary **Export** button in the header (or choose **Advanced Export...** from the dropdown menu) to open the slide-over **Export Expense Report** drawer.

![Export Expense Report Drawer](../assets/export-drawer.png)

### Step-by-Step Workflow

1. **Choose a Report Template (Step 1)**
   - **Detailed Ledger** *(Standard)*: Itemized transaction list sorted newest-first (`Date`, `Category`, `Description`, `Amount (USD)`).
   - **Tax Report** *(CPA Ready)*: Chronological ledger sorted oldest-first with an added `Tax Tag` column (`Meals & Sustenance`, `Travel & Commute`, `Discretionary / Client`, `Supplies & Equipment`, `Utilities & Communications`, `Miscellaneous`).
   - **Monthly Summary** *(Executive)*: Month-by-month rollup (`Month`, `Transactions`, `Total Spend`, `Avg Transaction`, `Top Category`).
   - **Category Analysis** *(Analytics)*: Breakdown across all 6 categories sorted by spend (`Category`, `Transactions`, `Total Spend`, `Share (%)`, `Average`, `Max Expense`).

2. **Select an Export Format (Step 2)**
   - **CSV (`.csv`)**: Spreadsheet-ready with UTF-8 BOM and formula-injection protection.
   - **JSON (`.json`)**: Structured `{ meta, records }` payload with export timestamp, applied filters, summary totals, and typed records for backups or scripts.
   - **PDF (`.pdf`)**: Multi-page US Letter document with header banner, 3 KPI summary cards, zebra-striped table, right-aligned currency columns, and page numbers.

3. **Filter by Date Range (Step 3)**
   - Enter custom **Start Date** and/or **End Date**, or click a preset: **All Dates**, **This Month**, **Last 30d**, **Last 90d**, or **This Year**.
   - If you already filtered the main dashboard, click **Use dashboard filters** to copy your active dashboard date range and category directly into the export configuration. (Note: free-text search queries are not copied into the drawer; use **Quick CSV (Filtered)** if you want to export a text search.)

4. **Filter by Categories (Step 4)**
   - Toggle any combination of the 6 categories. Each category button shows a live count of matching expenses within your selected date range.
   - Use **All** or **None** to toggle every category at once.

5. **Configure File Options (Step 5)**
   - **Custom Filename**: Edit the filename without typing an extension—LedgerFlow sanitizes invalid characters automatically and appends `.csv`, `.json`, or `.pdf`. Switching templates updates the default filename automatically unless you have typed a custom name.
   - **Include total summary row** *(CSV and PDF only)*: Appends a `TOTAL` summary footer row at the bottom of the report.

6. **Inspect the Live Preview**
   - Top KPI cards show **Expenses Included**, **Total Amount**, and **Exact File Size** in real time.
   - Switch between **Table** (displays up to the first 50 output rows) and **`<FORMAT>` Output** (raw CSV/JSON text preview truncated at 200 lines / 50 KB for responsiveness, or a PDF layout overview card). The downloaded file always contains all matching rows.

7. **Download**
   - Click **Export N Expenses** in the bottom-right footer. The file downloads immediately, an inline green confirmation appears in the footer, and a toast confirms the filename and file size.
   - Click **Reset** in the drawer header at any time to restore default export settings.

---

## Viewing & Clearing Export History

Inside the Export Drawer, switch the top tab from **Export** to **History** to view a local log of up to **40** recent downloads (from both Quick CSV and the Export Drawer), including template name, format badge, source, filename, timestamp, record count, total amount, and file size.

- Click **Clear History** to remove all recorded history entries from browser `localStorage`. (This only clears the history log; it does not delete your expenses or previously downloaded files.)

---

## Troubleshooting & Notes

- **Export button is disabled**: Check that you have at least one expense recorded, at least one category selected, a valid date range (Start Date on or before End Date), and at least one expense matching your filters.
- **Accented or non-English characters in PDF**: Standard Latin accents (such as `Café`) are transliterated cleanly (`Cafe`), and `€`/`£`/`¥` are rendered as `EUR`/`GBP`/`JPY`. Non-Latin scripts (such as Arabic, Chinese, or emoji) appear as `?` in PDFs; choose **CSV** or **JSON** to preserve full Unicode text.

---

## Related Guides

- [Getting Started with LedgerFlow](./getting-started.md)
- [Managing Expenses](./managing-expenses.md)
- [Hybrid Export System Reference (Developer)](../dev/export-system.md)
