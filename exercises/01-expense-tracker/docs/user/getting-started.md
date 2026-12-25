# Getting Started with LedgerFlow

**LedgerFlow** is a personal expense tracker that runs directly in your web browser. You can record daily spending, explore visual spending trends, filter transactions, and download reports in CSV, JSON, or PDF—without creating an account or uploading financial data to a server.

![LedgerFlow Dashboard Overview](../assets/dashboard.png)

---

## First Visit & Sample Data

When you open LedgerFlow for the first time, it automatically loads **15 sample expenses** spanning the past ~98 days so you can explore the charts, filters, and export tools right away.

- To start fresh with your own expenses, scroll to the footer at the bottom of the page and click **Clear all data**, then confirm in the dialog.
- To restore the sample dataset at any time, click **Load sample data** in the footer. (Note: loading sample data replaces your current expense list.)

---

## Navigating the Interface

### Sticky Header

At the top of the screen, the header provides quick access to every primary action:

- **Dashboard / Expenses tabs**:
  - **Dashboard** displays your 4 summary KPI cards, both spending charts, and the filterable Transactions list below.
  - **Expenses** (with a live badge showing your total expense count) hides the summary cards and charts so you can focus directly on searching, filtering, editing, and reviewing all transactions.
- **Export split button**:
  - Click **Export** to open the full **Export Expense Report** slide-over drawer.
  - Click the **chevron (`v`)** next to **Export** for one-click **Quick CSV** downloads.
- **+ Add Expense**: Opens the modal form to record a new expense.

---

## Reading the Dashboard

### 1. Summary KPI Cards

Four cards summarize your entire recorded expense history (all expenses, regardless of active list filters):

1. **Total Spending**: Cumulative USD total and number of recorded expenses.
2. **Current Month Spending** (e.g., *December Spending*): Total spent during the current calendar month, the number of entries this month, and—when the previous month has recorded expenses—a **month-over-month percentage badge** (green downward arrow when spending decreased or stayed flat, rose upward arrow when spending increased).
3. **Average Expense**: Mean amount per transaction across all recorded expenses.
4. **Top Category**: The category with the highest total spend, along with its share percentage and dollar total.

### 2. Monthly Spending Trend (Bar Chart)

- Shows total spending for each of the **last 6 calendar months**, with the current month highlighted in deep indigo.
- Hover over any month's bar to view a tooltip with the full month/year, exact dollar total, and transaction count.

### 3. Spending by Category (Interactive Donut Chart)

- Displays each active category's share of total spending in both a color-coded donut chart and a ranked legend list with progress bars.
- **Hover** over a donut segment or legend row to highlight that category and inspect its total and percentage in the center of the ring.
- **Click** any segment or legend row to immediately filter the Transactions list below to that category. Click the same category again to clear the category filter.

---

## Privacy & Local Browser Storage

All expenses and export history entries are saved locally in your browser's `localStorage`:

- **No cloud sync**: Data stays on the device and browser profile where you entered it.
- **Browser data clearing**: Clearing site data / local storage for the app's origin will remove your stored expenses. Use [Exporting Data & Reports](./exporting-data.md) periodically to save CSV, JSON, or PDF backups to your computer.
- **Storage warnings**: If your browser blocks `localStorage` or runs out of storage quota, LedgerFlow displays a dismissible alert banner at the top of the page.

---

## Next Steps

- [Managing Expenses](./managing-expenses.md) — Add, edit, delete, search, filter, and sort transactions.
- [Exporting Data & Reports](./exporting-data.md) — Download Quick CSVs or build custom CSV, JSON, and PDF reports.
