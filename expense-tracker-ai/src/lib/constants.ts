import { Expense, ExpenseCategory } from "@/types/expense";

export interface CategoryStyle {
  label: ExpenseCategory;
  hex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
  ringClass: string;
}

export const CATEGORY_STYLES: Record<ExpenseCategory, CategoryStyle> = {
  Food: {
    label: "Food",
    hex: "#f97316",
    bgClass: "bg-orange-50",
    textClass: "text-orange-700",
    borderClass: "border-orange-200",
    dotClass: "bg-orange-500",
    ringClass: "ring-orange-500/20",
  },
  Transportation: {
    label: "Transportation",
    hex: "#3b82f6",
    bgClass: "bg-blue-50",
    textClass: "text-blue-700",
    borderClass: "border-blue-200",
    dotClass: "bg-blue-500",
    ringClass: "ring-blue-500/20",
  },
  Entertainment: {
    label: "Entertainment",
    hex: "#a855f7",
    bgClass: "bg-purple-50",
    textClass: "text-purple-700",
    borderClass: "border-purple-200",
    dotClass: "bg-purple-500",
    ringClass: "ring-purple-500/20",
  },
  Shopping: {
    label: "Shopping",
    hex: "#ec4899",
    bgClass: "bg-pink-50",
    textClass: "text-pink-700",
    borderClass: "border-pink-200",
    dotClass: "bg-pink-500",
    ringClass: "ring-pink-500/20",
  },
  Bills: {
    label: "Bills",
    hex: "#10b981",
    bgClass: "bg-emerald-50",
    textClass: "text-emerald-700",
    borderClass: "border-emerald-200",
    dotClass: "bg-emerald-500",
    ringClass: "ring-emerald-500/20",
  },
  Other: {
    label: "Other",
    hex: "#64748b",
    bgClass: "bg-slate-100",
    textClass: "text-slate-700",
    borderClass: "border-slate-200",
    dotClass: "bg-slate-500",
    ringClass: "ring-slate-500/20",
  },
};

export const STORAGE_KEY = "expense-tracker:v1:expenses";

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createSampleExpenses(): Expense[] {
  const now = new Date().toISOString();
  const items: Array<{
    days: number;
    amount: number;
    category: ExpenseCategory;
    description: string;
  }> = [
    { days: 0, amount: 18.5, category: "Food", description: "Artisan coffee and breakfast sandwich" },
    { days: 1, amount: 84.2, category: "Food", description: "Weekly grocery run at Trader Joe's" },
    { days: 2, amount: 42.0, category: "Transportation", description: "Monthly metro transit card reload" },
    { days: 3, amount: 129.99, category: "Bills", description: "High-speed fiber internet & phone bill" },
    { days: 5, amount: 34.5, category: "Entertainment", description: "Weekend cinema tickets and popcorn" },
    { days: 6, amount: 68.75, category: "Shopping", description: "Running socks and desk lamp" },
    { days: 9, amount: 52.4, category: "Food", description: "Dinner with friends at Thai bistro" },
    { days: 12, amount: 26.8, category: "Transportation", description: "Airport rideshare trip" },
    { days: 18, amount: 96.0, category: "Bills", description: "Electricity and water utility bill" },
    { days: 25, amount: 15.99, category: "Entertainment", description: "Music & streaming subscriptions" },
    { days: 36, amount: 112.4, category: "Shopping", description: "Winter jacket and accessories" },
    { days: 42, amount: 74.6, category: "Food", description: "Supermarket pantry restock" },
    { days: 65, amount: 145.0, category: "Bills", description: "Monthly utilities and cloud backup" },
    { days: 72, amount: 49.0, category: "Other", description: "Annual domain renewal and stationery" },
    { days: 98, amount: 64.3, category: "Transportation", description: "Fuel fill-up and car wash" },
  ];

  return items.map((item, idx) => ({
    id: `sample-${idx + 1}-${Date.now()}`,
    date: daysAgo(item.days),
    amount: item.amount,
    category: item.category,
    description: item.description,
    createdAt: now,
    updatedAt: now,
  }));
}
