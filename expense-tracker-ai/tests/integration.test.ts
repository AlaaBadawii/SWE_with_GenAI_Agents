import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeAnalyticsDashboard,
  DEFAULT_ANALYTICS_FILTERS,
} from "@/lib/analytics";
import { computeMonthlyBudgetSummary } from "@/lib/budgets";
import { predictCategory, trainCategorizer } from "@/lib/categorization";
import { createSampleExpenses } from "@/lib/constants";
import { resolveQuickDateRange } from "@/lib/dates";
import {
  computeExportSummary,
  DEFAULT_EXPORT_FILTERS,
  filterExpensesForExport,
  generateExport,
  type ExportFilterCriteria,
  type ExportFormat,
} from "@/lib/export";
import { formatCurrency } from "@/lib/format";
import { computeMonthlyInsights } from "@/lib/monthlyInsights";
import {
  buildExpenseInputFromRecurring,
  detectRecurringPatterns,
} from "@/lib/recurring";
import type { AnalyticsFilters } from "@/types/analytics";
import type { CategoryBudgetMap } from "@/types/budget";
import type { Expense, ExpenseCategory } from "@/types/expense";
import type { RecurringExpense } from "@/types/recurring";

function makeExpense(
  overrides: Partial<Expense> & {
    id: string;
    date: string;
    amount: number;
    category: ExpenseCategory;
  }
): Expense {
  return {
    description: `${overrides.category} expense (${overrides.id})`,
    createdAt: `${overrides.date}T12:00:00.000Z`,
    updatedAt: `${overrides.date}T12:00:00.000Z`,
    ...overrides,
  };
}

const REFERENCE_DATE = "2026-12-25";

const SHARED_EXPENSES: Expense[] = [
  makeExpense({
    id: "exp-1",
    date: "2026-12-24",
    amount: 45.5,
    category: "Food",
    description: "Holiday dinner groceries",
  }),
  makeExpense({
    id: "exp-2",
    date: "2026-12-20",
    amount: 129.99,
    category: "Bills",
    description: "Monthly fiber internet",
  }),
  makeExpense({
    id: "exp-3",
    date: "2026-12-12",
    amount: 32.25,
    category: "Transportation",
    description: "Airport shuttle",
  }),
  makeExpense({
    id: "exp-4",
    date: "2026-12-03",
    amount: 18.75,
    category: "Food",
    description: "Coffee & lunch",
  }),
  makeExpense({
    id: "exp-5",
    date: "2026-11-28",
    amount: 210.0,
    category: "Shopping",
    description: "Winter coat",
  }),
  makeExpense({
    id: "exp-6",
    date: "2026-11-15",
    amount: 64.51,
    category: "Entertainment",
    description: "Concert tickets",
  }),
  makeExpense({
    id: "exp-7",
    date: "2026-10-10",
    amount: 95.0,
    category: "Bills",
    description: "Electric utility bill",
  }),
];

describe("Analytics & Data Export Integration", () => {
  it("computes identical financial totals, counts, averages, and category breakdowns on the full dataset", () => {
    const analytics = computeAnalyticsDashboard(
      SHARED_EXPENSES,
      DEFAULT_ANALYTICS_FILTERS,
      REFERENCE_DATE
    );
    const exportSummary = computeExportSummary(SHARED_EXPENSES);

    assert.equal(analytics.hasAnyExpenses, true);
    assert.equal(analytics.hasFilteredExpenses, true);
    assert.equal(exportSummary.totalExpenses, analytics.kpis.transactionCount);
    assert.equal(exportSummary.totalAmount, analytics.kpis.totalSpending);
    assert.equal(
      Number(exportSummary.averageAmount.toFixed(2)),
      Number(analytics.kpis.averageTransaction.toFixed(2))
    );
    assert.equal(
      exportSummary.maxAmount,
      analytics.kpis.largestExpense?.amount ?? 0
    );
    assert.equal(
      exportSummary.topCategory?.category,
      analytics.topCategories[0]?.category
    );

    const exportByCategory = new Map(
      exportSummary.categoryBreakdown.map((item) => [item.category, item])
    );
    for (const analyticsCat of analytics.topCategories) {
      const exportCat = exportByCategory.get(analyticsCat.category);
      assert.ok(exportCat, `Expected category ${analyticsCat.category} in export summary`);
      assert.equal(exportCat.total, analyticsCat.total);
      assert.equal(exportCat.count, analyticsCat.count);
      assert.equal(
        Number(exportCat.percentage.toFixed(1)),
        Number(analyticsCat.percentage.toFixed(1))
      );
    }
  });

  it("filters identically for custom date ranges and multi-category selections", () => {
    const startDate = "2026-11-20";
    const endDate = "2026-12-24";
    const categories: ExpenseCategory[] = ["Food", "Bills"];

    const analyticsFilters: AnalyticsFilters = {
      preset: "custom",
      startDate,
      endDate,
      categories,
      granularity: "auto",
    };

    const exportFilters: ExportFilterCriteria = {
      scope: "filtered",
      startDate,
      endDate,
      categories,
      sortBy: "date-desc",
    };

    const analytics = computeAnalyticsDashboard(
      SHARED_EXPENSES,
      analyticsFilters,
      REFERENCE_DATE
    );
    const exportedExpenses = filterExpensesForExport(
      SHARED_EXPENSES,
      exportFilters
    );

    const analyticsIds = analytics.filteredExpenses.map((e) => e.id).sort();
    const exportIds = exportedExpenses.map((e) => e.id).sort();

    assert.deepEqual(exportIds, analyticsIds);
    assert.equal(exportedExpenses.length, 3);

    const jsonResult = generateExport(
      SHARED_EXPENSES,
      {
        format: "json",
        filters: exportFilters,
        includeSummary: true,
      },
      new Date("2026-12-25T10:00:00.000Z")
    );

    assert.equal(jsonResult.ok, true);
    if (!jsonResult.ok) return;

    const parsed = JSON.parse(jsonResult.payload.content as string);
    assert.equal(parsed.summary.totalAmount, analytics.kpis.totalSpending);
    assert.equal(parsed.summary.totalExpenses, analytics.kpis.transactionCount);
    assert.equal(parsed.expenses.length, analytics.filteredExpenses.length);
  });

  it("exports analytics preset slices (30d and this-month) cleanly to CSV, JSON, and PDF", () => {
    const presets: Array<AnalyticsFilters["preset"]> = ["30d", "this-month"];
    const formats: ExportFormat[] = ["csv", "json", "pdf"];

    for (const preset of presets) {
      const analytics = computeAnalyticsDashboard(
        SHARED_EXPENSES,
        {
          preset,
          startDate: "",
          endDate: "",
          categories: [],
          granularity: "auto",
        },
        REFERENCE_DATE
      );

      assert.ok(analytics.effectiveRange, `Expected effectiveRange for preset ${preset}`);

      const exportFilters: ExportFilterCriteria = {
        scope: "filtered",
        startDate: analytics.effectiveRange.startDate,
        endDate: analytics.effectiveRange.endDate,
        categories: [],
        sortBy: "date-desc",
      };

      for (const format of formats) {
        const result = generateExport(
          SHARED_EXPENSES,
          {
            format,
            filters: exportFilters,
            includeSummary: true,
          },
          new Date("2026-12-25T10:00:00.000Z")
        );

        assert.equal(
          result.ok,
          true,
          `Expected ${format} export to succeed for preset ${preset}`
        );
        if (!result.ok) continue;

        assert.equal(
          result.payload.expenseCount,
          analytics.kpis.transactionCount
        );
        assert.equal(
          result.payload.summary.totalAmount,
          analytics.kpis.totalSpending
        );
        assert.ok(result.payload.sizeBytes > 0);

        if (format === "pdf") {
          assert.ok(result.payload.content instanceof Uint8Array);
          const header = new TextDecoder().decode(
            result.payload.content.slice(0, 8)
          );
          assert.match(header, /^%PDF-1\./);
        }
      }
    }
  });

  it("handles empty datasets, unmatched filters, and inverted date ranges safely in both modules", () => {
    // 1. Empty dataset
    const emptyAnalytics = computeAnalyticsDashboard(
      [],
      DEFAULT_ANALYTICS_FILTERS,
      REFERENCE_DATE
    );
    const emptyExport = generateExport([], {
      format: "csv",
      filters: DEFAULT_EXPORT_FILTERS,
      includeSummary: true,
    });
    assert.equal(emptyAnalytics.hasAnyExpenses, false);
    assert.equal(emptyExport.ok, false);
    if (!emptyExport.ok) {
      assert.equal(emptyExport.errors[0].code, "EMPTY_DATASET");
    }

    // 2. Unmatched filter window
    const unmatchedAnalytics = computeAnalyticsDashboard(
      SHARED_EXPENSES,
      {
        preset: "custom",
        startDate: "2025-01-01",
        endDate: "2025-01-31",
        categories: [],
        granularity: "auto",
      },
      REFERENCE_DATE
    );
    const unmatchedExport = generateExport(SHARED_EXPENSES, {
      format: "json",
      filters: {
        scope: "filtered",
        startDate: "2025-01-01",
        endDate: "2025-01-31",
        categories: [],
        sortBy: "date-desc",
      },
      includeSummary: true,
    });
    assert.equal(unmatchedAnalytics.hasAnyExpenses, true);
    assert.equal(unmatchedAnalytics.hasFilteredExpenses, false);
    assert.equal(unmatchedExport.ok, false);
    if (!unmatchedExport.ok) {
      assert.equal(unmatchedExport.errors[0].code, "EMPTY_DATASET");
    }

    // 3. Inverted date range
    const invertedAnalytics = computeAnalyticsDashboard(
      SHARED_EXPENSES,
      {
        preset: "custom",
        startDate: "2026-12-25",
        endDate: "2026-12-01",
        categories: [],
        granularity: "auto",
      },
      REFERENCE_DATE
    );
    const invertedExport = generateExport(SHARED_EXPENSES, {
      format: "pdf",
      filters: {
        scope: "filtered",
        startDate: "2026-12-25",
        endDate: "2026-12-01",
        categories: [],
        sortBy: "date-desc",
      },
      includeSummary: true,
    });
    assert.equal(invertedAnalytics.isInvalidDateRange, true);
    assert.equal(invertedExport.ok, false);
    if (!invertedExport.ok) {
      assert.equal(invertedExport.errors[0].code, "DATE_RANGE_INVERTED");
    }
  });

  it("does not mutate shared expense inputs across sequential analytics and export runs", () => {
    const snapshot = structuredClone(SHARED_EXPENSES);

    computeAnalyticsDashboard(
      SHARED_EXPENSES,
      {
        preset: "90d",
        startDate: "",
        endDate: "",
        categories: ["Food", "Bills"],
        granularity: "weekly",
      },
      REFERENCE_DATE
    );

    generateExport(SHARED_EXPENSES, {
      format: "csv",
      filters: {
        scope: "all",
        startDate: "",
        endDate: "",
        categories: [],
        sortBy: "amount-desc",
      },
      includeSummary: true,
    });

    assert.deepEqual(SHARED_EXPENSES, snapshot);
  });

  it("aligns resolveQuickDateRange 30d and 90d bounds with analytics effectiveRange and export totals", () => {
    for (const preset of ["30d", "90d"] as const) {
      const quickRange = resolveQuickDateRange(preset, REFERENCE_DATE);
      const analytics = computeAnalyticsDashboard(
        SHARED_EXPENSES,
        {
          preset,
          startDate: "",
          endDate: "",
          categories: [],
          granularity: "auto",
        },
        REFERENCE_DATE
      );

      assert.ok(analytics.effectiveRange, `Expected effectiveRange for ${preset}`);
      assert.equal(quickRange.startDate, analytics.effectiveRange.startDate);
      assert.equal(quickRange.endDate, analytics.effectiveRange.endDate);

      const exportResult = generateExport(
        SHARED_EXPENSES,
        {
          format: "json",
          filters: {
            scope: "filtered",
            startDate: quickRange.startDate,
            endDate: quickRange.endDate,
            categories: [],
            sortBy: "date-desc",
          },
          includeSummary: true,
        },
        new Date("2026-12-25T10:00:00.000Z")
      );

      assert.equal(exportResult.ok, true);
      if (!exportResult.ok) continue;

      const parsed = JSON.parse(exportResult.payload.content as string);
      const exportedIds = (parsed.expenses as Expense[]).map((e) => e.id).sort();
      const analyticsIds = analytics.filteredExpenses.map((e) => e.id).sort();

      assert.deepEqual(exportedIds, analyticsIds);
      assert.equal(exportResult.payload.expenseCount, analytics.kpis.transactionCount);
      assert.equal(exportResult.payload.summary.totalAmount, analytics.kpis.totalSpending);
    }
  });

  it("enforces deterministic createdAt tie-breakers and cent-accurate totals across format, analytics, and export", () => {
    const tieBreakDataset: Expense[] = [
      makeExpense({
        id: "tie-early",
        date: "2026-12-20",
        amount: 0.1,
        category: "Food",
        createdAt: "2026-12-20T08:00:00.000Z",
        updatedAt: "2026-12-20T08:00:00.000Z",
      }),
      makeExpense({
        id: "tie-late",
        date: "2026-12-20",
        amount: 0.2,
        category: "Food",
        createdAt: "2026-12-20T18:30:00.000Z",
        updatedAt: "2026-12-20T18:30:00.000Z",
      }),
      makeExpense({
        id: "tie-mid",
        date: "2026-12-20",
        amount: 19.99,
        category: "Bills",
        createdAt: "2026-12-20T12:15:00.000Z",
        updatedAt: "2026-12-20T12:15:00.000Z",
      }),
    ];

    const descSorted = filterExpensesForExport(tieBreakDataset, {
      ...DEFAULT_EXPORT_FILTERS,
      sortBy: "date-desc",
    });
    assert.deepEqual(
      descSorted.map((e) => e.id),
      ["tie-late", "tie-mid", "tie-early"]
    );

    const ascSorted = filterExpensesForExport(tieBreakDataset, {
      ...DEFAULT_EXPORT_FILTERS,
      sortBy: "date-asc",
    });
    assert.deepEqual(
      ascSorted.map((e) => e.id),
      ["tie-early", "tie-mid", "tie-late"]
    );

    const analytics = computeAnalyticsDashboard(
      tieBreakDataset,
      DEFAULT_ANALYTICS_FILTERS,
      REFERENCE_DATE
    );
    const exportResult = generateExport(tieBreakDataset, {
      format: "json",
      filters: DEFAULT_EXPORT_FILTERS,
      includeSummary: true,
    });

    assert.equal(exportResult.ok, true);
    if (!exportResult.ok) return;

    assert.equal(analytics.kpis.totalSpending, 20.29);
    assert.equal(exportResult.payload.summary.totalAmount, 20.29);
    assert.equal(formatCurrency(analytics.kpis.totalSpending), "$20.29");
    assert.equal(formatCurrency(exportResult.payload.summary.totalAmount), "$20.29");
  });
});

describe("Smart Categorization Cross-Module Integration", () => {
  it("never mutates shared Expense[] and preserves Analytics + Export parity", () => {
    const snapshot = structuredClone(SHARED_EXPENSES);

    const model = trainCategorizer(SHARED_EXPENSES, {
      referenceDate: REFERENCE_DATE,
    });
    const prediction = predictCategory(model, {
      description: "Monthly fiber internet",
    });

    assert.equal(prediction?.category, "Bills");
    assert.deepEqual(SHARED_EXPENSES, snapshot);

    const analytics = computeAnalyticsDashboard(
      SHARED_EXPENSES,
      DEFAULT_ANALYTICS_FILTERS,
      REFERENCE_DATE
    );
    const jsonExport = generateExport(SHARED_EXPENSES, {
      format: "json",
      filters: DEFAULT_EXPORT_FILTERS,
      includeSummary: true,
    });

    assert.equal(jsonExport.ok, true);
    if (!jsonExport.ok) return;
    const parsed = JSON.parse(jsonExport.payload.content as string);
    assert.equal(parsed.schemaVersion, "1.0");
    assert.equal(parsed.summary.totalAmount, analytics.kpis.totalSpending);
    assert.equal(parsed.expenses.length, SHARED_EXPENSES.length);
    // Ensure zero categorization metadata leaks into exported Expense objects
    for (const exported of parsed.expenses as Record<string, unknown>[]) {
      assert.equal("suggestedCategory" in exported, false);
      assert.equal("confidence" in exported, false);
    }
  });

  it("isolates unedited sample-* expenses while preserving Analytics & Export behavior on sample data", () => {
    const samples = createSampleExpenses();
    const snapshot = structuredClone(samples);

    const model = trainCategorizer(samples, { referenceDate: REFERENCE_DATE });
    assert.equal(model.eligibleExpenseCount, 0);
    assert.equal(model.phraseMemory.size, 0);
    assert.deepEqual(samples, snapshot);

    // Cold-start prior still classifies well-known everyday terms cleanly
    assert.equal(
      predictCategory(model, { description: "Electricity utility bill" })
        ?.category,
      "Bills"
    );

    // Analytics & Export continue consuming all 15 sample records normally
    const analytics = computeAnalyticsDashboard(
      samples,
      DEFAULT_ANALYTICS_FILTERS,
      REFERENCE_DATE
    );
    const exportSummary = computeExportSummary(samples);
    assert.equal(analytics.kpis.transactionCount, 15);
    assert.equal(exportSummary.totalExpenses, 15);
  });
});

describe("Category Budgets & Recurring Expenses Integration", () => {
  it("logging a recurring expense updates monthly budget status, aligns with analytics totals, and trains smart categorization without mutating Expense[]", () => {
    const budgets: CategoryBudgetMap = {
      Bills: 200,
      Food: 100,
    };
    const monthKey = "2026-12";

    const beforeSummary = computeMonthlyBudgetSummary(
      SHARED_EXPENSES,
      budgets,
      monthKey
    );
    const billsBefore = beforeSummary.items.find((i) => i.category === "Bills");
    assert.ok(billsBefore);
    assert.equal(billsBefore.spent, 129.99);
    assert.equal(billsBefore.remaining, 70.01);
    assert.equal(billsBefore.status, "ok");

    const recurringRule: RecurringExpense = {
      id: "rec-cloud-storage",
      description: "Cloud backup subscription",
      amount: 85.0,
      category: "Bills",
      frequency: "monthly",
      startDate: "2026-10-25",
      nextDueDate: "2026-12-25",
      endDate: null,
      isActive: true,
      lastGeneratedDate: "2026-11-25",
      createdAt: "2026-10-25T10:00:00.000Z",
      updatedAt: "2026-11-25T10:00:00.000Z",
    };

    const expenseInput = buildExpenseInputFromRecurring(recurringRule);
    const loggedExpense = makeExpense({
      id: "exp-logged-rec",
      ...expenseInput,
    });
    const updatedExpenses = [...SHARED_EXPENSES, loggedExpense];
    const snapshot = structuredClone(updatedExpenses);

    const afterSummary = computeMonthlyBudgetSummary(
      updatedExpenses,
      budgets,
      monthKey
    );
    const billsAfter = afterSummary.items.find((i) => i.category === "Bills");
    assert.ok(billsAfter);
    assert.equal(billsAfter.spent, 214.99);
    assert.equal(billsAfter.remaining, -14.99);
    assert.equal(billsAfter.status, "exceeded");
    assert.equal(afterSummary.exceededCount, 1);

    const analyticsThisMonth = computeAnalyticsDashboard(
      updatedExpenses,
      {
        preset: "this-month",
        startDate: "",
        endDate: "",
        categories: [],
        granularity: "auto",
      },
      REFERENCE_DATE
    );
    assert.equal(
      afterSummary.totalSpentAllCategories,
      analyticsThisMonth.kpis.totalSpending
    );

    const analyticsBills = analyticsThisMonth.topCategories.find(
      (cat) => cat.category === "Bills"
    );
    assert.ok(analyticsBills);
    assert.equal(analyticsBills.total, billsAfter.spent);

    // Verify smart categorization learns from the logged recurring expense without mutating Expense[]
    const model = trainCategorizer(updatedExpenses, {
      referenceDate: REFERENCE_DATE,
    });
    const suggestion = predictCategory(model, {
      description: "Cloud backup subscription",
    });
    assert.ok(suggestion);
    assert.equal(suggestion.category, "Bills");
    assert.equal(suggestion.source, "memory");
    assert.deepEqual(updatedExpenses, snapshot);
  });

  it("detects repeating expenses from shared history and stops suggesting them once tracked", () => {
    const expensesWithPattern: Expense[] = [
      ...SHARED_EXPENSES,
      makeExpense({
        id: "exp-gym-1",
        date: "2026-10-05",
        amount: 49.99,
        category: "Other",
        description: "City Fitness Membership",
      }),
      makeExpense({
        id: "exp-gym-2",
        date: "2026-11-05",
        amount: 49.99,
        category: "Other",
        description: "City Fitness Membership",
      }),
      makeExpense({
        id: "exp-gym-3",
        date: "2026-12-05",
        amount: 49.99,
        category: "Other",
        description: "City Fitness Membership",
      }),
    ];

    const detectedBefore = detectRecurringPatterns(expensesWithPattern, []);
    const gymCandidate = detectedBefore.find(
      (c) => c.description === "City Fitness Membership"
    );
    assert.ok(gymCandidate, "Expected repeating membership to be detected");
    assert.equal(gymCandidate.category, "Other");
    assert.equal(gymCandidate.suggestedFrequency, "monthly");
    assert.equal(gymCandidate.occurrenceCount, 3);
    assert.equal(gymCandidate.averageAmount, 49.99);
    assert.equal(gymCandidate.nextEstimatedDate, "2027-01-05");

    const trackedRule: RecurringExpense = {
      id: "rec-gym",
      description: gymCandidate.description,
      amount: gymCandidate.averageAmount,
      category: gymCandidate.category,
      frequency: gymCandidate.suggestedFrequency,
      startDate: gymCandidate.nextEstimatedDate,
      nextDueDate: gymCandidate.nextEstimatedDate,
      endDate: null,
      isActive: true,
      lastGeneratedDate: null,
      createdAt: "2026-12-25T10:00:00.000Z",
      updatedAt: "2026-12-25T10:00:00.000Z",
    };

    const detectedAfter = detectRecurringPatterns(expensesWithPattern, [
      trackedRule,
    ]);
    assert.equal(
      detectedAfter.some((c) => c.description === "City Fitness Membership"),
      false
    );
  });
});

describe("Monthly Insights Cross-Module Parity Integration", () => {
  it("matches computeMonthlyBudgetSummary totalSpentAllCategories and preserves immutability across sample and shared datasets", () => {
    const budgets: CategoryBudgetMap = {
      Food: 500,
      Bills: 400,
      Transportation: 250,
    };

    const sharedSnapshot = JSON.stringify(SHARED_EXPENSES);
    const budgetsSnapshot = JSON.stringify(budgets);

    const insights = computeMonthlyInsights(
      SHARED_EXPENSES,
      budgets,
      REFERENCE_DATE
    );
    const budgetSummary = computeMonthlyBudgetSummary(
      SHARED_EXPENSES,
      budgets,
      "2026-12"
    );

    assert.equal(insights.monthKey, budgetSummary.monthKey);
    assert.equal(insights.totalSpending, budgetSummary.totalSpentAllCategories);
    assert.equal(insights.budgetStreak.totalMonthlyBudget, budgetSummary.totalBudget);
    assert.equal(insights.topCategories.length, 3);
    assert.equal(JSON.stringify(SHARED_EXPENSES), sharedSnapshot);
    assert.equal(JSON.stringify(budgets), budgetsSnapshot);

    const sampleExpenses = createSampleExpenses();
    const sampleRefDate = sampleExpenses[0]?.date ?? REFERENCE_DATE;
    const sampleMonthKey = sampleRefDate.slice(0, 7);
    const sampleInsights = computeMonthlyInsights(
      sampleExpenses,
      budgets,
      sampleRefDate
    );
    const sampleBudgetSummary = computeMonthlyBudgetSummary(
      sampleExpenses,
      budgets,
      sampleMonthKey
    );

    assert.equal(
      sampleInsights.totalSpending,
      sampleBudgetSummary.totalSpentAllCategories
    );
  });
});
