import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  BUDGET_MAX_AMOUNT,
  BUDGET_WARNING_THRESHOLD,
  BUDGETS_STORAGE_KEY,
  computeMonthlyBudgetSummary,
  loadBudgetsFromStorage,
  parseStoredBudgets,
  saveBudgetsToStorage,
  validateBudgetAmount,
} from "@/lib/budgets";
import type { CategoryBudgetMap } from "@/types/budget";
import type { Expense } from "@/types/expense";

interface MockStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

function createMemoryStorage(options?: {
  throwOnSet?: Error;
  throwOnGet?: Error;
}): MockStorage {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      if (options?.throwOnGet) throw options.throwOnGet;
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      if (options?.throwOnSet) throw options.throwOnSet;
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "exp-1",
    date: "2026-12-15",
    amount: 50,
    category: "Food",
    description: "Groceries",
    createdAt: "2026-12-15T10:00:00.000Z",
    updatedAt: "2026-12-15T10:00:00.000Z",
    ...overrides,
  };
}

const originalWindow = globalThis.window;

afterEach(() => {
  if (originalWindow === undefined) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (globalThis as any).window;
  } else {
    globalThis.window = originalWindow;
  }
});

describe("validateBudgetAmount", () => {
  it("treats empty or whitespace-only input as valid unset", () => {
    assert.deepEqual(validateBudgetAmount(""), {
      valid: true,
      value: undefined,
    });
    assert.deepEqual(validateBudgetAmount("   "), {
      valid: true,
      value: undefined,
    });
  });

  it("accepts positive integers and 1-2 decimal amounts up to BUDGET_MAX_AMOUNT", () => {
    assert.deepEqual(validateBudgetAmount("250"), { valid: true, value: 250 });
    assert.deepEqual(validateBudgetAmount(" 49.5 "), {
      valid: true,
      value: 49.5,
    });
    assert.deepEqual(validateBudgetAmount("19.99"), {
      valid: true,
      value: 19.99,
    });
    assert.deepEqual(validateBudgetAmount("0.01"), {
      valid: true,
      value: 0.01,
    });
    assert.deepEqual(validateBudgetAmount(String(BUDGET_MAX_AMOUNT)), {
      valid: true,
      value: BUDGET_MAX_AMOUNT,
    });
  });

  it("rejects zero, negative, non-numeric, >2 decimals, and amounts above BUDGET_MAX_AMOUNT", () => {
    for (const invalid of [
      "0",
      "0.00",
      "-10",
      "12.345",
      "abc",
      "$100",
      "1e3",
      String(BUDGET_MAX_AMOUNT + 0.01),
    ]) {
      const result = validateBudgetAmount(invalid);
      assert.equal(result.valid, false, `Expected "${invalid}" to be invalid`);
      assert.equal(typeof result.error, "string");
      assert.ok((result.error?.length ?? 0) > 0);
    }
  });
});

describe("parseStoredBudgets and localStorage persistence", () => {
  it("returns empty map without error when raw value is null", () => {
    assert.deepEqual(parseStoredBudgets(null), { data: {} });
  });

  it("round-trips valid budgets through saveBudgetsToStorage and loadBudgetsFromStorage", () => {
    const mockStorage = createMemoryStorage();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).window = { localStorage: mockStorage };

    const budgets: CategoryBudgetMap = {
      Food: 450.5,
      Bills: 800,
      Transportation: 120.25,
    };

    const saveResult = saveBudgetsToStorage(budgets);
    assert.deepEqual(saveResult, {});
    assert.ok(mockStorage.getItem(BUDGETS_STORAGE_KEY) !== null);

    const loadResult = loadBudgetsFromStorage();
    assert.equal(loadResult.error, undefined);
    assert.deepEqual(loadResult.data, budgets);
  });

  it("handles malformed JSON safely", () => {
    const result = parseStoredBudgets("{invalid json");
    assert.deepEqual(result.data, {});
    assert.ok(result.error);
  });

  it("handles non-object JSON roots safely", () => {
    for (const raw of ["[]", "null", '"Food"', "42", "true"]) {
      const result = parseStoredBudgets(raw);
      assert.deepEqual(result.data, {});
      assert.ok(result.error, `Expected error for root ${raw}`);
    }
  });

  it("skips invalid categories and amounts while preserving valid entries with a warning", () => {
    const raw = JSON.stringify({
      Food: 300.129, // cent-rounds to 300.13
      Bills: 500,
      UnknownCategory: 100,
      Shopping: -25,
      Entertainment: 0,
      Transportation: "150",
      Other: BUDGET_MAX_AMOUNT + 1,
    });

    const result = parseStoredBudgets(raw);
    assert.deepEqual(result.data, {
      Food: 300.13,
      Bills: 500,
    });
    assert.ok(result.error);
  });

  it("returns SSR-safe defaults when window is undefined", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (globalThis as any).window;
    assert.deepEqual(loadBudgetsFromStorage(), { data: {} });
    assert.deepEqual(saveBudgetsToStorage({ Food: 100 }), {});
  });

  it("handles localStorage quota and access errors gracefully", () => {
    const quotaError = new Error("QuotaExceededError");
    const mockStorage = createMemoryStorage({
      throwOnSet: quotaError,
      throwOnGet: new Error("SecurityError"),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).window = { localStorage: mockStorage };

    const saveResult = saveBudgetsToStorage({ Food: 200 });
    assert.ok(saveResult.error);

    const loadResult = loadBudgetsFromStorage();
    assert.deepEqual(loadResult.data, {});
    assert.ok(loadResult.error);
  });
});

describe("computeMonthlyBudgetSummary", () => {
  it("computes cent-accurate totals and filters strictly by monthKey", () => {
    const expenses: Expense[] = [
      makeExpense({ id: "1", date: "2026-12-01", category: "Food", amount: 0.1 }),
      makeExpense({ id: "2", date: "2026-12-02", category: "Food", amount: 0.2 }),
      makeExpense({
        id: "3",
        date: "2026-11-30",
        category: "Food",
        amount: 999.99,
      }),
      makeExpense({
        id: "4",
        date: "2027-01-01",
        category: "Bills",
        amount: 500,
      }),
    ];

    const summary = computeMonthlyBudgetSummary(
      expenses,
      { Food: 1 },
      "2026-12"
    );

    const food = summary.items.find((i) => i.category === "Food");
    assert.ok(food);
    assert.equal(food.spent, 0.3);
    assert.equal(food.remaining, 0.7);
    assert.equal(food.percentage, 30);
    assert.equal(food.status, "ok");
    assert.equal(food.transactionCount, 2);
    assert.equal(summary.totalSpentAllCategories, 0.3);
    assert.equal(summary.totalSpentInBudgetedCategories, 0.3);
    assert.equal(summary.totalBudget, 1);
    assert.equal(summary.overallPercentage, 30);
  });

  it("classifies ok, warning (>=80% and <=100%), exceeded (>100%), and unset statuses accurately", () => {
    assert.equal(BUDGET_WARNING_THRESHOLD, 80);

    const expenses: Expense[] = [
      makeExpense({ id: "1", category: "Food", amount: 100.01 }), // 100.01% -> exceeded
      makeExpense({ id: "2", category: "Bills", amount: 100 }), // 100% -> warning
      makeExpense({ id: "3", category: "Shopping", amount: 80 }), // 80% -> warning
      makeExpense({ id: "4", category: "Transportation", amount: 79.99 }), // 79.99% -> ok
      makeExpense({ id: "5", category: "Entertainment", amount: 45 }), // unset
    ];

    const budgets: CategoryBudgetMap = {
      Food: 100,
      Bills: 100,
      Shopping: 100,
      Transportation: 100,
    };

    const summary = computeMonthlyBudgetSummary(expenses, budgets, "2026-12");

    const byCategory = new Map(summary.items.map((i) => [i.category, i]));
    assert.equal(byCategory.get("Food")?.status, "exceeded");
    assert.equal(byCategory.get("Food")?.remaining, -0.01);
    assert.equal(byCategory.get("Bills")?.status, "warning");
    assert.equal(byCategory.get("Bills")?.remaining, 0);
    assert.equal(byCategory.get("Shopping")?.status, "warning");
    assert.equal(byCategory.get("Transportation")?.status, "ok");
    assert.equal(byCategory.get("Entertainment")?.status, "unset");
    assert.equal(byCategory.get("Entertainment")?.limit, null);
    assert.equal(byCategory.get("Entertainment")?.percentage, null);

    assert.equal(summary.budgetedCategoryCount, 4);
    assert.equal(summary.exceededCount, 1);
    assert.equal(summary.warningCount, 2);
    assert.equal(summary.totalBudget, 400);
    assert.equal(summary.totalSpentInBudgetedCategories, 360);
    assert.equal(summary.totalSpentAllCategories, 405);
    assert.equal(summary.overallPercentage, 90);
  });

  it("sorts items by exceeded -> warning -> ok (highest usage% first), then unset by spent desc", () => {
    const expenses: Expense[] = [
      makeExpense({ id: "1", category: "Food", amount: 120 }), // 120% exceeded
      makeExpense({ id: "2", category: "Bills", amount: 150 }), // 150% exceeded
      makeExpense({ id: "3", category: "Shopping", amount: 85 }), // 85% warning
      makeExpense({ id: "4", category: "Transportation", amount: 40 }), // 40% ok
      makeExpense({ id: "5", category: "Entertainment", amount: 30 }), // unset 30
      makeExpense({ id: "6", category: "Other", amount: 75 }), // unset 75
    ];

    const budgets: CategoryBudgetMap = {
      Food: 100,
      Bills: 100,
      Shopping: 100,
      Transportation: 100,
    };

    const summary = computeMonthlyBudgetSummary(expenses, budgets, "2026-12");
    assert.deepEqual(
      summary.items.map((i) => i.category),
      ["Bills", "Food", "Shopping", "Transportation", "Other", "Entertainment"]
    );
  });

  it("handles empty expenses and empty budgets cleanly", () => {
    const summary = computeMonthlyBudgetSummary([], {}, "2026-12");
    assert.equal(summary.monthKey, "2026-12");
    assert.equal(summary.totalBudget, 0);
    assert.equal(summary.totalSpentInBudgetedCategories, 0);
    assert.equal(summary.totalSpentAllCategories, 0);
    assert.equal(summary.overallPercentage, null);
    assert.equal(summary.budgetedCategoryCount, 0);
    assert.equal(summary.warningCount, 0);
    assert.equal(summary.exceededCount, 0);
    assert.equal(summary.items.length, 6);
    assert.ok(summary.items.every((item) => item.status === "unset"));
  });
});
