import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";
import type { ExportTemplate, ExportTemplateId } from "./types";

export const EXPORT_TEMPLATES: ExportTemplate[] = [
  {
    id: "tax-report",
    name: "Tax Report",
    tagline: "Accountant-ready deduction ledger",
    description:
      "Itemized expense ledger grouped by tax-relevant categories with deductibility tags and annual totals.",
    badge: "CPA Ready",
    accentColor: "emerald",
    columns: ["Date", "Category", "Tax Tag", "Description", "Amount (USD)"],
    recommendedFormat: "CSV",
  },
  {
    id: "monthly-summary",
    name: "Monthly Summary",
    tagline: "Executive month-by-month rollup",
    description:
      "Aggregated monthly totals, transaction counts, average spend, and top category per month.",
    badge: "Executive",
    accentColor: "indigo",
    columns: ["Month", "Transactions", "Total Spend", "Avg Transaction", "Top Category"],
    recommendedFormat: "CSV",
  },
  {
    id: "category-analysis",
    name: "Category Analysis",
    tagline: "Deep-dive spending breakdown",
    description:
      "Per-category share of wallet, min/max ticket size, average spend, and transaction frequency.",
    badge: "Analytics",
    accentColor: "purple",
    columns: ["Category", "Transactions", "Total Spend", "Share (%)", "Average", "Max Expense"],
    recommendedFormat: "CSV",
  },
];

const TAX_TAG_MAP: Record<ExpenseCategory, string> = {
  Food: "Meals & Sustenance",
  Transportation: "Travel & Commute",
  Entertainment: "Discretionary / Client",
  Shopping: "Supplies & Equipment",
  Bills: "Utilities & Communications",
  Other: "Miscellaneous",
};

function escapeCsv(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface TemplateOutput {
  filename: string;
  csv: string;
  byteSize: number;
  rowCount: number;
  previewHeaders: string[];
  previewRows: string[][];
}

export function generateTemplateOutput(
  templateId: ExportTemplateId,
  expenses: Expense[]
): TemplateOutput {
  const today = new Date().toISOString().slice(0, 10);

  if (templateId === "tax-report") {
    const headers = ["Date", "Category", "Tax Tag", "Description", "Amount (USD)"];
    const sorted = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
    const rows = sorted.map((e) => [
      e.date,
      e.category,
      TAX_TAG_MAP[e.category],
      e.description,
      e.amount.toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join(
      "\r\n"
    );
    return {
      filename: `ledgerflow-tax-report-${today}.csv`,
      csv,
      byteSize: new Blob([csv]).size,
      rowCount: rows.length,
      previewHeaders: headers,
      previewRows: rows.slice(0, 8),
    };
  }

  if (templateId === "monthly-summary") {
    const headers = [
      "Month",
      "Transactions",
      "Total Spend",
      "Avg Transaction",
      "Top Category",
    ];
    const byMonth = new Map<
      string,
      { total: number; count: number; cats: Map<ExpenseCategory, number> }
    >();

    for (const e of expenses) {
      const m = e.date.slice(0, 7);
      const bucket = byMonth.get(m) ?? {
        total: 0,
        count: 0,
        cats: new Map<ExpenseCategory, number>(),
      };
      bucket.total += e.amount;
      bucket.count += 1;
      bucket.cats.set(e.category, (bucket.cats.get(e.category) ?? 0) + e.amount);
      byMonth.set(m, bucket);
    }

    const rows = Array.from(byMonth.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([month, data]) => {
        let topCat = "Other";
        let topVal = -1;
        data.cats.forEach((val, cat) => {
          if (val > topVal) {
            topVal = val;
            topCat = cat;
          }
        });
        return [
          month,
          String(data.count),
          data.total.toFixed(2),
          (data.total / data.count).toFixed(2),
          topCat,
        ];
      });

    const csv = [headers.join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join(
      "\r\n"
    );
    return {
      filename: `ledgerflow-monthly-summary-${today}.csv`,
      csv,
      byteSize: new Blob([csv]).size,
      rowCount: rows.length,
      previewHeaders: headers,
      previewRows: rows.slice(0, 8),
    };
  }

  // category-analysis
  const headers = [
    "Category",
    "Transactions",
    "Total Spend",
    "Share (%)",
    "Average",
    "Max Expense",
  ];
  const grandTotal = expenses.reduce((sum, e) => sum + e.amount, 0);
  const rows = EXPENSE_CATEGORIES.map((category) => {
    const matching = expenses.filter((e) => e.category === category);
    const total = matching.reduce((s, e) => s + e.amount, 0);
    const avg = matching.length > 0 ? total / matching.length : 0;
    const max = matching.length > 0 ? Math.max(...matching.map((e) => e.amount)) : 0;
    const share = grandTotal > 0 ? (total / grandTotal) * 100 : 0;
    return {
      total,
      row: [
        category,
        String(matching.length),
        total.toFixed(2),
        `${share.toFixed(1)}%`,
        avg.toFixed(2),
        max.toFixed(2),
      ],
    };
  })
    .sort((a, b) => b.total - a.total)
    .map((item) => item.row);

  const csv = [headers.join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join(
    "\r\n"
  );
  return {
    filename: `ledgerflow-category-analysis-${today}.csv`,
    csv,
    byteSize: new Blob([csv]).size,
    rowCount: rows.length,
    previewHeaders: headers,
    previewRows: rows,
  };
}

export function triggerCsvDownload(csv: string, filename: string): void {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
