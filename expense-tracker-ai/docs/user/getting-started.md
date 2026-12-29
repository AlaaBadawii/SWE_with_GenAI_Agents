# Getting Started with LedgerFlow

**LedgerFlow** is a personal expense tracker that runs directly in your web browser. You can record daily spending, explore visual spending trends and period comparisons in the Analytics Dashboard, filter transactions, and download reports in CSV, JSON, or PDF—without creating an account or uploading financial data to a server.

![LedgerFlow Dashboard Overview](../assets/dashboard.png)

---

## First Visit & Sample Data

When you open LedgerFlow for the first time, it automatically loads **15 sample expenses** spanning the past ~98 days so you can explore the charts, analytics, filters, and export tools right away.

- To start fresh with your own expenses, scroll to the footer at the bottom of the page and click **Clear all data**, then confirm in the dialog.
- To restore the sample dataset at any time, click **Load sample data** in the footer (or in the Analytics empty state). *(Note: loading sample data replaces your current expense list.)*

---

## Navigating the Interface

### Sticky Header

At the top of the screen, the header provides quick access to every primary view and action:

- **Dashboard / Analytics / Insights / Expenses / Recurring tabs**:
  - **Dashboard** displays your 4 overview summary KPI cards, your **Monthly Budgets** card, both overview spending charts, and the filterable Transactions list below.
  - **Analytics** opens the dedicated **Spending Analytics** workspace with date-range presets, multi-category filters, adaptive spending-over-time charts, period-over-period comparisons, highest-spending category rankings, and automated spending insights. See [Using the Analytics Dashboard](./analytics-dashboard.md).
  - **Insights** opens the focused **Monthly Insights** view for the current calendar month, showing an interactive **Spending** donut chart (hover or use `Tab` across chart segments to inspect every active category, including those outside the Top 3), your **Top 3** spending categories with color-coded accent bars (click any row or press `Enter` on a focused slice to filter Expenses), and a dashed-border **Budget Streak** card counting consecutive days in the current month where your daily spending stayed at or below your prorated daily budget (`total monthly budget ÷ days in month`).
  - **Expenses** (with a live badge showing your total expense count) hides the summary cards and charts so you can focus directly on searching, filtering, editing, and reviewing all transactions.
  - **Recurring** (with an amber due-count badge when scheduled payments are due) manages repeating bills and subscriptions, one-click occurrence logging, and automatic repeating-pattern detection. See [Category Budgets & Recurring Expenses](./budgets-and-recurring.md).
- **Export**: Opens the **Export Expenses** modal to configure and download CSV, JSON, or PDF files. See [Exporting Data & Reports](./exporting-data.md).
- **+ Add Expense**: Opens the modal form to record a new expense.

---

## Reading the Dashboard Overview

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

All recorded expenses are saved locally in your browser's `localStorage`:

- **No cloud sync**: Data stays on the device and browser profile where you entered it.
- **Browser data clearing**: Clearing site data / local storage for the app's origin will remove your stored expenses. Use [Exporting Data & Reports](./exporting-data.md) periodically to save CSV, JSON, or PDF backups to your computer.
- **Storage warnings**: If your browser blocks `localStorage` or runs out of storage quota, LedgerFlow displays a dismissible alert banner at the top of the page.

---

## Next Steps

- [Managing Expenses](./managing-expenses.md) — Add, edit, delete, search, filter, and sort transactions (including suggest-only Smart Categorization).
- [Category Budgets & Recurring Expenses](./budgets-and-recurring.md) — Set monthly per-category budget limits, track recurring bills, and log due payments in one click.
- [Using the Analytics Dashboard](./analytics-dashboard.md) — Analyze trends over time, compare periods, and review actionable spending insights.
- [Exporting Data & Reports](./exporting-data.md) — Export all or filtered expenses to CSV, JSON, or PDF with optional financial summaries.
