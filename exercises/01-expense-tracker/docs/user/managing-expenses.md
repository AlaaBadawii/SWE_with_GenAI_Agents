# Managing Expenses

This guide explains how to add, edit, delete, search, filter, and sort expenses in **LedgerFlow**.

---

## Adding a New Expense

1. Click **+ Add Expense** in the top-right corner of the header (or **Add your first expense** when the list is empty).
2. Fill in all four required fields in the **Add New Expense** modal:
   - **Amount (USD)**: A positive number with up to 2 decimal places (from `$0.01` up to `$1,000,000`).
   - **Date**: Defaults to today's local date; pick any valid calendar date between `2000` and `2100`.
   - **Description**: A short note between `2` and `140` characters (a live character counter appears in the top-right of the field).
   - **Category**: Choose one of `Food`, `Transportation`, `Entertainment`, `Shopping`, `Bills`, or `Other`.
     - As you type a description (2+ characters), LedgerFlow may display a compact **Suggested: \<Category\>** chip directly below the Category buttons with a plain-language reason (for example, `Based on "internet", "bill"` or `Matches past "Joe's Bagels"`).
     - Suggestions are strictly **suggest-only**: LedgerFlow never changes your selected category automatically. Click **Apply** to select the suggested category, or click **×** to dismiss it.
3. Click **Add Expense** to save.

> **Screenshot Note**: The historical screenshot below (`add-expense-modal.png`) predates the updated field order (**Description** above **Category**) and the inline suggestion chip slot below the Category buttons.

![Add New Expense Modal](../assets/add-expense-modal.png)

**Expected outcome**: The modal closes, a green confirmation toast appears in the bottom-right corner, the expense is saved to browser `localStorage`, and all summary cards, charts, and transaction totals update immediately.

> **Tip**: Press `Escape` or click outside the modal at any time to close without saving. You can turn inline suggestions off or back on at any time using **Smart suggestions: On/Off** in the page footer; deleting or clearing expenses immediately removes their influence from future suggestions.

---

## Editing an Existing Expense

1. Locate the expense in the **Transactions** table (desktop) or card list (mobile).
2. Click the **pencil icon** (desktop) or **Edit** button (mobile).
3. Modify the amount, date, category, or description in the **Edit Expense** modal.
4. Click **Save Changes**.

**Expected outcome**: The updated transaction is saved immediately and reflected across KPI cards, charts, and subtotals, followed by a confirmation toast.

---

## Deleting Expenses

### Delete a Single Expense

1. Click the **trash icon** (desktop) or **Delete** button (mobile) on the transaction row.
2. In the **Delete expense?** confirmation dialog, verify the description and amount, then click **Delete Expense**.

### Clear All Expenses

1. Scroll to the bottom footer and click **Clear all data**.
2. Confirm by clicking **Clear All** in the **Clear all expenses?** dialog.

> **Warning**: Deletion and clearing all data cannot be undone. Consider downloading a backup first (see [Exporting Data & Reports](./exporting-data.md)).

---

## Searching, Filtering, and Sorting

The filter bar sits directly above your transaction list on both the **Dashboard** and **Expenses** tabs.

| Control | How It Works |
| :--- | :--- |
| **Search box** | Matches text case-insensitively against **description**, **category name**, and **2-decimal formatted amount** (e.g., `trader`, `bills`, or `84.20`). Click the `×` inside the box to clear the search. |
| **Category dropdown** | Filters to a single category or `All Categories`. You can also click any slice or legend row in the **Spending by Category** chart on the Dashboard tab to toggle this filter. |
| **Start Date / End Date** | Filters inclusively by transaction date (`YYYY-MM-DD`). You can set either bound independently or both together. |
| **Quick range buttons** | One-click date presets: **All time**, **This month**, **Last 30 days**, and **Last 90 days**. |
| **Sort dropdown** | Orders visible results by **Newest** (`date-desc`, default), **Oldest** (`date-asc`), **Highest $** (`amount-desc`), or **Lowest $** (`amount-asc`). |
| **Reset filters** | Appears whenever a search query, category, or date bound is active; resets all filters and sort order back to defaults. |

### Reading the Filtered Summary Bar

Directly above the transaction rows, LedgerFlow shows:

- **Showing X of Y expenses** (labeled `(filtered)` when filters are active).
- **Subtotal**: The exact dollar sum of only the currently visible expenses.

---

## Troubleshooting

- **Form won't submit**: Check for inline red validation messages beneath Amount, Date, or Description. Amounts cannot include `$` signs, commas, or more than 2 decimal places (enter `1250.50`, not `$1,250.50`).
- **"No matching expenses" message**: Your current combination of search text, category, and date range returned zero transactions. Click **Clear all filters** to restore the full list.

---

## Related Guides

- [Getting Started with LedgerFlow](./getting-started.md)
- [Using the Analytics Dashboard](./analytics-dashboard.md)
- [Exporting Data & Reports](./exporting-data.md)
