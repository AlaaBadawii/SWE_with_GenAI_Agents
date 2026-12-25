import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CATEGORY_STYLES, createSampleExpenses } from "@/lib/constants";
import {
  getIsoMonthKey,
  getIsoMonthStart,
  getTodayLocalISO,
  isValidIsoCalendarDate,
  offsetIsoDateUTC,
  resolveQuickDateRange,
} from "@/lib/dates";
import {
  buildExpensesCsv,
  formatCompactCurrency,
  formatCurrency,
  formatDisplayDate,
  getMonthKey,
  getTodayISO,
} from "@/lib/format";
import { hasFormErrors, validateExpenseForm } from "@/lib/validation";
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseFormValues,
} from "@/types/expense";

describe("Date & quick-preset utilities (src/lib/dates.ts)", () => {
  it("validates ISO calendar dates, leap years, and year bounds", () => {
    assert.equal(isValidIsoCalendarDate("2026-12-25"), true);
    assert.equal(isValidIsoCalendarDate("2024-02-29"), true);
    assert.equal(isValidIsoCalendarDate("2000-02-29"), true);
    assert.equal(isValidIsoCalendarDate("1900-02-29"), false);
    assert.equal(isValidIsoCalendarDate("2026-02-29"), false);
    assert.equal(isValidIsoCalendarDate("2026-04-31"), false);
    assert.equal(isValidIsoCalendarDate("2026-13-01"), false);
    assert.equal(isValidIsoCalendarDate("2026-00-10"), false);
    assert.equal(isValidIsoCalendarDate("2026-01-00"), false);
    assert.equal(isValidIsoCalendarDate("2026-2-5"), false);
    assert.equal(isValidIsoCalendarDate("not-a-date"), false);
    assert.equal(isValidIsoCalendarDate(""), false);

    // Default year bounds [1900, 2100]
    assert.equal(isValidIsoCalendarDate("1899-12-31"), false);
    assert.equal(isValidIsoCalendarDate("1900-01-01"), true);
    assert.equal(isValidIsoCalendarDate("2100-12-31"), true);
    assert.equal(isValidIsoCalendarDate("2101-01-01"), false);

    // Custom year bounds including low years (< 100)
    assert.equal(isValidIsoCalendarDate("0050-05-15", 1, 9999), true);
    assert.equal(isValidIsoCalendarDate("0004-02-29", 1, 9999), true);
    assert.equal(isValidIsoCalendarDate("0003-02-29", 1, 9999), false);
    assert.equal(isValidIsoCalendarDate("1999-12-31", 2000, 2100), false);
  });

  it("formats local date instances with zero-padded YYYY-MM-DD", () => {
    assert.equal(getTodayLocalISO(new Date(2026, 0, 5, 14, 30)), "2026-01-05");
    assert.equal(getTodayLocalISO(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
  });

  it("performs DST-safe UTC day arithmetic across spring-forward, fall-back, and year boundaries", () => {
    // US spring-forward DST boundary (2026-03-08)
    assert.equal(offsetIsoDateUTC("2026-03-07", 2), "2026-03-09");
    assert.equal(offsetIsoDateUTC("2026-03-09", -2), "2026-03-07");

    // US fall-back DST boundary (2026-11-01)
    assert.equal(offsetIsoDateUTC("2026-10-31", 2), "2026-11-02");
    assert.equal(offsetIsoDateUTC("2026-11-02", -2), "2026-10-31");

    // Leap-year and year boundaries
    assert.equal(offsetIsoDateUTC("2024-03-01", -1), "2024-02-29");
    assert.equal(offsetIsoDateUTC("2026-03-01", -1), "2026-02-28");
    assert.equal(offsetIsoDateUTC("2026-01-01", -1), "2025-12-31");
    assert.equal(offsetIsoDateUTC("2025-12-31", 1), "2026-01-01");

    assert.throws(() => offsetIsoDateUTC("2026-02-29", 1));
    assert.throws(() => offsetIsoDateUTC("2026-12-25", Number.NaN));
  });

  it("derives month keys, month starts, and inclusive quick date ranges", () => {
    assert.equal(getIsoMonthStart("2026-12-25"), "2026-12-01");
    assert.equal(getIsoMonthKey("2026-12-25"), "2026-12");

    assert.deepEqual(resolveQuickDateRange("all", "2026-12-25"), {
      startDate: "",
      endDate: "",
    });
    assert.deepEqual(resolveQuickDateRange("this-month", "2026-12-25"), {
      startDate: "2026-12-01",
      endDate: "2026-12-25",
    });

    const range30d = resolveQuickDateRange("30d", "2026-12-25");
    assert.deepEqual(range30d, {
      startDate: "2026-11-26",
      endDate: "2026-12-25",
    });
    const days30 =
      (Date.parse(`${range30d.endDate}T00:00:00Z`) -
        Date.parse(`${range30d.startDate}T00:00:00Z`)) /
        86_400_000 +
      1;
    assert.equal(days30, 30);

    const range90d = resolveQuickDateRange("90d", "2026-12-25");
    assert.deepEqual(range90d, {
      startDate: "2026-09-27",
      endDate: "2026-12-25",
    });
    const days90 =
      (Date.parse(`${range90d.endDate}T00:00:00Z`) -
        Date.parse(`${range90d.startDate}T00:00:00Z`)) /
        86_400_000 +
      1;
    assert.equal(days90, 90);
  });
});

describe("Expense form validation (src/lib/validation.ts)", () => {
  const validForm: ExpenseFormValues = {
    date: "2026-12-25",
    amount: "42.50",
    category: "Food",
    description: "Holiday lunch",
  };

  it("accepts valid forms and reports no errors", () => {
    const errors = validateExpenseForm(validForm);
    assert.deepEqual(errors, {});
    assert.equal(hasFormErrors(errors), false);
  });

  it("rejects invalid calendar dates and out-of-range years", () => {
    for (const badDate of ["", "2026/12/25", "2026-02-29", "2026-04-31"]) {
      const errors = validateExpenseForm({ ...validForm, date: badDate });
      assert.ok(errors.date, `Expected date error for ${badDate}`);
      assert.equal(hasFormErrors(errors), true);
    }

    for (const outOfBounds of ["1999-12-31", "2101-01-01"]) {
      const errors = validateExpenseForm({ ...validForm, date: outOfBounds });
      assert.ok(errors.date, `Expected year-bound error for ${outOfBounds}`);
    }

    for (const boundary of ["2000-01-01", "2100-12-31", "2024-02-29"]) {
      const errors = validateExpenseForm({ ...validForm, date: boundary });
      assert.equal(errors.date, undefined, `Expected ${boundary} to be valid`);
    }
  });

  it("validates amount edge cases", () => {
    for (const invalidAmount of ["", "   ", "0", "0.00", "-5", "12.345", "1000000.01", "abc"]) {
      const errors = validateExpenseForm({ ...validForm, amount: invalidAmount });
      assert.ok(errors.amount, `Expected amount error for "${invalidAmount}"`);
    }

    for (const validAmount of ["0.01", "10", "42.5", "1000000", " 999999.99 "]) {
      const errors = validateExpenseForm({ ...validForm, amount: validAmount });
      assert.equal(errors.amount, undefined, `Expected "${validAmount}" to be valid`);
    }
  });

  it("validates categories and description length bounds", () => {
    const badCategory = validateExpenseForm({
      ...validForm,
      category: "Travel" as ExpenseFormValues["category"],
    });
    assert.ok(badCategory.category);

    for (const invalidDesc of ["", "   ", "a", "x".repeat(141)]) {
      const errors = validateExpenseForm({ ...validForm, description: invalidDesc });
      assert.ok(errors.description, `Expected description error for length ${invalidDesc.length}`);
    }

    for (const validDesc of ["ab", "x".repeat(140)]) {
      const errors = validateExpenseForm({ ...validForm, description: validDesc });
      assert.equal(errors.description, undefined);
    }
  });
});

describe("Formatting & CSV helpers (src/lib/format.ts)", () => {
  it("formats standard and compact currency values accurately", () => {
    assert.equal(formatCurrency(0), "$0.00");
    assert.equal(formatCurrency(1234.5), "$1,234.50");
    assert.equal(formatCurrency(-42.1), "-$42.10");

    assert.equal(formatCompactCurrency(999.99), "$999.99");
    assert.equal(formatCompactCurrency(-250.5), "-$250.50");
    assert.equal(formatCompactCurrency(1500), "$1.5K");
    assert.equal(formatCompactCurrency(-2500), "-$2.5K");
    assert.equal(formatCompactCurrency(1_200_000), "$1.2M");
  });

  it("formats UTC display dates stably and returns invalid dates unchanged", () => {
    assert.equal(formatDisplayDate("2026-01-01"), "Jan 1, 2026");
    assert.equal(formatDisplayDate("2024-02-29"), "Feb 29, 2024");
    assert.equal(formatDisplayDate("2026-12-25"), "Dec 25, 2026");

    assert.equal(formatDisplayDate("2026-02-29"), "2026-02-29");
    assert.equal(formatDisplayDate("2026-04-31"), "2026-04-31");
    assert.equal(formatDisplayDate("not-a-date"), "not-a-date");
  });

  it("delegates month key and today ISO helpers consistently", () => {
    assert.equal(getMonthKey("2026-12-25"), "2026-12");
    assert.match(getTodayISO(), /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(getTodayISO(), getTodayLocalISO());
  });

  it("builds RFC 4180 CSV with CWE-1236 formula neutralization", () => {
    const expenses: Expense[] = [
      {
        id: "e1",
        date: "2026-12-20",
        category: "Food",
        description: '=SUM(A1), "quoted"',
        amount: 12.5,
        createdAt: "2026-12-20T10:00:00.000Z",
        updatedAt: "2026-12-20T10:00:00.000Z",
      },
      {
        id: "e2",
        date: "2026-12-21",
        category: "Other",
        description: "@cmd|+1\nline2",
        amount: 5,
        createdAt: "2026-12-21T10:00:00.000Z",
        updatedAt: "2026-12-21T10:00:00.000Z",
      },
      {
        id: "e3",
        date: "2026-12-22",
        category: "Bills",
        description: "=SUM(A1)",
        amount: 99.99,
        createdAt: "2026-12-22T10:00:00.000Z",
        updatedAt: "2026-12-22T10:00:00.000Z",
      },
    ];

    const csv = buildExpensesCsv(expenses);
    assert.equal(
      csv,
      [
        "Date,Category,Description,Amount (USD)",
        '2026-12-20,Food,"\'=SUM(A1), ""quoted""",12.50',
        '2026-12-21,Other,"\'@cmd|+1\nline2",5.00',
        "2026-12-22,Bills,'=SUM(A1),99.99",
      ].join("\r\n")
    );
  });
});

describe("Constants & sample dataset (src/lib/constants.ts)", () => {
  it("generates 15 valid sample expenses with full CATEGORY_STYLES coverage", () => {
    for (const category of EXPENSE_CATEGORIES) {
      const style = CATEGORY_STYLES[category];
      assert.ok(style, `Missing CATEGORY_STYLES entry for ${category}`);
      assert.equal(style.label, category);
      assert.match(style.hex, /^#[0-9a-f]{6}$/i);
    }

    const samples = createSampleExpenses();
    assert.equal(samples.length, 15);

    const ids = new Set<string>();
    for (const sample of samples) {
      assert.equal(ids.has(sample.id), false, `Duplicate sample id: ${sample.id}`);
      ids.add(sample.id);

      const errors = validateExpenseForm({
        date: sample.date,
        amount: sample.amount.toFixed(2),
        category: sample.category,
        description: sample.description,
      });
      assert.equal(
        hasFormErrors(errors),
        false,
        `Sample expense ${sample.id} failed validation: ${JSON.stringify(errors)}`
      );
    }
  });
});
