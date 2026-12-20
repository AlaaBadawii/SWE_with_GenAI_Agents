import type { Expense } from "@/types/expense";
import { generateCsvContent } from "./csvExporter";
import { computeExportSummary, filterExpensesForExport } from "./filterExpenses";
import { generateJsonContent } from "./jsonExporter";
import { generatePdfBytes } from "./pdfExporter";
import {
  EXPORT_FORMATS,
  ExportConfig,
  ExportResult,
  sanitizeFilename,
} from "./types";

export function buildExportArtifact(
  expenses: Expense[],
  config: ExportConfig
): {
  blob: Blob;
  filename: string;
  byteSize: number;
  recordCount: number;
  rawPreview: string | null;
} {
  const filtered = filterExpensesForExport(expenses, config);
  const summary = computeExportSummary(filtered);
  const formatMeta =
    EXPORT_FORMATS.find((f) => f.id === config.format) ?? EXPORT_FORMATS[0];
  const finalFilename = `${sanitizeFilename(config.filename)}${formatMeta.extension}`;

  if (config.format === "csv") {
    const csv = generateCsvContent(filtered, config, summary);
    const blob = new Blob([csv], { type: formatMeta.mimeType });
    return {
      blob,
      filename: finalFilename,
      byteSize: blob.size,
      recordCount: filtered.length,
      rawPreview: csv.replace(/^\uFEFF/, ""),
    };
  }

  if (config.format === "json") {
    const json = generateJsonContent(filtered, config, summary);
    const blob = new Blob([json], { type: formatMeta.mimeType });
    return {
      blob,
      filename: finalFilename,
      byteSize: blob.size,
      recordCount: filtered.length,
      rawPreview: json,
    };
  }

  const pdfBytes = generatePdfBytes(filtered, config, summary);
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], {
    type: formatMeta.mimeType,
  });
  return {
    blob,
    filename: finalFilename,
    byteSize: blob.size,
    recordCount: filtered.length,
    rawPreview: null,
  };
}

export async function executeExport(
  expenses: Expense[],
  config: ExportConfig
): Promise<ExportResult> {
  // Brief async yield so loading state renders smoothly even for small datasets
  await new Promise((resolve) => window.setTimeout(resolve, 420));

  const artifact = buildExportArtifact(expenses, config);

  const url = URL.createObjectURL(artifact.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = artifact.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    filename: artifact.filename,
    format: config.format,
    recordCount: artifact.recordCount,
    byteSize: artifact.byteSize,
  };
}

export * from "./types";
export * from "./filterExpenses";
