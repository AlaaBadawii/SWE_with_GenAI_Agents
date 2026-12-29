import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import type { Expense } from "@/types/expense";
import { describeFilterScope } from "./filters";
import type { ExportFilterCriteria, ExportSummary } from "./types";

type RgbColor = [number, number, number];
type PdfFont = "F1" | "F2"; // F1 = Helvetica, F2 = Helvetica-Bold

const PAGE_WIDTH = 612; // US Letter width in pt
const PAGE_HEIGHT = 792; // US Letter height in pt
const MARGIN_X = 40;
const MARGIN_TOP = 40;
const MARGIN_BOTTOM = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 532pt

const COLOR_INDIGO: RgbColor = [79 / 255, 70 / 255, 229 / 255];
const COLOR_SLATE_900: RgbColor = [15 / 255, 23 / 255, 42 / 255];
const COLOR_SLATE_700: RgbColor = [51 / 255, 65 / 255, 85 / 255];
const COLOR_SLATE_500: RgbColor = [100 / 255, 116 / 255, 139 / 255];
const COLOR_SLATE_200: RgbColor = [226 / 255, 232 / 255, 240 / 255];
const COLOR_SLATE_100: RgbColor = [241 / 255, 245 / 255, 249 / 255];
const COLOR_SLATE_50: RgbColor = [248 / 255, 250 / 255, 252 / 255];
const COLOR_WHITE: RgbColor = [1, 1, 1];

function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return COLOR_INDIGO;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return COLOR_INDIGO;
  return [r, g, b];
}

function fmtNum(n: number): string {
  return Number(n.toFixed(3)).toString();
}

function fmtRgb(rgb: RgbColor): string {
  return `${fmtNum(rgb[0])} ${fmtNum(rgb[1])} ${fmtNum(rgb[2])}`;
}

export function sanitizePdfText(input: string): string {
  const cleaned = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "*")
    .replace(/\u00A0/g, " ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length === 0 && input.trim().length > 0) {
    return "[Non-Latin text]";
  }
  return cleaned;
}

function escapePdfString(text: string): string {
  return sanitizePdfText(text)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

// Approximate proportional character width ratios for Helvetica
function estimateCharWidth(char: string, fontSize: number, bold: boolean): number {
  let factor = 0.54;
  if ("ilI1.,|:;'!` ".includes(char)) {
    factor = 0.28;
  } else if ("fjrt()[]-".includes(char)) {
    factor = 0.34;
  } else if ("mwMW@%".includes(char)) {
    factor = 0.84;
  } else if (char >= "A" && char <= "Z") {
    factor = 0.67;
  } else if (char >= "0" && char <= "9") {
    factor = 0.56;
  }
  return fontSize * factor * (bold ? 1.05 : 1);
}

function measureSanitizedWidth(
  safe: string,
  fontSize: number,
  bold = false
): number {
  let width = 0;
  for (let i = 0; i < safe.length; i += 1) {
    width += estimateCharWidth(safe[i], fontSize, bold);
  }
  return width;
}

function measureTextWidth(text: string, fontSize: number, bold = false): number {
  return measureSanitizedWidth(sanitizePdfText(text), fontSize, bold);
}

function fitSingleLineText(
  text: string,
  maxWidth: number,
  baseSize: number,
  minSize = 8.5,
  bold = false
): { text: string; size: number } {
  const safe = sanitizePdfText(text);
  if (!safe) return { text: "", size: baseSize };

  for (
    let size = baseSize;
    size >= minSize;
    size = Number((size - 0.5).toFixed(2))
  ) {
    if (measureSanitizedWidth(safe, size, bold) <= maxWidth) {
      return { text: safe, size };
    }
  }

  const ellipsis = "...";
  const ellipsisWidth = measureSanitizedWidth(ellipsis, minSize, bold);
  const budget = Math.max(0, maxWidth - ellipsisWidth);
  let truncated = "";
  let width = 0;
  for (let i = 0; i < safe.length; i += 1) {
    const ch = safe[i];
    const chWidth = estimateCharWidth(ch, minSize, bold);
    if (width + chWidth > budget) {
      break;
    }
    truncated += ch;
    width += chWidth;
  }
  return { text: `${truncated.trimEnd()}${ellipsis}`, size: minSize };
}

function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  bold = false
): string[] {
  const safe = sanitizePdfText(text);
  if (!safe) return [""];

  const spaceWidth = estimateCharWidth(" ", fontSize, bold);
  const words = safe.split(" ");
  const lines: string[] = [];
  let currentLine = "";
  let currentWidth = 0;

  for (const word of words) {
    const wordWidth = measureSanitizedWidth(word, fontSize, bold);

    if (currentLine) {
      if (currentWidth + spaceWidth + wordWidth <= maxWidth) {
        currentLine = `${currentLine} ${word}`;
        currentWidth += spaceWidth + wordWidth;
        continue;
      }
      lines.push(currentLine);
      currentLine = "";
      currentWidth = 0;
    }

    if (wordWidth <= maxWidth) {
      currentLine = word;
      currentWidth = wordWidth;
      continue;
    }

    // Break oversized single word if needed
    let chunk = "";
    let chunkWidth = 0;
    for (let i = 0; i < word.length; i += 1) {
      const ch = word[i];
      const chWidth = estimateCharWidth(ch, fontSize, bold);
      if (chunkWidth + chWidth <= maxWidth) {
        chunk += ch;
        chunkWidth += chWidth;
      } else {
        if (chunk) lines.push(chunk);
        chunk = ch;
        chunkWidth = chWidth;
      }
    }
    currentLine = chunk;
    currentWidth = chunkWidth;
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines.length > 0 ? lines : [""];
}

class PdfPageBuilder {
  private commands: string[] = [];

  drawRect(
    x: number,
    yTop: number,
    width: number,
    height: number,
    options: { fill?: RgbColor; stroke?: RgbColor; lineWidth?: number }
  ): void {
    const yBottom = PAGE_HEIGHT - yTop - height;
    const parts: string[] = ["q"];
    if (options.fill) {
      parts.push(`${fmtRgb(options.fill)} rg`);
    }
    if (options.stroke) {
      parts.push(`${fmtRgb(options.stroke)} RG`);
      parts.push(`${fmtNum(options.lineWidth ?? 0.75)} w`);
    }
    parts.push(`${fmtNum(x)} ${fmtNum(yBottom)} ${fmtNum(width)} ${fmtNum(height)} re`);
    if (options.fill && options.stroke) {
      parts.push("B");
    } else if (options.fill) {
      parts.push("f");
    } else {
      parts.push("S");
    }
    parts.push("Q");
    this.commands.push(parts.join("\n"));
  }

  drawLine(
    x1: number,
    yTop1: number,
    x2: number,
    yTop2: number,
    stroke: RgbColor,
    lineWidth = 0.75
  ): void {
    const y1 = PAGE_HEIGHT - yTop1;
    const y2 = PAGE_HEIGHT - yTop2;
    this.commands.push(
      `q\n${fmtRgb(stroke)} RG\n${fmtNum(lineWidth)} w\n${fmtNum(x1)} ${fmtNum(
        y1
      )} m\n${fmtNum(x2)} ${fmtNum(y2)} l\nS\nQ`
    );
  }

  drawText(
    text: string,
    x: number,
    yBaselineFromTop: number,
    options: {
      font?: PdfFont;
      size?: number;
      color?: RgbColor;
      align?: "left" | "right";
    } = {}
  ): void {
    const font = options.font ?? "F1";
    const size = options.size ?? 9.5;
    const color = options.color ?? COLOR_SLATE_900;
    const align = options.align ?? "left";
    const bold = font === "F2";

    let drawX = x;
    if (align === "right") {
      drawX = x - measureTextWidth(text, size, bold);
    }
    const yPdf = PAGE_HEIGHT - yBaselineFromTop;
    const escaped = escapePdfString(text);

    this.commands.push(
      `BT\n/${font} ${fmtNum(size)} Tf\n${fmtRgb(color)} rg\n1 0 0 1 ${fmtNum(
        drawX
      )} ${fmtNum(yPdf)} Tm\n(${escaped}) Tj\nET`
    );
  }

  toContentStream(): string {
    return this.commands.join("\n");
  }
}

type PdfObject =
  | { kind: "text"; body: string }
  | { kind: "stream"; bytes: Uint8Array };

function assemblePdfDocument(pageStreams: string[]): Uint8Array {
  const encoder = new TextEncoder();

  // Object 1: Catalog
  // Object 2: Pages
  // Object 3: Font F1 (Helvetica)
  // Object 4: Font F2 (Helvetica-Bold)
  const pageObjectIds: number[] = [];
  let nextObjId = 5;
  for (let i = 0; i < pageStreams.length; i += 1) {
    pageObjectIds.push(nextObjId);
    nextObjId += 2; // Page object + Content stream object
  }

  const objects: PdfObject[] = [
    { kind: "text", body: "<< /Type /Catalog /Pages 2 0 R >>" },
    {
      kind: "text",
      body: `<< /Type /Pages /Kids [${pageObjectIds
        .map((id) => `${id} 0 R`)
        .join(" ")}] /Count ${pageObjectIds.length} >>`,
    },
    {
      kind: "text",
      body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    },
    {
      kind: "text",
      body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    },
  ];

  for (let i = 0; i < pageStreams.length; i += 1) {
    const contentObjId = pageObjectIds[i] + 1;
    const streamBytes = encoder.encode(pageStreams[i]);

    objects.push({
      kind: "text",
      body: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>`,
    });
    objects.push({
      kind: "stream",
      bytes: streamBytes,
    });
  }

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // Object 0 is free head
  let currentOffset = 0;

  const pushStr = (str: string) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    currentOffset += bytes.byteLength;
  };

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    currentOffset += bytes.byteLength;
  };

  pushStr("%PDF-1.4\n");
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  for (let i = 0; i < objects.length; i += 1) {
    const objId = i + 1;
    const obj = objects[i];
    offsets.push(currentOffset);
    if (obj.kind === "text") {
      pushStr(`${objId} 0 obj\n${obj.body}\nendobj\n`);
    } else {
      pushStr(`${objId} 0 obj\n<< /Length ${obj.bytes.byteLength} >>\nstream\n`);
      pushBytes(obj.bytes);
      pushStr("\nendstream\nendobj\n");
    }
  }

  const xrefOffset = currentOffset;
  const totalObjects = objects.length + 1;
  pushStr(`xref\n0 ${totalObjects}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const totalBytes = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const output = new Uint8Array(totalBytes);
  let cursor = 0;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return output;
}

export function buildPdfExport(
  expenses: Expense[],
  summary: ExportSummary,
  options: {
    includeSummary: boolean;
    filters: ExportFilterCriteria;
    generatedAt: string;
  }
): Uint8Array {
  const pages: PdfPageBuilder[] = [];
  const maxY = PAGE_HEIGHT - MARGIN_BOTTOM;

  let page = new PdfPageBuilder();
  pages.push(page);
  let cursorY = MARGIN_TOP;

  const filterLabel = describeFilterScope(options.filters);
  const generatedDateLabel = options.generatedAt.slice(0, 10);

  const startContinuationPage = (sectionTitle?: string) => {
    page = new PdfPageBuilder();
    pages.push(page);
    cursorY = MARGIN_TOP;

    // Compact continuation header
    page.drawText("LedgerFlow Expense Report", MARGIN_X, cursorY + 10, {
      font: "F2",
      size: 11,
      color: COLOR_SLATE_900,
    });
    page.drawText(
      `Generated ${generatedDateLabel}`,
      MARGIN_X + CONTENT_WIDTH,
      cursorY + 10,
      {
        font: "F1",
        size: 8.5,
        color: COLOR_SLATE_500,
        align: "right",
      }
    );
    cursorY += 18;
    page.drawLine(MARGIN_X, cursorY, MARGIN_X + CONTENT_WIDTH, cursorY, COLOR_SLATE_200, 0.75);
    cursorY += 14;

    if (sectionTitle) {
      page.drawText(sectionTitle, MARGIN_X, cursorY + 10, {
        font: "F2",
        size: 10.5,
        color: COLOR_SLATE_900,
      });
      cursorY += 18;
    }
  };

  // === Page 1 Brand Banner ===
  const bannerHeight = 64;
  page.drawRect(MARGIN_X, cursorY, CONTENT_WIDTH, bannerHeight, {
    fill: COLOR_INDIGO,
  });
  page.drawText("LedgerFlow", MARGIN_X + 16, cursorY + 24, {
    font: "F2",
    size: 17,
    color: COLOR_WHITE,
  });
  page.drawText("Personal Expense Report", MARGIN_X + 16, cursorY + 41, {
    font: "F1",
    size: 10,
    color: COLOR_WHITE,
  });
  page.drawText(
    `Generated: ${generatedDateLabel}`,
    MARGIN_X + CONTENT_WIDTH - 16,
    cursorY + 24,
    {
      font: "F2",
      size: 9.5,
      color: COLOR_WHITE,
      align: "right",
    }
  );
  page.drawText(
    `${summary.totalExpenses} ${summary.totalExpenses === 1 ? "Expense" : "Expenses"}`,
    MARGIN_X + CONTENT_WIDTH - 16,
    cursorY + 41,
    {
      font: "F1",
      size: 9.5,
      color: COLOR_WHITE,
      align: "right",
    }
  );
  cursorY += bannerHeight + 12;

  // Filter Scope Strip
  const filterLines = wrapText(`Scope: ${filterLabel}`, CONTENT_WIDTH - 20, 8.5, false);
  const scopeBoxHeight = 14 + filterLines.length * 11;
  page.drawRect(MARGIN_X, cursorY, CONTENT_WIDTH, scopeBoxHeight, {
    fill: COLOR_SLATE_50,
    stroke: COLOR_SLATE_200,
    lineWidth: 0.75,
  });
  filterLines.forEach((line, idx) => {
    page.drawText(line, MARGIN_X + 10, cursorY + 14 + idx * 11, {
      font: "F1",
      size: 8.5,
      color: COLOR_SLATE_700,
    });
  });
  cursorY += scopeBoxHeight + 16;

  // === Financial Summary ===
  if (options.includeSummary) {
    page.drawText("Financial Summary", MARGIN_X, cursorY + 10, {
      font: "F2",
      size: 11.5,
      color: COLOR_SLATE_900,
    });
    cursorY += 18;

    const cardGap = 10;
    const cardWidth = (CONTENT_WIDTH - cardGap * 3) / 4;
    const cardHeight = 52;
    const cards = [
      {
        label: "TOTAL SPENDING",
        value: formatCurrency(summary.totalAmount),
        sub:
          summary.dateRange.earliest && summary.dateRange.latest
            ? `${summary.dateRange.earliest} - ${summary.dateRange.latest}`
            : "No dates",
      },
      {
        label: "TRANSACTIONS",
        value: String(summary.totalExpenses),
        sub: `Min ${formatCurrency(summary.minAmount)} / Max ${formatCurrency(summary.maxAmount)}`,
      },
      {
        label: "AVERAGE EXPENSE",
        value: formatCurrency(summary.averageAmount),
        sub: "Per transaction",
      },
      {
        label: "TOP CATEGORY",
        value: summary.topCategory ? summary.topCategory.category : "N/A",
        sub: summary.topCategory
          ? `${formatCurrency(summary.topCategory.total)} (${summary.topCategory.percentage.toFixed(0)}%)`
          : "No breakdown",
      },
    ];

    cards.forEach((card, index) => {
      const x = MARGIN_X + index * (cardWidth + cardGap);
      page.drawRect(x, cursorY, cardWidth, cardHeight, {
        fill: COLOR_WHITE,
        stroke: COLOR_SLATE_200,
        lineWidth: 0.75,
      });
      page.drawText(card.label, x + 8, cursorY + 14, {
        font: "F2",
        size: 6.8,
        color: COLOR_SLATE_500,
      });
      const fittedValue = fitSingleLineText(
        card.value,
        cardWidth - 16,
        11.5,
        8.5,
        true
      );
      page.drawText(fittedValue.text, x + 8, cursorY + 31, {
        font: "F2",
        size: fittedValue.size,
        color: COLOR_SLATE_900,
      });
      const subLines = wrapText(card.sub, cardWidth - 16, 6.8, false);
      page.drawText(subLines[0] ?? "", x + 8, cursorY + 44, {
        font: "F1",
        size: 6.8,
        color: COLOR_SLATE_500,
      });
    });

    cursorY += cardHeight + 18;

    // Category Breakdown Table
    if (summary.categoryBreakdown.length > 0) {
      const estimatedHeight = 42 + summary.categoryBreakdown.length * 18;
      if (cursorY + estimatedHeight > maxY) {
        startContinuationPage();
      }

      page.drawText("Category Breakdown", MARGIN_X, cursorY + 10, {
        font: "F2",
        size: 11,
        color: COLOR_SLATE_900,
      });
      cursorY += 16;

      // Header row
      const catHeaderHeight = 20;
      page.drawRect(MARGIN_X, cursorY, CONTENT_WIDTH, catHeaderHeight, {
        fill: COLOR_SLATE_100,
        stroke: COLOR_SLATE_200,
        lineWidth: 0.5,
      });
      page.drawText("CATEGORY", MARGIN_X + 10, cursorY + 13, {
        font: "F2",
        size: 7.5,
        color: COLOR_SLATE_700,
      });
      page.drawText("TRANSACTIONS", MARGIN_X + 290, cursorY + 13, {
        font: "F2",
        size: 7.5,
        color: COLOR_SLATE_700,
        align: "right",
      });
      page.drawText("SHARE", MARGIN_X + 390, cursorY + 13, {
        font: "F2",
        size: 7.5,
        color: COLOR_SLATE_700,
        align: "right",
      });
      page.drawText("TOTAL", MARGIN_X + CONTENT_WIDTH - 10, cursorY + 13, {
        font: "F2",
        size: 7.5,
        color: COLOR_SLATE_700,
        align: "right",
      });
      cursorY += catHeaderHeight;

      summary.categoryBreakdown.forEach((item, idx) => {
        const rowHeight = 18;
        if (cursorY + rowHeight > maxY) {
          startContinuationPage("Category Breakdown (continued)");
        }
        if (idx % 2 === 1) {
          page.drawRect(MARGIN_X, cursorY, CONTENT_WIDTH, rowHeight, {
            fill: COLOR_SLATE_50,
          });
        }
        const swatchColor = hexToRgb(CATEGORY_STYLES[item.category].hex);
        page.drawRect(MARGIN_X + 10, cursorY + 5.5, 7, 7, { fill: swatchColor });
        page.drawText(item.category, MARGIN_X + 23, cursorY + 12, {
          font: "F1",
          size: 8.5,
          color: COLOR_SLATE_900,
        });
        page.drawText(String(item.count), MARGIN_X + 290, cursorY + 12, {
          font: "F1",
          size: 8.5,
          color: COLOR_SLATE_700,
          align: "right",
        });
        page.drawText(`${item.percentage.toFixed(1)}%`, MARGIN_X + 390, cursorY + 12, {
          font: "F1",
          size: 8.5,
          color: COLOR_SLATE_700,
          align: "right",
        });
        page.drawText(
          formatCurrency(item.total),
          MARGIN_X + CONTENT_WIDTH - 10,
          cursorY + 12,
          {
            font: "F2",
            size: 8.5,
            color: COLOR_SLATE_900,
            align: "right",
          }
        );
        page.drawLine(
          MARGIN_X,
          cursorY + rowHeight,
          MARGIN_X + CONTENT_WIDTH,
          cursorY + rowHeight,
          COLOR_SLATE_200,
          0.4
        );
        cursorY += rowHeight;
      });

      cursorY += 18;
    }
  }

  // === Expense Details Table ===
  const colDateX = MARGIN_X + 8;
  const colCatX = MARGIN_X + 82;
  const colDescX = MARGIN_X + 178;
  const colDescWidth = 264;
  const colAmountRightX = MARGIN_X + CONTENT_WIDTH - 8;

  const drawExpensesTableHeader = () => {
    const headerH = 22;
    page.drawRect(MARGIN_X, cursorY, CONTENT_WIDTH, headerH, {
      fill: COLOR_SLATE_100,
      stroke: COLOR_SLATE_200,
      lineWidth: 0.6,
    });
    page.drawText("DATE", colDateX, cursorY + 14, {
      font: "F2",
      size: 7.5,
      color: COLOR_SLATE_700,
    });
    page.drawText("CATEGORY", colCatX, cursorY + 14, {
      font: "F2",
      size: 7.5,
      color: COLOR_SLATE_700,
    });
    page.drawText("DESCRIPTION", colDescX, cursorY + 14, {
      font: "F2",
      size: 7.5,
      color: COLOR_SLATE_700,
    });
    page.drawText("AMOUNT", colAmountRightX, cursorY + 14, {
      font: "F2",
      size: 7.5,
      color: COLOR_SLATE_700,
      align: "right",
    });
    cursorY += headerH;
  };

  if (cursorY + 56 > maxY) {
    startContinuationPage();
  }

  page.drawText("Expense Details", MARGIN_X, cursorY + 10, {
    font: "F2",
    size: 11.5,
    color: COLOR_SLATE_900,
  });
  cursorY += 18;
  drawExpensesTableHeader();

  expenses.forEach((expense, idx) => {
    const descLines = wrapText(expense.description, colDescWidth, 8.5, false);
    const lineHeight = 11.5;
    const rowHeight = Math.max(20, descLines.length * lineHeight + 8);

    if (cursorY + rowHeight > maxY) {
      startContinuationPage("Expense Details (continued)");
      drawExpensesTableHeader();
    }

    if (idx % 2 === 1) {
      page.drawRect(MARGIN_X, cursorY, CONTENT_WIDTH, rowHeight, {
        fill: COLOR_SLATE_50,
      });
    }

    page.drawText(expense.date, colDateX, cursorY + 13, {
      font: "F1",
      size: 8.5,
      color: COLOR_SLATE_700,
    });
    page.drawText(expense.category, colCatX, cursorY + 13, {
      font: "F1",
      size: 8.5,
      color: COLOR_SLATE_700,
    });

    descLines.forEach((line, lineIdx) => {
      page.drawText(line, colDescX, cursorY + 13 + lineIdx * lineHeight, {
        font: "F1",
        size: 8.5,
        color: COLOR_SLATE_900,
      });
    });

    page.drawText(formatCurrency(expense.amount), colAmountRightX, cursorY + 13, {
      font: "F2",
      size: 8.5,
      color: COLOR_SLATE_900,
      align: "right",
    });

    page.drawLine(
      MARGIN_X,
      cursorY + rowHeight,
      MARGIN_X + CONTENT_WIDTH,
      cursorY + rowHeight,
      COLOR_SLATE_200,
      0.4
    );
    cursorY += rowHeight;
  });

  // Table Total Footer Row
  const totalRowHeight = 24;
  if (cursorY + totalRowHeight > maxY) {
    startContinuationPage("Expense Details (continued)");
  }
  page.drawRect(MARGIN_X, cursorY, CONTENT_WIDTH, totalRowHeight, {
    fill: COLOR_SLATE_100,
    stroke: COLOR_SLATE_200,
    lineWidth: 0.6,
  });
  page.drawText(
    `Total (${summary.totalExpenses} ${
      summary.totalExpenses === 1 ? "expense" : "expenses"
    })`,
    colDateX,
    cursorY + 15,
    {
      font: "F2",
      size: 9,
      color: COLOR_SLATE_900,
    }
  );
  page.drawText(formatCurrency(summary.totalAmount), colAmountRightX, cursorY + 15, {
    font: "F2",
    size: 9.5,
    color: COLOR_INDIGO,
    align: "right",
  });

  // Stamp Footer on Every Page
  const totalPages = pages.length;
  const footerLineY = PAGE_HEIGHT - 32;
  const footerTextY = PAGE_HEIGHT - 20;
  pages.forEach((p, idx) => {
    p.drawLine(MARGIN_X, footerLineY, MARGIN_X + CONTENT_WIDTH, footerLineY, COLOR_SLATE_200, 0.5);
    p.drawText("LedgerFlow - Personal Expense Tracker", MARGIN_X, footerTextY, {
      font: "F1",
      size: 7.5,
      color: COLOR_SLATE_500,
    });
    p.drawText(
      `Page ${idx + 1} of ${totalPages}`,
      MARGIN_X + CONTENT_WIDTH,
      footerTextY,
      {
        font: "F1",
        size: 7.5,
        color: COLOR_SLATE_500,
        align: "right",
      }
    );
  });

  return assemblePdfDocument(pages.map((p) => p.toContentStream()));
}
