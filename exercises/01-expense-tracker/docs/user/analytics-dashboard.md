# Using the Analytics Dashboard

The **Analytics Dashboard** gives you a dedicated workspace to explore spending trends over time, compare consecutive periods, inspect category leaders, and review automated, data-driven spending insights—all computed locally from your saved expenses.

To open it, click the **Analytics** tab in the top navigation bar.

![LedgerFlow Analytics Dashboard Overview](../assets/analytics-dashboard.png)

---

## Filtering Your Analysis

The **Analytics Filters** bar at the top controls every card, chart, comparison, and insight on the page simultaneously:

- **Period Presets**: Choose **All time**, **7D** (last 7 days), **30D** (last 30 days), **This month** (month-to-date), **Last month** (full prior calendar month), **90D** (last 90 days), or **YTD** (year-to-date).
- **Custom Date Range**: Pick a start date and/or end date in the right-hand date inputs to inspect any custom window. *(Entering a start date later than the end date shows an inline error alert until you adjust the dates or click **Reset**.)*
- **Category Chips**: Click **All Categories** or select one or more categories (`Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, `Other`) to focus the entire dashboard on those categories.
- **Reset**: Appears whenever any preset, custom date, category selection, or chart granularity differs from defaults (`All time`, `All Categories`, `Auto`).

> **Tip**: You can also toggle category filters directly by clicking any slice or legend row in **Category Distribution**, or any ranked card in **Highest Spending Categories**.

---

## Reading the Analytics Sections

### 1. Key Financial Metrics (Top KPI Grid)

Four cards summarize your active analytics selection:

1. **Total Expenses**: Combined spending in the active date and category range, with the exact covered date window below.
2. **Average Spending**: Mean cost per transaction, plus your **daily average** (`$X/day` across the covered range) and **median transaction** (useful when a single large purchase skews the mean).
3. **Transactions**: Total matching transaction count and how many **active days** had spending out of the total days in the window.
4. **Top Category**: The highest-spending category in view, with its percentage share, dollar total, and transaction count.

When viewing a bounded period (such as **7D**, **30D**, **This month**, **Last month**, **90D**, **YTD**, or a custom range with both start and end dates) that has data in the prior comparison period, **Total Expenses** and **Transactions** also display percentage delta pills (green for decreases, rose for increases).

### 2. Spending Over Time (Interactive Trend Chart)

- **Granularity Switcher**: Defaults to **Auto** (daily for spans up to 31 days, weekly for 32–120 days, monthly for spans over 120 days). You can override it at any time with **Daily**, **Weekly**, or **Monthly**.
- **Adaptive Chart Mode**: Displays rounded bars when there are 20 or fewer periods (with value labels on 10 or fewer bars) and automatically switches to an area + line chart for denser timelines (more than 20 periods).
- **Average Line & Peak Callout**: A dashed horizontal line marks the average spend per period, and the peak period is highlighted in deep indigo.
- **Inspecting Individual Periods**: Hover over (or Tab-focus with your keyboard on) any bar or data point to display that period's exact date/range, total spend, transaction count, and average transaction in the chart subtitle.

### 3. Category Distribution

- Displays an interactive color-coded **donut chart** alongside a ranked legend of all active categories in your current view.
- **Hover** over a slice or row to show that category's total and share percentage inside the ring.
- **Click** any slice or row to add or remove that category from your active analytics filter.

---

## Period Comparisons, Top Categories & Insights

Scroll down on the **Analytics** tab to review period-over-period changes, ranked categories, and automated observations:

![Period Comparison, Highest Spending Categories, and Actionable Spending Insights](../assets/analytics-comparison-insights.png)

### 4. Period Comparison

Compares your current spending window side by side against the matching prior period:

- **How the comparison period is chosen**:
  - **All time** (or an open-ended custom range): Compares the **most recent 30 days** against the **prior 30 days** (anchored to today, or to your latest recorded expense if there is no recent activity).
  - **This month**: Month-to-date vs. the same day span of the previous month (clamped automatically for shorter months, such as March 31 vs. February 28).
  - **Last month**: Full prior calendar month vs. the month before it.
  - **YTD**: Year-to-date vs. the same period last year.
  - **7D / 30D / 90D / bounded custom range**: Immediately preceding window of the exact same number of days.
- **Metric Table**: Shows previous -> current values and percentage deltas for **Total Spending** (including dollar delta), **Daily Average**, **Avg. Transaction**, and **Transactions**.
- **Biggest Category Shifts**: Lists up to the top 3 categories with the largest dollar increase or decrease between the two periods (labeled `(new)` when a category had no spend in the prior period).

### 5. Highest Spending Categories

Ranks every category with spending in your current view from `#1` downward, showing:

- Transaction count, average transaction, and largest single expense (`max`)
- Total spend, percentage share, and proportional progress bar
- Period-over-period percentage change badge when viewing a bounded comparison period
- Click any card to isolate or compare categories immediately.

### 6. Actionable Spending Insights

Generates up to **4** prioritized, data-driven insight cards with practical **Tip** callouts based on your current selection:

- **Period-over-period changes**: Flags spikes (`+15%` or more in rose, `+5%` to `+15%` in amber), celebrates reductions (`-10%` or more in emerald), or notes a steady pace.
- **Category concentration**: Highlights when a single category drives `45%+` of spend (including an estimated 15% savings target) or when the top two categories combine for `70%+`.
- **High-impact outliers**: Identifies when one transaction accounts for `25%+` of total spend and is at least `2×` your average transaction, contrasting it with your median expense.
- **Weekend vs. weekday patterns**: Surfaces when weekend or weekday purchases average at least `35%` higher than the other (with 5+ expenses across both).
- **Peak spending windows**: Calls out time buckets that reach `1.6×` or more of your period average.
- **Early / sparse data guidance**: Explains when fewer than 3 transactions or no prior baseline exist so you know what is needed to unlock deeper comparisons.

---

## Handling Empty or Unmatched States

- **No expenses recorded yet**: Shows a friendly **Your analytics dashboard is ready** panel with **Add First Expense** and **Load Sample Data** buttons.
- **No expenses match your filters**: Displays your total recorded count with **Reset Analytics Filters** and **Add Expense** shortcuts.
- **Limited historical baseline**: If the prior comparison window has no matching transactions, **Period Comparison** still displays your current period totals and explains why period-over-period deltas are not yet available.

---

## Related Guides

- [Getting Started with LedgerFlow](./getting-started.md)
- [Managing Expenses](./managing-expenses.md)
- [Exporting Data & Reports](./exporting-data.md)
- [Analytics Dashboard Reference (Developer)](../dev/analytics-dashboard.md)
