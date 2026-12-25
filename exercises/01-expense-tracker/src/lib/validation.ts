import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseFormErrors,
  ExpenseFormValues,
} from "@/types/expense";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCalendarDate(
  isoDate: string,
  minYear = 2000,
  maxYear = 2100
): boolean {
  if (typeof isoDate !== "string" || !ISO_DATE_PATTERN.test(isoDate)) {
    return false;
  }
  const [year, month, day] = isoDate.split("-").map(Number);
  if (year < minYear || year > maxYear) {
    return false;
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function isValidExpenseInput(input: {
  date: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
}): boolean {
  if (!input || typeof input !== "object") {
    return false;
  }
  if (!isValidCalendarDate(input.date, 2000, 2100)) {
    return false;
  }
  if (
    typeof input.amount !== "number" ||
    !Number.isFinite(input.amount) ||
    input.amount <= 0 ||
    input.amount > 1_000_000
  ) {
    return false;
  }
  if (
    typeof input.category !== "string" ||
    !EXPENSE_CATEGORIES.includes(input.category)
  ) {
    return false;
  }
  if (typeof input.description !== "string") {
    return false;
  }
  const trimmedDesc = input.description.trim();
  return trimmedDesc.length >= 2 && trimmedDesc.length <= 140;
}

export function validateExpenseForm(
  values: ExpenseFormValues
): ExpenseFormErrors {
  const errors: ExpenseFormErrors = {};

  // Date validation
  if (!values.date || !ISO_DATE_PATTERN.test(values.date)) {
    errors.date = "Please choose a valid date.";
  } else {
    const [year] = values.date.split("-").map(Number);
    if (!isValidCalendarDate(values.date, 0, 9999)) {
      errors.date = "Please enter a valid calendar date.";
    } else if (year < 2000 || year > 2100) {
      errors.date = "Date must be between 2000 and 2100.";
    }
  }

  // Amount validation
  const trimmedAmount = values.amount.trim();
  if (!trimmedAmount) {
    errors.amount = "Amount is required.";
  } else if (!/^\d+(\.\d{1,2})?$/.test(trimmedAmount)) {
    errors.amount = "Enter a positive number with up to 2 decimal places.";
  } else {
    const numeric = Number(trimmedAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      errors.amount = "Amount must be greater than $0.00.";
    } else if (numeric > 1_000_000) {
      errors.amount = "Amount cannot exceed $1,000,000.";
    }
  }

  // Category validation
  if (!EXPENSE_CATEGORIES.includes(values.category as ExpenseCategory)) {
    errors.category = "Please select a valid category.";
  }

  // Description validation
  const trimmedDesc = values.description.trim();
  if (!trimmedDesc) {
    errors.description = "Description is required.";
  } else if (trimmedDesc.length < 2) {
    errors.description = "Description must be at least 2 characters.";
  } else if (trimmedDesc.length > 140) {
    errors.description = "Description must be 140 characters or fewer.";
  }

  return errors;
}

export function hasFormErrors(errors: ExpenseFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
