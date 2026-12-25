# Category Budgets & Recurring Expenses

LedgerFlow helps you stay ahead of monthly spending limits and repeating bills with **Monthly Category Budgets** on the **Dashboard** tab and a dedicated **Recurring** tab for subscriptions, utilities, and scheduled payments.

All budget limits and recurring rules are stored locally in your browser (`localStorage`) alongside your expenses.

---

## Monthly Category Budgets

The **Monthly Budgets** card appears on the **Dashboard** tab between the KPI summary cards and the spending charts. It automatically tracks your spending for the current calendar month.

### Setting or Editing Monthly Budgets

1. On the **Dashboard** tab, click **Set Budgets** (or **Edit Budgets** once at least one limit is configured) in the **Monthly Budgets** card header.
2. In the **Monthly Category Budgets** modal, enter a monthly dollar limit (from `\$0.01` up to `\$1,000,000`, with up to 2 decimal places) for any of the 6 categories (`Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, `Other`).
3. Leave a category field blank to keep it unbudgeted, or click **Clear All** to clear every field in the form.
4. Review the live planned total at the bottom of the modal and click **Save Budgets**.
   - **Expected outcome**: The modal closes, a green confirmation toast appears, and the **Monthly Budgets** card immediately updates with progress bars for each budgeted category.

### Reading Budget Status Bars

Each budgeted category displays spent amount, remaining (or over-budget) amount, percentage used, and a color-coded status bar:

| Status | Threshold | Bar Color | Meaning |
| :--- | :--- | :--- | :--- |
| **On Track** (`ok`) | Below `80%` | Green (`emerald`) | Spending is comfortably within your monthly limit. |
| **Near Limit** (`warning`) | `80%` to `100%` | Amber | You have used at least 80% of the category's monthly budget. |
| **Over Budget** (`exceeded`) | Above `100%` | Rose / Red | Spending has exceeded the monthly limit; the card highlights how much over budget you are. |
| **Unbudgeted** (`unset`) | No limit set | Slate | Categories without a monthly limit still show current-month spend when transactions exist. |

- Categories are automatically sorted so **Over Budget** and **Near Limit** items appear first, followed by **On Track** items (highest usage percentage first).
- **Quick Cross-Filtering**: Click any category row in the **Monthly Budgets** card to filter the **Transactions** table below to that category.

---

## Recurring Expenses

Switch to the **Recurring** tab in the top navigation bar to manage subscriptions, rent, utilities, and other repeating expenses. When one or more active rules are due on or before today, an amber badge next to **Recurring** displays the number of due items.

### Summary Overview

At the top of the **Recurring** tab, three KPI cards summarize your active commitments:

- **Est. Monthly**: Normalized monthly spending across all active rules (`Weekly × 52/12`, `Biweekly × 26/12`, `Monthly × 1`, `Quarterly ÷ 3`, `Yearly ÷ 12`).
- **Est. Annual**: Projected 12-month total across active rules.
- **Active / Due**: Counts of active, paused, and currently due recurring rules.

### Adding or Editing a Recurring Rule

1. Click **Add Recurring Rule** in the top-right of the **Recurring** tab (or click the **Edit** pencil icon on an existing rule).
2. Fill in the rule details:
   - **Description**: `2–140` characters (e.g., `Fiber Internet`, `Gym Membership`).
   - **Amount (USD)**: Positive number up to `\$1,000,000` (up to 2 decimal places).
   - **Category**: One of the 6 expense categories.
   - **Frequency**: `Weekly`, `Biweekly`, `Monthly`, `Quarterly`, or `Yearly`.
   - **Start Date**: First due date (`YYYY-MM-DD`, between `2000` and `2100`).
   - **End Date (optional)**: Leave blank for an ongoing rule, or choose a date on or after the start date.
   - **Active Status**: Toggle whether the rule is currently active or paused.
3. Click **Save Rule** (or **Update Rule**).
   - **Expected outcome**: The rule is saved to `localStorage`, appears in the sorted recurring list (due items first, then active by next due date, then paused), and updates the monthly/annual KPIs.

### Logging Due Occurrences

When an active rule reaches its **Next Due** date (on or before today):

1. Click **Log Expense** on the recurring rule card.
2. **Expected outcome**:
   - LedgerFlow creates and saves a real expense dated on the rule's `nextDueDate` with the rule's description, amount, and category.
   - The rule's `nextDueDate` advances automatically to the next cycle (with end-of-month and leap-day clamping, e.g., Jan 31 → Feb 28).
   - If the new `nextDueDate` passes the rule's optional `endDate`, the rule is automatically paused.
   - Your **Dashboard** totals, **Monthly Budgets**, **Analytics**, and **Transactions** list update immediately, and a confirmation toast confirms the logged expense.

### Pausing, Resuming, and Deleting Rules

- **Pause / Resume**: Click the pause or play button on any rule to temporarily stop due reminders and exclude it from estimated monthly/annual totals without deleting it.
- **Delete**: Click the trash icon and confirm in the dialog. Deleting a recurring rule removes only the schedule—any expenses you previously logged remain in your ledger.

### Tracking Detected Repeating Patterns

LedgerFlow automatically scans your expense history for repeating transactions (2 or more expenses on distinct dates with matching category and normalized description, consistent amounts within ±25%, and regular weekly, biweekly, monthly, quarterly, or yearly spacing) that are not already tracked as a recurring rule.

1. Review suggestions in the **Detected Repeating Expenses** section of the **Recurring** tab.
2. Click **Track** on any suggestion.
3. Review the pre-filled **Add Recurring Expense** modal (populated with the description, average amount, category, suggested frequency, and next estimated date) and click **Save Rule**.
4. Once saved, the pattern is removed from suggestions and tracked as a recurring rule.

---

## Related Guides

- [Getting Started with LedgerFlow](./getting-started.md)
- [Managing Expenses](./managing-expenses.md)
- [Using the Analytics Dashboard](./analytics-dashboard.md)
- [Exporting Data & Reports](./exporting-data.md)
- [Data Model, Validation, and Storage (Developer Reference)](../dev/data-model-and-storage.md)
