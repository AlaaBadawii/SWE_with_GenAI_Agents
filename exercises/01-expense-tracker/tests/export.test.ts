import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCsvExport,
  buildExportFilename,
  buildJsonExport,
  buildPdfExport,
  computeExportSummary,
  DEFAULT_EXPORT_FILTERS,
  escapeCsvCell,
  filterExpensesForExport,
  formatFileSize,
  generateExport,
  isValidIsoDate,
  sanitizeFilenameStem,
  sanitizePdfText,
  triggerBrowserDownload,
  validateExportFilters,
  type ExportFilterCriteria,
  type ExportFormat,
} from "@/lib/export";
import type { Expense, ExpenseCategory } from "@/types/expense";

function makeExpense(overrides: Partial<Expense> & { id: string }): Expense {
  return {
    date: "2026-12-15",
    amount: 25.0,
    category: "Food",
    description: "Lunch at cafe",
    createdAt: "2026-12-15T12:00:00.000Z",
    updatedAt: "2026-12-15T12:00:00.000Z",
    ...overrides,
  };
}

const SAMPLE_EXPENSES: Expense[] = [
  makeExpense({
    id: "exp-1",
    date: "2026-12-20",
    amount: 18.5,
    category: "Food",
    description: "Coffee & croissant",
  }),
  makeExpense({
    id: "exp-2",
    date: "2026-12-18",
    amount: 129.99,
    category: "Bills",
    description: "Fiber internet, monthly plan",
  }),
  makeExpense({
    id: "exp-3",
    date: "2026-12-10",
    amount: 42.0,
    category: "Transportation",
    description: "Metro card reload",
  }),
  makeExpense({
    id: "exp-4",
    date: "2026-11-25",
    amount: 84.2,
    category: "Food",
    description: 'Grocery run at "Trader Joe\'s"',
  }),
  makeExpense({
    id: "exp-5",
    date: "2026-11-05",
    amount: 64.31,
    category: "Shopping",
    description: "Desk lamp (LED) & cable",
  }),
];

describe("Date and Filter Validation", () => {
  it("validates ISO calendar dates accurately", () => {
    assert.equal(isValidIsoDate("2026-12-25"), true);
    assert.equal(isValidIsoDate("2024-02-29"), true); // leap year
    assert.equal(isValidIsoDate("2026-02-29"), false); // non-leap year
    assert.equal(isValidIsoDate("2026-04-31"), false);
    assert.equal(isValidIsoDate("2026-13-01"), false);
    assert.equal(isValidIsoDate("2026-1-5"), false);
    assert.equal(isValidIsoDate("invalid"), false);
    assert.equal(isValidIsoDate("1850-01-01"), false);
  });

  it("accepts valid filters and scope='all'", () => {
    assert.deepEqual(validateExportFilters(DEFAULT_EXPORT_FILTERS), []);
    assert.deepEqual(
      validateExportFilters({
        scope: "filtered",
        startDate: "2026-11-01",
        endDate: "2026-12-31",
        categories: ["Food", "Bills"],
        sortBy: "date-desc",
      }),
      []
    );
    // Scope 'all' ignores stray date inputs
    assert.deepEqual(
      validateExportFilters({
        scope: "all",
        startDate: "2026-12-31",
        endDate: "2026-01-01",
        categories: [],
        sortBy: "date-desc",
      }),
      []
    );
  });

  it("rejects inverted date ranges, invalid calendar dates, invalid categories, and invalid scopes", () => {
    const inverted = validateExportFilters({
      scope: "filtered",
      startDate: "2026-12-20",
      endDate: "2026-12-10",
      categories: [],
      sortBy: "date-desc",
    });
    assert.equal(inverted.length, 1);
    assert.equal(inverted[0].code, "DATE_RANGE_INVERTED");

    const badDates = validateExportFilters({
      scope: "filtered",
      startDate: "2026-02-30",
      endDate: "not-a-date",
      categories: [],
      sortBy: "date-desc",
    });
    assert.equal(badDates.length, 2);
    assert.equal(badDates[0].code, "INVALID_START_DATE");
    assert.equal(badDates[1].code, "INVALID_END_DATE");

    const badCategory = validateExportFilters({
      scope: "filtered",
      startDate: "",
      endDate: "",
      categories: ["Food", "Crypto" as ExpenseCategory],
      sortBy: "date-desc",
    });
    assert.equal(badCategory.length, 1);
    assert.equal(badCategory[0].code, "INVALID_CATEGORY");

    const badScope = validateExportFilters({
      scope: "custom" as ExportFilterCriteria["scope"],
      startDate: "",
      endDate: "",
      categories: [],
      sortBy: "date-desc",
    });
    assert.equal(badScope.length, 1);
    assert.equal(badScope[0].code, "INVALID_SCOPE");
  });
});

describe("Filtering, Sorting, and Financial Summaries", () => {
  it("filters inclusively by date range and categories without mutating input", () => {
    const snapshot = [...SAMPLE_EXPENSES];

    const byDateAndCat = filterExpensesForExport(SAMPLE_EXPENSES, {
      scope: "filtered",
      startDate: "2026-11-25",
      endDate: "2026-12-20",
      categories: ["Food", "Bills"],
      sortBy: "amount-desc",
    });

    assert.deepEqual(
      byDateAndCat.map((e) => e.id),
      ["exp-2", "exp-4", "exp-1"]
    );
    assert.deepEqual(SAMPLE_EXPENSES, snapshot);
  });

  it("supports all sort orders", () => {
    const ascDates = filterExpensesForExport(SAMPLE_EXPENSES, {
      ...DEFAULT_EXPORT_FILTERS,
      sortBy: "date-asc",
    });
    assert.equal(ascDates[0].id, "exp-5");
    assert.equal(ascDates[ascDates.length - 1].id, "exp-1");

    const ascAmount = filterExpensesForExport(SAMPLE_EXPENSES, {
      ...DEFAULT_EXPORT_FILTERS,
      sortBy: "amount-asc",
    });
    assert.equal(ascAmount[0].id, "exp-1");
    assert.equal(ascAmount[ascAmount.length - 1].id, "exp-2");
  });

  it("computes cent-accurate financial summaries and category breakdowns", () => {
    const summary = computeExportSummary(SAMPLE_EXPENSES);
    // 18.50 + 129.99 + 42.00 + 84.20 + 64.31 = 339.00 exactly
    assert.equal(summary.totalExpenses, 5);
    assert.equal(summary.totalAmount, 339);
    assert.equal(summary.averageAmount, 67.8);
    assert.equal(summary.minAmount, 18.5);
    assert.equal(summary.maxAmount, 129.99);
    assert.deepEqual(summary.dateRange, {
      earliest: "2026-11-05",
      latest: "2026-12-20",
    });
    assert.equal(summary.topCategory?.category, "Bills");
    assert.equal(summary.topCategory?.total, 129.99);
    assert.equal(summary.categoryBreakdown.length, 4);

    // Floating-point edge case: 0.1 + 0.2
    const fpSummary = computeExportSummary([
      makeExpense({ id: "a", amount: 0.1 }),
      makeExpense({ id: "b", amount: 0.2 }),
    ]);
    assert.equal(fpSummary.totalAmount, 0.3);
  });

  it("handles empty datasets cleanly in computeExportSummary", () => {
    const empty = computeExportSummary([]);
    assert.equal(empty.totalExpenses, 0);
    assert.equal(empty.totalAmount, 0);
    assert.equal(empty.averageAmount, 0);
    assert.equal(empty.dateRange.earliest, null);
    assert.equal(empty.dateRange.latest, null);
    assert.equal(empty.topCategory, null);
    assert.deepEqual(empty.categoryBreakdown, []);
  });
});

describe("Meaningful Filename Generation", () => {
  it("builds descriptive filenames for all scopes and filter combinations", () => {
    assert.equal(
      buildExportFilename({
        format: "csv",
        filters: DEFAULT_EXPORT_FILTERS,
        generatedDate: "2026-12-25",
      }),
      "ledgerflow-expenses-all-2026-12-25.csv"
    );

    assert.equal(
      buildExportFilename({
        format: "pdf",
        filters: {
          scope: "filtered",
          startDate: "2026-12-01",
          endDate: "2026-12-25",
          categories: ["Food"],
          sortBy: "date-desc",
        },
        generatedDate: "2026-12-25",
      }),
      "ledgerflow-expenses-food-2026-12-01_to_2026-12-25-2026-12-25.pdf"
    );

    assert.equal(
      buildExportFilename({
        format: "json",
        filters: {
          scope: "filtered",
          startDate: "2026-11-01",
          endDate: "",
          categories: ["Food", "Bills", "Shopping"],
          sortBy: "date-desc",
        },
        generatedDate: "2026-12-25",
      }),
      "ledgerflow-expenses-3-categories-from-2026-11-01-2026-12-25.json"
    );
  });

  it("sanitizes custom filenames and prevents path traversal or duplicate extensions", () => {
    assert.equal(
      sanitizeFilenameStem("../../Q4 Résumé: Expenses?.pdf"),
      "Q4-Resume-Expenses"
    );
    assert.equal(
      buildExportFilename({
        format: "json",
        filters: DEFAULT_EXPORT_FILTERS,
        customFilename: "My Tax Report 2026.json",
        generatedDate: "2026-12-25",
      }),
      "My-Tax-Report-2026.json"
    );
    // Falls back to automatic name if sanitized custom name is empty
    assert.equal(
      buildExportFilename({
        format: "csv",
        filters: DEFAULT_EXPORT_FILTERS,
        customFilename: "///...***",
        generatedDate: "2026-12-25",
      }),
      "ledgerflow-expenses-all-2026-12-25.csv"
    );
  });

  it("neutralizes Windows reserved device names in custom filenames", () => {
    assert.equal(sanitizeFilenameStem("CON"), "export-CON");
    assert.equal(sanitizeFilenameStem("aux.pdf"), "export-aux");
    assert.equal(sanitizeFilenameStem("COM1"), "export-COM1");
    assert.equal(sanitizeFilenameStem("LPT9"), "export-LPT9");
    assert.equal(sanitizeFilenameStem("nul.backup.csv"), "export-nul.backup");
    assert.equal(
      buildExportFilename({
        format: "pdf",
        filters: DEFAULT_EXPORT_FILTERS,
        customFilename: "aux.pdf",
        generatedDate: "2026-12-25",
      }),
      "export-aux.pdf"
    );
    // Still caps length at 96 characters after prefixing
    const longReserved = `prn.${"a".repeat(120)}`;
    const sanitizedLong = sanitizeFilenameStem(longReserved);
    assert.ok(sanitizedLong.startsWith("export-prn."));
    assert.equal(sanitizedLong.length, 96);
  });
});

describe("CSV Export Formatter", () => {
  it("escapes RFC 4180 delimiters and neutralizes spreadsheet formula injection", () => {
    assert.equal(escapeCsvCell("plain text"), "plain text");
    assert.equal(escapeCsvCell('a, "b"\nc'), '"a, ""b""\nc"');
    assert.equal(escapeCsvCell("=SUM(A1:A10)"), "'=SUM(A1:A10)");
    assert.equal(escapeCsvCell("+1234"), "'+1234");
    assert.equal(escapeCsvCell("-cmd"), "'-cmd");
    assert.equal(escapeCsvCell("@HYPERLINK"), "'@HYPERLINK");
    assert.equal(escapeCsvCell("|calc"), "'|calc");
    assert.equal(escapeCsvCell("  =SUM(A1:A10)"), "'  =SUM(A1:A10)");
    assert.equal(escapeCsvCell("\u00A0+1234"), "'\u00A0+1234");
    assert.equal(escapeCsvCell("\n=cmd|' /C calc'!A0"), "\"'\n=cmd|' /C calc'!A0\"");
    assert.equal(escapeCsvCell("\t=1+1"), "'\t=1+1");
    assert.equal(escapeCsvCell("\rplain"), "\"'\rplain\"");
    assert.equal(escapeCsvCell("  |powershell"), "'  |powershell");
    assert.equal(escapeCsvCell(42.5), "42.5");
  });

  it("generates accurate CSV with expense details, financial summary, and category breakdown", () => {
    const summary = computeExportSummary(SAMPLE_EXPENSES);
    const csv = buildCsvExport(SAMPLE_EXPENSES, summary, {
      includeSummary: true,
      filters: DEFAULT_EXPORT_FILTERS,
      generatedAt: "2026-12-25T07:45:00.000Z",
    });

    const lines = csv.split("\r\n");
    assert.equal(
      lines[0],
      "Date,Category,Description,Amount (USD),Expense ID,Created At,Updated At"
    );
    assert.match(lines[2], /"Fiber internet, monthly plan",129\.99,exp-2/);
    assert.match(lines[4], /"Grocery run at ""Trader Joe's""",84\.20,exp-4/);
    assert.ok(csv.includes("Financial Summary"));
    assert.ok(csv.includes("Total Spending (USD),339.00"));
    assert.ok(csv.includes("Category Breakdown"));
    assert.ok(csv.includes("Bills,1,129.99,38.3"));
  });

  it("omits financial summary when includeSummary is false", () => {
    const summary = computeExportSummary(SAMPLE_EXPENSES);
    const csv = buildCsvExport(SAMPLE_EXPENSES, summary, {
      includeSummary: false,
      filters: DEFAULT_EXPORT_FILTERS,
      generatedAt: "2026-12-25T07:45:00.000Z",
    });
    assert.equal(csv.split("\r\n").length, SAMPLE_EXPENSES.length + 1);
    assert.equal(csv.includes("Financial Summary"), false);
  });
});

describe("JSON Export Formatter", () => {
  it("generates valid, structured JSON with metadata, summary, and expenses", () => {
    const summary = computeExportSummary(SAMPLE_EXPENSES);
    const json = buildJsonExport(SAMPLE_EXPENSES, summary, {
      includeSummary: true,
      filters: {
        scope: "filtered",
        startDate: "2026-11-01",
        endDate: "2026-12-31",
        categories: ["Food", "Bills"],
        sortBy: "date-desc",
      },
      generatedAt: "2026-12-25T07:45:00.000Z",
    });

    const parsed = JSON.parse(json);
    assert.equal(parsed.schemaVersion, "1.0");
    assert.equal(parsed.currency, "USD");
    assert.equal(parsed.exportedAt, "2026-12-25T07:45:00.000Z");
    assert.deepEqual(parsed.filters.categories, ["Food", "Bills"]);
    assert.equal(parsed.summary.totalAmount, 339);
    assert.equal(parsed.summary.totalExpenses, 5);
    assert.equal(parsed.expenses.length, 5);
    assert.equal(parsed.expenses[1].amount, 129.99);
  });

  it("omits summary object when includeSummary is false", () => {
    const summary = computeExportSummary(SAMPLE_EXPENSES);
    const parsed = JSON.parse(
      buildJsonExport(SAMPLE_EXPENSES, summary, {
        includeSummary: false,
        filters: DEFAULT_EXPORT_FILTERS,
        generatedAt: "2026-12-25T07:45:00.000Z",
      })
    );
    assert.equal("summary" in parsed, false);
    assert.equal(parsed.expenses.length, 5);
  });
});

describe("PDF Export Formatter", () => {
  function assertValidPdfStructure(bytes: Uint8Array) {
    const text = new TextDecoder("latin1").decode(bytes);
    assert.ok(text.startsWith("%PDF-1.4\n"), "Must start with %PDF-1.4 header");
    assert.ok(text.trimEnd().endsWith("%%EOF"), "Must end with %%EOF");

    // Extract startxref offset and verify xref table
    const startXrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
    assert.ok(startXrefMatch, "Must contain valid startxref pointer");
    const xrefOffset = Number(startXrefMatch[1]);
    assert.equal(
      text.slice(xrefOffset, xrefOffset + 4),
      "xref",
      "startxref byte offset must point directly to xref"
    );

    // Verify every single object offset in xref points to "<id> 0 obj"
    const xrefSection = text.slice(xrefOffset, text.indexOf("trailer", xrefOffset));
    const entryLines = xrefSection.trim().split("\n").slice(2);
    entryLines.forEach((line, index) => {
      if (index === 0) {
        assert.equal(line, "0000000000 65535 f ");
        return;
      }
      const offset = Number(line.slice(0, 10));
      const expectedPrefix = `${index} 0 obj\n`;
      assert.equal(
        text.slice(offset, offset + expectedPrefix.length),
        expectedPrefix,
        `xref offset for object ${index} must match exact byte offset`
      );
    });

    // Verify every stream's /Length matches actual byte length
    const streamRegex = /<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g;
    let streamCount = 0;
    let match: RegExpExecArray | null;
    while ((match = streamRegex.exec(text)) !== null) {
      streamCount += 1;
      const declaredLength = Number(match[1]);
      const actualLength = new TextEncoder().encode(match[2]).length;
      assert.equal(actualLength, declaredLength, "PDF stream /Length must be exact");
    }
    assert.ok(streamCount >= 1, "PDF must contain at least one page content stream");
    return text;
  }

  it("sanitizes special Unicode punctuation and accents safely for PDF", () => {
    assert.equal(sanitizePdfText("Café — “Latte” & ‘Brioche’…"), 'Cafe - "Latte" & \'Brioche\'...');
    assert.equal(sanitizePdfText("東京ランチ"), "[Non-Latin text]");
    assert.equal(sanitizePdfText("🚀🎉"), "[Non-Latin text]");
    assert.equal(sanitizePdfText(""), "");
    assert.equal(sanitizePdfText("   "), "");
  });

  it("renders non-Latin fallback and fits high-value summary cards without overflow", () => {
    const highValueExpenses: Expense[] = [
      makeExpense({
        id: "exp-high-1",
        date: "2026-12-20",
        amount: 999999.99,
        category: "Transportation",
        description: "東京出張 Shinkansen",
      }),
      makeExpense({
        id: "exp-high-2",
        date: "2026-12-21",
        amount: 1000000.0,
        category: "Transportation",
        description: "東京ランチ",
      }),
    ];
    const summary = computeExportSummary(highValueExpenses);
    const pdfBytes = buildPdfExport(highValueExpenses, summary, {
      includeSummary: true,
      filters: DEFAULT_EXPORT_FILTERS,
      generatedAt: "2026-12-25T07:45:00.000Z",
    });

    const pdfText = assertValidPdfStructure(pdfBytes);
    assert.ok(pdfText.includes("($1,999,999.99) Tj"));
    assert.ok(pdfText.includes("(Transportation) Tj"));
    assert.ok(pdfText.includes("([Non-Latin text]) Tj"));

    // Extreme amount should step down font size cleanly while remaining structurally valid
    const extremeExpenses: Expense[] = [
      makeExpense({
        id: "exp-extreme",
        date: "2026-12-22",
        amount: 123456789012.34,
        category: "Transportation",
        description: "Extreme value test",
      }),
    ];
    const extremeSummary = computeExportSummary(extremeExpenses);
    const extremePdf = buildPdfExport(extremeExpenses, extremeSummary, {
      includeSummary: true,
      filters: DEFAULT_EXPORT_FILTERS,
      generatedAt: "2026-12-25T07:45:00.000Z",
    });
    const extremeText = assertValidPdfStructure(extremePdf);
    assert.match(extremeText, /\/F2 (?:8\.5|9|9\.5|10|10\.5|11) Tf[\s\S]*?\(\$123,456,789,012\.34\) Tj/);
  });

  it("generates a structurally valid PDF with summary, category breakdown, and escaped text", () => {
    const trickyExpenses = [
      ...SAMPLE_EXPENSES,
      makeExpense({
        id: "exp-special",
        date: "2026-12-21",
        amount: 19.75,
        category: "Other",
        description: "Receipt (copy #1) \\ Café — special note",
      }),
    ];
    const summary = computeExportSummary(trickyExpenses);
    const pdfBytes = buildPdfExport(trickyExpenses, summary, {
      includeSummary: true,
      filters: DEFAULT_EXPORT_FILTERS,
      generatedAt: "2026-12-25T07:45:00.000Z",
    });

    const pdfText = assertValidPdfStructure(pdfBytes);
    assert.ok(pdfText.includes("(LedgerFlow) Tj"));
    assert.ok(pdfText.includes("(Financial Summary) Tj"));
    assert.ok(pdfText.includes("(Category Breakdown) Tj"));
    assert.ok(pdfText.includes("(Expense Details) Tj"));
    assert.ok(pdfText.includes("($358.75) Tj"));
    assert.ok(pdfText.includes("Receipt \\(copy #1\\) \\\\ Cafe - special note"));
    assert.ok(pdfText.includes("(Page 1 of 1) Tj"));
  });

  it("paginates cleanly across multiple pages for large datasets", () => {
    const manyExpenses: Expense[] = Array.from({ length: 55 }, (_, i) =>
      makeExpense({
        id: `bulk-${i + 1}`,
        date: `2026-11-${String((i % 28) + 1).padStart(2, "0")}`,
        amount: 12.5 + i,
        category: i % 2 === 0 ? "Food" : "Transportation",
        description: `Transaction #${i + 1} with a fairly detailed description to verify line wrapping and pagination`,
      })
    );
    const summary = computeExportSummary(manyExpenses);
    const pdfBytes = buildPdfExport(manyExpenses, summary, {
      includeSummary: true,
      filters: DEFAULT_EXPORT_FILTERS,
      generatedAt: "2026-12-25T07:45:00.000Z",
    });

    const pdfText = assertValidPdfStructure(pdfBytes);
    const pageMatches = pdfText.match(/\/Type \/Page\b/g) ?? [];
    assert.ok(pageMatches.length >= 2, "55 expenses should span multiple PDF pages");
    assert.ok(pdfText.includes(`(Page 1 of ${pageMatches.length}) Tj`));
    assert.ok(
      pdfText.includes(`(Page ${pageMatches.length} of ${pageMatches.length}) Tj`)
    );
  });
});

describe("Export Orchestrator and Error Handling", () => {
  const fixedNow = new Date(2026, 11, 25, 10, 30, 0);

  it("generates CSV, JSON, and PDF payloads end-to-end", () => {
    for (const format of ["csv", "json", "pdf"] as const) {
      const result = generateExport(
        SAMPLE_EXPENSES,
        {
          format,
          filters: DEFAULT_EXPORT_FILTERS,
          includeSummary: true,
        },
        fixedNow
      );

      assert.equal(result.ok, true, `${format} export should succeed`);
      if (result.ok) {
        assert.equal(result.payload.format, format);
        assert.equal(result.payload.expenseCount, 5);
        assert.equal(result.payload.summary.totalAmount, 339);
        assert.equal(
          result.payload.filename,
          `ledgerflow-expenses-all-2026-12-25.${format}`
        );
        assert.ok(result.payload.sizeBytes > 0);
      }
    }
  });

  it("gracefully rejects empty datasets, unmatched filters, invalid filters, and unsupported formats", () => {
    const emptySource = generateExport([], {
      format: "csv",
      filters: DEFAULT_EXPORT_FILTERS,
      includeSummary: true,
    });
    assert.equal(emptySource.ok, false);
    if (!emptySource.ok) {
      assert.equal(emptySource.errors[0].code, "EMPTY_DATASET");
    }

    const unmatchedFilter = generateExport(SAMPLE_EXPENSES, {
      format: "json",
      filters: {
        scope: "filtered",
        startDate: "2025-01-01",
        endDate: "2025-01-31",
        categories: ["Entertainment"],
        sortBy: "date-desc",
      },
      includeSummary: true,
    });
    assert.equal(unmatchedFilter.ok, false);
    if (!unmatchedFilter.ok) {
      assert.equal(unmatchedFilter.errors[0].code, "EMPTY_DATASET");
    }

    const invalidDateRange = generateExport(SAMPLE_EXPENSES, {
      format: "pdf",
      filters: {
        scope: "filtered",
        startDate: "2026-12-31",
        endDate: "2026-12-01",
        categories: [],
        sortBy: "date-desc",
      },
      includeSummary: true,
    });
    assert.equal(invalidDateRange.ok, false);
    if (!invalidDateRange.ok) {
      assert.equal(invalidDateRange.errors[0].code, "DATE_RANGE_INVERTED");
    }

    const badFormat = generateExport(SAMPLE_EXPENSES, {
      format: "xlsx" as ExportFormat,
      filters: DEFAULT_EXPORT_FILTERS,
      includeSummary: true,
    });
    assert.equal(badFormat.ok, false);
    if (!badFormat.ok) {
      assert.equal(badFormat.errors[0].code, "UNSUPPORTED_FORMAT");
    }
  });

  it("handles browser download failures and non-browser environments gracefully", () => {
    const generated = generateExport(
      SAMPLE_EXPENSES,
      {
        format: "csv",
        filters: DEFAULT_EXPORT_FILTERS,
        includeSummary: true,
      },
      fixedNow
    );
    assert.equal(generated.ok, true);
    if (!generated.ok) return;

    // Non-browser environment (Node without window/document)
    const nodeResult = triggerBrowserDownload(generated.payload);
    assert.equal(nodeResult.ok, false);

    // Mocked browser DOM: verifies click + revoke cleanup AND failure capture
    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    let clicked = false;
    let revokedUrl: string | null = null;
    let appended = false;
    let removed = false;

    const fakeLink = {
      href: "",
      download: "",
      style: { display: "" },
      parentNode: {
        removeChild() {
          removed = true;
        },
      },
      click() {
        clicked = true;
      },
    };

    try {
      (globalThis as unknown as Record<string, unknown>).window = {};
      (globalThis as unknown as Record<string, unknown>).document = {
        createElement: () => fakeLink,
        body: {
          appendChild: () => {
            appended = true;
          },
        },
      };
      URL.createObjectURL = () => "blob:mock-export-url";
      URL.revokeObjectURL = (url: string) => {
        revokedUrl = url;
      };

      const okResult = triggerBrowserDownload(generated.payload);
      assert.equal(okResult.ok, true);
      assert.equal(appended, true);
      assert.equal(clicked, true);
      assert.equal(removed, true);
      assert.equal(revokedUrl, "blob:mock-export-url");
      assert.equal(fakeLink.download, generated.payload.filename);

      // Simulate browser failure during createObjectURL
      URL.createObjectURL = () => {
        throw new Error("Quota exceeded");
      };
      const failResult = triggerBrowserDownload(generated.payload);
      assert.equal(failResult.ok, false);
      if (!failResult.ok) {
        assert.match(failResult.error, /Quota exceeded/);
      }
    } finally {
      (globalThis as unknown as Record<string, unknown>).window = originalWindow;
      (globalThis as unknown as Record<string, unknown>).document = originalDocument;
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  it("supports deferred object URL revocation when revokeDelayMs is provided", async () => {
    const generated = generateExport(
      SAMPLE_EXPENSES,
      {
        format: "pdf",
        filters: DEFAULT_EXPORT_FILTERS,
        includeSummary: true,
      },
      fixedNow
    );
    assert.equal(generated.ok, true);
    if (!generated.ok) return;

    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    let revokedUrl: string | null = null;
    const fakeLink = {
      href: "",
      download: "",
      style: { display: "" },
      parentNode: { removeChild() {} },
      click() {},
    };

    try {
      (globalThis as unknown as Record<string, unknown>).window = {};
      (globalThis as unknown as Record<string, unknown>).document = {
        createElement: () => fakeLink,
        body: { appendChild: () => {} },
      };
      URL.createObjectURL = () => "blob:deferred-export-url";
      URL.revokeObjectURL = (url: string) => {
        revokedUrl = url;
      };

      const res = triggerBrowserDownload(generated.payload, { revokeDelayMs: 25 });
      assert.equal(res.ok, true);
      assert.equal(revokedUrl, null, "URL should not be revoked synchronously");

      await new Promise((resolve) => setTimeout(resolve, 60));
      assert.equal(revokedUrl, "blob:deferred-export-url");
    } finally {
      (globalThis as unknown as Record<string, unknown>).window = originalWindow;
      (globalThis as unknown as Record<string, unknown>).document = originalDocument;
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  it("formats file sizes cleanly", () => {
    assert.equal(formatFileSize(512), "512 B");
    assert.equal(formatFileSize(2048), "2.0 KB");
    assert.equal(formatFileSize(1024 * 1024 * 1.5), "1.50 MB");
  });
});
