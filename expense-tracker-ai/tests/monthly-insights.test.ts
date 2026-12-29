import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeMonthlyInsights,
  getDaysInMonthUTC,
} from "@/lib/monthlyInsights";
import type { CategoryBudgetMap } from "@/types/budget";
import type { Expense, ExpenseCategory } from "@/types/expense";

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

describe("getDaysInMonthUTC", () => {
  it("returns exact month lengths including leap and non-leap Februaries", () => {
    assert.equal(getDaysInMonthUTC(2024, 2), 29);
    assert.equal(getDaysInMonthUTC(2026, 2), 28);
    assert.equal(getDaysInMonthUTC(2000, 2), 29);
    assert.equal(getDaysInMonthUTC(2100, 2), 28);
    assert.equal(getDaysInMonthUTC(2026, 4), 30);
    assert.equal(getDaysInMonthUTC(2026, 12), 31);
  });

  it("returns 0 defensively for invalid years or months without throwing or NaN", () => {
    assert.equal(getDaysInMonthUTC(2026, 0), 0);
    assert.equal(getDaysInMonthUTC(2026, 13), 0);
    assert.equal(getDaysInMonthUTC(NaN, 5), 0);
    assert.equal(getDaysInMonthUTC(2026, 1.5), 0);
  });
});

describe("computeMonthlyInsights — empty, cardinality, & sorting", () => {
  it("handles empty expenses with no configured budgets", () => {
    const result = computeMonthlyInsights([], {}, "2026-12-12");

    assert.equal(result.monthKey, "2026-12");
    assert.equal(result.referenceDate, "2026-12-12");
    assert.equal(result.totalSpending, 0);
    assert.equal(result.transactionCount, 0);
    assert.deepEqual(result.categoryBreakdown, []);
    assert.deepEqual(result.topCategories, []);
    assert.equal(result.otherCategoriesCount, 0);
    assert.deepEqual(result.budgetStreak, {
      status: "no-budget",
      streakDays: 0,
      elapsedDaysInMonth: 12,
      daysInMonth: 31,
      progressPercentage: 0,
      totalMonthlyBudget: 0,
      dailyBudget: null,
      safeDailyTarget: null,
      todaySpent: 0,
      todayWithinBudget: null,
      lastExceededDate: null,
    });
  });

  it("counts full elapsed-day streak when expenses are empty and budgets are configured", () => {
    const result = computeMonthlyInsights(
      [],
      { Food: 400, Bills: 200 },
      "2026-12-12"
    );

    assert.equal(result.totalSpending, 0);
    assert.equal(result.budgetStreak.status, "active");
    assert.equal(result.budgetStreak.streakDays, 12);
    assert.equal(result.budgetStreak.elapsedDaysInMonth, 12);
    assert.equal(result.budgetStreak.daysInMonth, 31);
    assert.equal(result.budgetStreak.totalMonthlyBudget, 600);
    assert.equal(result.budgetStreak.safeDailyTarget, 19.35);
    assert.equal(result.budgetStreak.todaySpent, 0);
    assert.equal(result.budgetStreak.todayWithinBudget, true);
    assert.equal(result.budgetStreak.lastExceededDate, null);
    assert.ok(
      Math.abs(
        result.budgetStreak.progressPercentage - (12 / 31) * 100
      ) < 1e-9
    );
  });

  it("handles 1, 2, and 6 active categories with accurate Top 3 and otherCategoriesCount", () => {
    const single = computeMonthlyInsights(
      [makeExpense({ id: "1", date: "2026-12-05", amount: 50, category: "Food" })],
      {},
      "2026-12-15"
    );
    assert.equal(single.categoryBreakdown.length, 1);
    assert.equal(single.topCategories.length, 1);
    assert.equal(single.otherCategoriesCount, 0);
    assert.equal(single.categoryBreakdown[0].percentage, 100);

    const two = computeMonthlyInsights(
      [
        makeExpense({ id: "1", date: "2026-12-05", amount: 30, category: "Food" }),
        makeExpense({ id: "2", date: "2026-12-06", amount: 70, category: "Bills" }),
      ],
      {},
      "2026-12-15"
    );
    assert.equal(two.topCategories.length, 2);
    assert.equal(two.otherCategoriesCount, 0);
    assert.deepEqual(
      two.topCategories.map((c) => c.category),
      ["Bills", "Food"]
    );

    const allSix = computeMonthlyInsights(
      [
        makeExpense({ id: "1", date: "2026-12-01", amount: 420, category: "Food" }),
        makeExpense({ id: "2", date: "2026-12-02", amount: 180, category: "Transportation" }),
        makeExpense({ id: "3", date: "2026-12-03", amount: 95, category: "Entertainment" }),
        makeExpense({ id: "4", date: "2026-12-04", amount: 60, category: "Shopping" }),
        makeExpense({ id: "5", date: "2026-12-05", amount: 40, category: "Bills" }),
        makeExpense({ id: "6", date: "2026-12-06", amount: 15, category: "Other" }),
      ],
      {},
      "2026-12-15"
    );
    assert.equal(allSix.categoryBreakdown.length, 6);
    assert.equal(allSix.topCategories.length, 3);
    assert.equal(allSix.otherCategoriesCount, 3);
    assert.deepEqual(
      allSix.topCategories.map((c) => c.category),
      ["Food", "Transportation", "Entertainment"]
    );
    assert.equal(allSix.totalSpending, 810);
  });

  it("breaks ties deterministically (total DESC -> count DESC -> canonical order) and is input-order invariant", () => {
    const base: Expense[] = [
      makeExpense({ id: "a", date: "2026-12-01", amount: 50, category: "Shopping" }),
      makeExpense({ id: "b", date: "2026-12-02", amount: 25, category: "Bills" }),
      makeExpense({ id: "c", date: "2026-12-03", amount: 25, category: "Bills" }),
      makeExpense({ id: "d", date: "2026-12-04", amount: 50, category: "Food" }),
    ];
    // Bills: $50 (2 txns), Food: $50 (1 txn, index 0), Shopping: $50 (1 txn, index 3)
    const forward = computeMonthlyInsights(base, {}, "2026-12-15");
    const reversed = computeMonthlyInsights([...base].reverse(), {}, "2026-12-15");

    assert.deepEqual(
      forward.categoryBreakdown.map((c) => c.category),
      ["Bills", "Food", "Shopping"]
    );
    assert.deepEqual(forward, reversed);
  });
});

describe("computeMonthlyInsights — Budget Streak exact math", () => {
  it("enforces exact integer cross-multiplication boundary for $100 / 31 days ($3.22 pass, $3.23 fail)", () => {
    const budgets: CategoryBudgetMap = { Food: 100 };

    const pass = computeMonthlyInsights(
      [makeExpense({ id: "p", date: "2026-12-10", amount: 3.22, category: "Food" })],
      budgets,
      "2026-12-10"
    );
    assert.equal(pass.budgetStreak.safeDailyTarget, 3.22);
    assert.equal(pass.budgetStreak.todayWithinBudget, true);
    assert.equal(pass.budgetStreak.status, "active");
    assert.equal(pass.budgetStreak.streakDays, 10);

    const fail = computeMonthlyInsights(
      [makeExpense({ id: "f", date: "2026-12-10", amount: 3.23, category: "Food" })],
      budgets,
      "2026-12-10"
    );
    assert.equal(fail.budgetStreak.todayWithinBudget, false);
    assert.equal(fail.budgetStreak.status, "broken");
    assert.equal(fail.budgetStreak.streakDays, 0);
    assert.equal(fail.budgetStreak.lastExceededDate, "2026-12-10");
  });

  it("enforces exact boundary for $300 / 30 days ($10.00 pass, $10.01 fail) and tiny budget ($0.10 / 31)", () => {
    const pass30 = computeMonthlyInsights(
      [makeExpense({ id: "1", date: "2026-04-05", amount: 10.0, category: "Food" })],
      { Food: 300 },
      "2026-04-05"
    );
    assert.equal(pass30.budgetStreak.safeDailyTarget, 10);
    assert.equal(pass30.budgetStreak.status, "active");
    assert.equal(pass30.budgetStreak.streakDays, 5);

    const fail30 = computeMonthlyInsights(
      [makeExpense({ id: "2", date: "2026-04-05", amount: 10.01, category: "Food" })],
      { Food: 300 },
      "2026-04-05"
    );
    assert.equal(fail30.budgetStreak.status, "broken");
    assert.equal(fail30.budgetStreak.streakDays, 0);

    const tinyPass = computeMonthlyInsights([], { Food: 0.1 }, "2026-12-03");
    assert.equal(tinyPass.budgetStreak.safeDailyTarget, 0);
    assert.equal(tinyPass.budgetStreak.status, "active");
    assert.equal(tinyPass.budgetStreak.streakDays, 3);

    const tinyFail = computeMonthlyInsights(
      [makeExpense({ id: "t", date: "2026-12-03", amount: 0.01, category: "Food" })],
      { Food: 0.1 },
      "2026-12-03"
    );
    assert.equal(tinyFail.budgetStreak.status, "broken");
    assert.equal(tinyFail.budgetStreak.streakDays, 0);
    assert.equal(tinyFail.budgetStreak.lastExceededDate, "2026-12-03");
  });

  it("records mid-month break date and counts consecutive days after it", () => {
    // Budget $310 -> $10/day in Dec. Day 5 exceeds ($25); days 6..12 stay <= $10 -> 7-day streak
    const result = computeMonthlyInsights(
      [
        makeExpense({ id: "1", date: "2026-12-05", amount: 25, category: "Shopping" }),
        makeExpense({ id: "2", date: "2026-12-08", amount: 8.5, category: "Food" }),
        makeExpense({ id: "3", date: "2026-12-12", amount: 10, category: "Food" }),
      ],
      { Food: 310 },
      "2026-12-12"
    );

    assert.equal(result.budgetStreak.status, "active");
    assert.equal(result.budgetStreak.streakDays, 7);
    assert.equal(result.budgetStreak.lastExceededDate, "2026-12-05");
    assert.equal(result.budgetStreak.todaySpent, 10);
    assert.equal(result.budgetStreak.todayWithinBudget, true);
  });

  it("includes future same-month expenses in totalSpending while excluding them from streak walk", () => {
    const result = computeMonthlyInsights(
      [
        makeExpense({ id: "1", date: "2026-12-10", amount: 5, category: "Food" }),
        makeExpense({ id: "2", date: "2026-12-31", amount: 500, category: "Bills" }),
      ],
      { Food: 310 },
      "2026-12-15"
    );

    assert.equal(result.totalSpending, 505);
    assert.equal(result.transactionCount, 2);
    assert.equal(result.budgetStreak.status, "active");
    assert.equal(result.budgetStreak.streakDays, 15);
    assert.equal(result.budgetStreak.lastExceededDate, null);
  });

  it("uses leap-year February length (29 days in 2024 vs 28 days in 2026)", () => {
    const leap = computeMonthlyInsights([], { Food: 290 }, "2024-02-29");
    assert.equal(leap.budgetStreak.daysInMonth, 29);
    assert.equal(leap.budgetStreak.streakDays, 29);
    assert.equal(leap.budgetStreak.progressPercentage, 100);
    assert.equal(leap.budgetStreak.safeDailyTarget, 10);

    const nonLeap = computeMonthlyInsights([], { Food: 280 }, "2026-02-28");
    assert.equal(nonLeap.budgetStreak.daysInMonth, 28);
    assert.equal(nonLeap.budgetStreak.streakDays, 28);
    assert.equal(nonLeap.budgetStreak.progressPercentage, 100);
    assert.equal(nonLeap.budgetStreak.safeDailyTarget, 10);
  });
});

describe("computeMonthlyInsights — clock-free invalid dates, defensive filtering, & immutability", () => {
  it("returns the canonical empty sentinel deterministically for invalid referenceDate without throwing or NaN", () => {
    const sampleExpense = makeExpense({
      id: "1",
      date: "2026-12-10",
      amount: 25,
      category: "Food",
    });
    const invalidDates = ["", "not-a-date", "2026-02-31", "1899-12-31", "2101-01-01"];

    const expected = {
      monthKey: "",
      referenceDate: "",
      totalSpending: 0,
      transactionCount: 0,
      categoryBreakdown: [],
      topCategories: [],
      otherCategoriesCount: 0,
      budgetStreak: {
        status: "no-budget",
        streakDays: 0,
        elapsedDaysInMonth: 0,
        daysInMonth: 0,
        progressPercentage: 0,
        totalMonthlyBudget: 0,
        dailyBudget: null,
        safeDailyTarget: null,
        todaySpent: 0,
        todayWithinBudget: null,
        lastExceededDate: null,
      },
    };

    for (const invalid of invalidDates) {
      const first = computeMonthlyInsights([sampleExpense], { Food: 500 }, invalid);
      const second = computeMonthlyInsights([sampleExpense], { Food: 500 }, invalid);
      assert.deepEqual(first, expected);
      assert.deepEqual(first, second);
      assert.equal(Number.isNaN(first.budgetStreak.progressPercentage), false);
    }
  });

  it("excludes prior/next months, malformed expense dates, sub-cent amounts, and invalid budgets", () => {
    const expenses: Expense[] = [
      makeExpense({ id: "valid", date: "2026-12-10", amount: 42.5, category: "Food" }),
      makeExpense({ id: "prev", date: "2026-11-30", amount: 100, category: "Food" }),
      makeExpense({ id: "next", date: "2027-01-01", amount: 100, category: "Food" }),
      makeExpense({ id: "bad-date", date: "2026-12-32", amount: 50, category: "Food" }),
      makeExpense({ id: "sub-cent", date: "2026-12-10", amount: 0.001, category: "Bills" }),
      makeExpense({ id: "neg", date: "2026-12-10", amount: -10, category: "Bills" }),
      makeExpense({ id: "nan", date: "2026-12-10", amount: Number.NaN, category: "Bills" }),
    ];

    const budgets: CategoryBudgetMap = {
      Food: 0,
      Bills: -100,
      Shopping: Number.NaN,
      Entertainment: Number.POSITIVE_INFINITY,
      Other: 1_000_001,
    };

    const result = computeMonthlyInsights(expenses, budgets, "2026-12-15");
    assert.equal(result.totalSpending, 42.5);
    assert.equal(result.transactionCount, 1);
    assert.equal(result.categoryBreakdown.length, 1);
    assert.equal(result.budgetStreak.status, "no-budget");
    assert.equal(result.budgetStreak.totalMonthlyBudget, 0);
  });

  it("never mutates caller-provided expenses or budgets", () => {
    const expenses: readonly Expense[] = Object.freeze([
      Object.freeze(
        makeExpense({ id: "1", date: "2026-12-10", amount: 25, category: "Food" })
      ),
      Object.freeze(
        makeExpense({ id: "2", date: "2026-12-11", amount: 15, category: "Bills" })
      ),
    ]);
    const budgets: CategoryBudgetMap = Object.freeze({ Food: 300, Bills: 200 });

    const beforeExpenses = JSON.stringify(expenses);
    const beforeBudgets = JSON.stringify(budgets);

    const result = computeMonthlyInsights(expenses, budgets, "2026-12-12");
    assert.equal(result.totalSpending, 40);
    assert.equal(JSON.stringify(expenses), beforeExpenses);
    assert.equal(JSON.stringify(budgets), beforeBudgets);
  });
});
