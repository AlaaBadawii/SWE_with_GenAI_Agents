import type {
  CategorySummary,
  ExpenseCategory,
  SortOption,
} from "@/types/expense";

export const EXPORT_FORMATS = ["csv", "json", "pdf"] as const;

export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export type ExportScope = "all" | "filtered";

export interface ExportFilterCriteria {
  scope: ExportScope;
  startDate: string;
  endDate: string;
  categories: ExpenseCategory[];
  sortBy: SortOption;
}

export interface ExportOptions {
  format: ExportFormat;
  filters: ExportFilterCriteria;
  includeSummary: boolean;
  customFilename?: string;
}

export type ExportValidationErrorCode =
  | "INVALID_SCOPE"
  | "INVALID_START_DATE"
  | "INVALID_END_DATE"
  | "DATE_RANGE_INVERTED"
  | "INVALID_CATEGORY"
  | "EMPTY_DATASET"
  | "UNSUPPORTED_FORMAT"
  | "GENERATION_FAILED";

export interface ExportValidationError {
  code: ExportValidationErrorCode;
  field?: "scope" | "startDate" | "endDate" | "categories" | "dataset" | "format";
  message: string;
}

export interface ExportSummary {
  totalExpenses: number;
  totalAmount: number;
  averageAmount: number;
  minAmount: number;
  maxAmount: number;
  dateRange: {
    earliest: string | null;
    latest: string | null;
  };
  categoryBreakdown: CategorySummary[];
  topCategory: CategorySummary | null;
}

export interface ExportPayload {
  format: ExportFormat;
  filename: string;
  mimeType: string;
  content: string | Uint8Array;
  sizeBytes: number;
  expenseCount: number;
  summary: ExportSummary;
  generatedAt: string;
}

export type ExportResult =
  | {
      ok: true;
      payload: ExportPayload;
    }
  | {
      ok: false;
      error: string;
      errors: ExportValidationError[];
    };

export const DEFAULT_EXPORT_FILTERS: ExportFilterCriteria = {
  scope: "all",
  startDate: "",
  endDate: "",
  categories: [],
  sortBy: "date-desc",
};

export const EXPORT_MIME_TYPES: Record<ExportFormat, string> = {
  csv: "text/csv;charset=utf-8",
  json: "application/json;charset=utf-8",
  pdf: "application/pdf",
};
