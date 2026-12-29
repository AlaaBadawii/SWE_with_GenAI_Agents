import { getTodayISO } from "@/lib/format";
import { EXPENSE_CATEGORIES } from "@/types/expense";
import type { ExportFilterCriteria, ExportFormat } from "./types";

const MAX_STEM_LENGTH = 96;
const WINDOWS_RESERVED_NAME_PATTERN =
  /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

function slugifySegment(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function sanitizeFilenameStem(raw: string): string {
  const withoutExtension = raw.trim().replace(/\.(csv|json|pdf)$/i, "");
  const cleaned = withoutExtension
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^[._-]+|[._-]+$/g, "");

  const safeStem = WINDOWS_RESERVED_NAME_PATTERN.test(cleaned)
    ? `export-${cleaned}`
    : cleaned;

  return safeStem.slice(0, MAX_STEM_LENGTH);
}

export function buildExportFilename(options: {
  format: ExportFormat;
  filters: ExportFilterCriteria;
  customFilename?: string;
  generatedDate?: string;
}): string {
  const { format, filters, customFilename, generatedDate = getTodayISO() } = options;

  if (customFilename && customFilename.trim().length > 0) {
    const safeCustom = sanitizeFilenameStem(customFilename);
    if (safeCustom.length > 0) {
      return `${safeCustom}.${format}`;
    }
  }

  const segments: string[] = ["ledgerflow-expenses"];

  if (filters.scope === "all") {
    segments.push("all");
  } else {
    const uniqueCategories = Array.from(new Set(filters.categories));
    const hasCategorySubset =
      uniqueCategories.length > 0 &&
      uniqueCategories.length < EXPENSE_CATEGORIES.length;

    if (hasCategorySubset) {
      if (uniqueCategories.length <= 2) {
        segments.push(uniqueCategories.map(slugifySegment).join("-"));
      } else {
        segments.push(`${uniqueCategories.length}-categories`);
      }
    }

    const start = filters.startDate.trim();
    const end = filters.endDate.trim();
    if (start && end) {
      segments.push(`${start}_to_${end}`);
    } else if (start) {
      segments.push(`from-${start}`);
    } else if (end) {
      segments.push(`through-${end}`);
    } else if (!hasCategorySubset) {
      segments.push("filtered");
    }
  }

  const dateStamp = /^\d{4}-\d{2}-\d{2}$/.test(generatedDate)
    ? generatedDate
    : getTodayISO();
  segments.push(dateStamp);

  const stem = segments.join("-").slice(0, MAX_STEM_LENGTH).replace(/-+$/, "");
  return `${stem}.${format}`;
}
