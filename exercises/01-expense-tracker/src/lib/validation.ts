import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseFormErrors,
  ExpenseFormValues,
} from "@/types/expense";

export function validateExpenseForm(
  values: ExpenseFormValues
): ExpenseFormErrors {
  const errors: ExpenseFormErrors = {};

  // Date validation
  if (!values.date || !/^\d{4}-\d{2}-\d{2}$/.test(values.date)) {
    errors.date = "Please choose a valid date.";
  } else {
    const [year, month, day] = values.date.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);
    const isValidCalendarDate =
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day;
    if (!isValidCalendarDate) {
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
