import type { Expense } from "@/types/expense";
import { buildCsvExport } from "./csv";
import { buildExportFilename } from "./filename";
import {
  computeExportSummary,
  filterExpensesForExport,
  validateExportFilters,
} from "./filters";
import { buildJsonExport } from "./json";
import { buildPdfExport } from "./pdf";
import {
  EXPORT_FORMATS,
  EXPORT_MIME_TYPES,
  type ExportOptions,
  type ExportPayload,
  type ExportResult,
} from "./types";

export {
  DEFAULT_EXPORT_FILTERS,
  EXPORT_FORMATS,
  EXPORT_MIME_TYPES,
} from "./types";
export type {
  ExportFilterCriteria,
  ExportFormat,
  ExportOptions,
  ExportPayload,
  ExportResult,
  ExportScope,
  ExportSummary,
  ExportValidationError,
  ExportValidationErrorCode,
} from "./types";
export {
  computeExportSummary,
  describeFilterScope,
  filterExpensesForExport,
  isValidIsoDate,
  validateExportFilters,
} from "./filters";
export { buildExportFilename, sanitizeFilenameStem } from "./filename";
export { buildCsvExport, escapeCsvCell } from "./csv";
export { buildJsonExport } from "./json";
export { buildPdfExport, sanitizePdfText } from "./pdf";

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function generateExport(
  expenses: Expense[],
  options: ExportOptions,
  now: Date = new Date()
): ExportResult {
  if (!EXPORT_FORMATS.includes(options.format)) {
    return {
      ok: false,
      error: `Unsupported export format: ${String(options.format)}.`,
      errors: [
        {
          code: "UNSUPPORTED_FORMAT",
          field: "format",
          message: `Unsupported export format: ${String(options.format)}.`,
        },
      ],
    };
  }

  const filterErrors = validateExportFilters(options.filters);
  if (filterErrors.length > 0) {
    return {
      ok: false,
      error: filterErrors[0].message,
      errors: filterErrors,
    };
  }

  if (!Array.isArray(expenses) || expenses.length === 0) {
    return {
      ok: false,
      error: "No expenses are available to export.",
      errors: [
        {
          code: "EMPTY_DATASET",
          field: "dataset",
          message: "No expenses are available to export.",
        },
      ],
    };
  }

  const matchingExpenses = filterExpensesForExport(expenses, options.filters);
  if (matchingExpenses.length === 0) {
    return {
      ok: false,
      error: "No expenses match the selected export filters.",
      errors: [
        {
          code: "EMPTY_DATASET",
          field: "dataset",
          message: "No expenses match the selected export filters.",
        },
      ],
    };
  }

  try {
    const generatedAt = now.toISOString();
    const summary = computeExportSummary(matchingExpenses);
    const filename = buildExportFilename({
      format: options.format,
      filters: options.filters,
      customFilename: options.customFilename,
      generatedDate: toLocalIsoDate(now),
    });

    const formatOptions = {
      includeSummary: options.includeSummary,
      filters: options.filters,
      generatedAt,
    };

    let content: string | Uint8Array;
    if (options.format === "csv") {
      content = buildCsvExport(matchingExpenses, summary, formatOptions);
    } else if (options.format === "json") {
      content = buildJsonExport(matchingExpenses, summary, formatOptions);
    } else {
      content = buildPdfExport(matchingExpenses, summary, formatOptions);
    }

    const sizeBytes =
      typeof content === "string"
        ? new TextEncoder().encode(content).byteLength
        : content.byteLength;

    const payload: ExportPayload = {
      format: options.format,
      filename,
      mimeType: EXPORT_MIME_TYPES[options.format],
      content,
      sizeBytes,
      expenseCount: matchingExpenses.length,
      summary,
      generatedAt,
    };

    return { ok: true, payload };
  } catch (err) {
    const detail =
      err instanceof Error && err.message
        ? err.message
        : "An unexpected error occurred while generating the export.";
    return {
      ok: false,
      error: `Export failed: ${detail}`,
      errors: [
        {
          code: "GENERATION_FAILED",
          message: `Export failed: ${detail}`,
        },
      ],
    };
  }
}

export function triggerBrowserDownload(
  payload: ExportPayload,
  options?: { revokeDelayMs?: number }
): { ok: true } | { ok: false; error: string } {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return {
      ok: false,
      error: "File downloads are not supported in this environment.",
    };
  }

  let objectUrl: string | null = null;
  let link: HTMLAnchorElement | null = null;
  let downloadInitiated = false;

  try {
    const blobPart: BlobPart =
      payload.content instanceof Uint8Array
        ? payload.content.buffer instanceof ArrayBuffer &&
          payload.content.byteOffset === 0 &&
          payload.content.byteLength === payload.content.buffer.byteLength
          ? payload.content.buffer
          : new Uint8Array(payload.content)
        : payload.content;
    const blob = new Blob([blobPart], { type: payload.mimeType });
    objectUrl = URL.createObjectURL(blob);
    link = document.createElement("a");
    link.href = objectUrl;
    link.download = payload.filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    downloadInitiated = true;
    return { ok: true };
  } catch (err) {
    const detail =
      err instanceof Error && err.message
        ? err.message
        : "Browser blocked or failed to initiate the file download.";
    return {
      ok: false,
      error: `Download failed: ${detail}`,
    };
  } finally {
    if (link && link.parentNode) {
      link.parentNode.removeChild(link);
    }
    if (objectUrl) {
      const urlToRevoke = objectUrl;
      const revoke = () => {
        try {
          URL.revokeObjectURL(urlToRevoke);
        } catch {
          // Ignore cleanup errors
        }
      };

      const revokeDelayMs = options?.revokeDelayMs;
      if (
        downloadInitiated &&
        typeof revokeDelayMs === "number" &&
        revokeDelayMs > 0 &&
        typeof setTimeout === "function"
      ) {
        setTimeout(revoke, revokeDelayMs);
      } else {
        revoke();
      }
    }
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
