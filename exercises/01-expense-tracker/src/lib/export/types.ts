import type { ExpenseCategory } from "@/types/expense";

export type ExportFormat = "csv" | "json" | "pdf";

export interface ExportConfig {
  format: ExportFormat;
  startDate: string;
  endDate: string;
  categories: ExpenseCategory[];
  filename: string;
  includeSummaryRow: boolean;
}

export interface ExportSummary {
  recordCount: number;
  totalAmount: number;
  averageAmount: number;
  earliestDate: string | null;
  latestDate: string | null;
  categoryCounts: Record<ExpenseCategory, number>;
}

export interface ExportResult {
  filename: string;
  format: ExportFormat;
  recordCount: number;
  byteSize: number;
}

export interface FormatMetadata {
  id: ExportFormat;
  label: string;
  extension: string;
  mimeType: string;
  description: string;
  badge: string;
}

export const EXPORT_FORMATS: FormatMetadata[] = [
  {
    id: "csv",
    label: "CSV Spreadsheet",
    extension: ".csv",
    mimeType: "text/csv;charset=utf-8;",
    description: "Compatible with Excel, Google Sheets, and accounting tools.",
    badge: "Tabular",
  },
  {
    id: "json",
    label: "JSON Dataset",
    extension: ".json",
    mimeType: "application/json;charset=utf-8;",
    description: "Structured data with report metadata for backups or APIs.",
    badge: "Structured",
  },
  {
    id: "pdf",
    label: "PDF Report",
    extension: ".pdf",
    mimeType: "application/pdf",
    description: "Print-ready financial report with summary KPIs and table.",
    badge: "Document",
  },
];

export function sanitizeFilename(raw: string, fallback = "expense-report"): string {
  const cleaned = raw
    .trim()
    .replace(/\.(csv|json|pdf)$/i, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}
