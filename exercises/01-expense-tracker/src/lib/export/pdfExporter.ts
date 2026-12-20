import type { Expense } from "@/types/expense";
import type { ExportConfig, ExportSummary } from "./types";

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN_X = 48;

function escapePdfText(input: string): string {
  // Normalize to safe printable ASCII for built-in Type1 Helvetica font
  const ascii = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, "?");

  return ascii
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 3)}...`;
}

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function drawText(
  ops: string[],
  x: number,
  y: number,
  text: string,
  options: { font?: "F1" | "F2"; size?: number; color?: [number, number, number] } = {}
) {
  const font = options.font ?? "F1";
  const size = options.size ?? 10;
  const [r, g, b] = options.color ?? [0.1, 0.13, 0.19];
  ops.push(
    `BT /${font} ${size} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${escapePdfText(text)}) Tj ET`
  );
}

function drawRect(
  ops: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  fill: [number, number, number]
) {
  ops.push(
    `${fill[0].toFixed(3)} ${fill[1].toFixed(3)} ${fill[2].toFixed(3)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`
  );
}

function drawLine(
  ops: string[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: [number, number, number] = [0.88, 0.9, 0.94],
  width = 0.75
) {
  ops.push(
    `${width} w ${stroke[0].toFixed(3)} ${stroke[1].toFixed(3)} ${stroke[2].toFixed(3)} RG ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`
  );
}

function drawTableHeader(ops: string[], y: number) {
  drawRect(ops, MARGIN_X, y - 6, PAGE_WIDTH - MARGIN_X * 2, 22, [0.94, 0.95, 0.98]);
  drawText(ops, 56, y + 1, "DATE", { font: "F2", size: 8.5, color: [0.35, 0.4, 0.48] });
  drawText(ops, 134, y + 1, "CATEGORY", { font: "F2", size: 8.5, color: [0.35, 0.4, 0.48] });
  drawText(ops, 232, y + 1, "DESCRIPTION", { font: "F2", size: 8.5, color: [0.35, 0.4, 0.48] });
  drawText(ops, 492, y + 1, "AMOUNT", { font: "F2", size: 8.5, color: [0.35, 0.4, 0.48] });
}

export function generatePdfBytes(
  expenses: Expense[],
  config: ExportConfig,
  summary: ExportSummary
): Uint8Array {
  const pageStreams: string[][] = [];
  let ops: string[] = [];
  const generatedOn = new Date().toISOString().slice(0, 10);

  // Page 1 Header Banner
  drawRect(ops, MARGIN_X, 704, PAGE_WIDTH - MARGIN_X * 2, 54, [0.31, 0.27, 0.9]);
  drawText(ops, 64, 734, "LedgerFlow Expense Report", {
    font: "F2",
    size: 16,
    color: [1, 1, 1],
  });
  const dateScope =
    config.startDate || config.endDate
      ? `Date filter: ${config.startDate || "Start"} to ${config.endDate || "Present"}`
      : "Date filter: All recorded dates";
  drawText(ops, 64, 716, `Generated ${generatedOn}  |  ${dateScope}`, {
    font: "F1",
    size: 9,
    color: [0.88, 0.9, 1],
  });

  // Summary Cards Row
  const boxY = 634;
  const boxH = 54;
  const boxW = (PAGE_WIDTH - MARGIN_X * 2 - 20) / 3;

  const summaryBoxes = [
    { label: "RECORDS EXPORTED", value: String(summary.recordCount) },
    { label: "TOTAL SPENDING", value: formatUsd(summary.totalAmount) },
    { label: "AVERAGE EXPENSE", value: formatUsd(summary.averageAmount) },
  ];

  summaryBoxes.forEach((box, idx) => {
    const x = MARGIN_X + idx * (boxW + 10);
    drawRect(ops, x, boxY, boxW, boxH, [0.97, 0.98, 0.99]);
    drawLine(ops, x, boxY, x + boxW, boxY);
    drawLine(ops, x, boxY + boxH, x + boxW, boxY + boxH);
    drawText(ops, x + 12, boxY + 34, box.label, {
      font: "F2",
      size: 7.5,
      color: [0.45, 0.5, 0.58],
    });
    drawText(ops, x + 12, boxY + 14, box.value, {
      font: "F2",
      size: 13,
      color: [0.09, 0.13, 0.22],
    });
  });

  // Categories line
  const catText = `Categories: ${config.categories.join(", ")}`;
  drawText(ops, MARGIN_X, 612, truncateText(catText, 95), {
    font: "F1",
    size: 8.5,
    color: [0.42, 0.47, 0.55],
  });

  // Table Start
  let y = 584;
  drawTableHeader(ops, y);
  y -= 24;

  expenses.forEach((expense, index) => {
    if (y < 76) {
      pageStreams.push(ops);
      ops = [];
      drawText(ops, MARGIN_X, 746, "LedgerFlow Expense Report (continued)", {
        font: "F2",
        size: 11,
        color: [0.31, 0.27, 0.9],
      });
      y = 718;
      drawTableHeader(ops, y);
      y -= 24;
    }

    if (index % 2 === 1) {
      drawRect(ops, MARGIN_X, y - 5, PAGE_WIDTH - MARGIN_X * 2, 19, [0.985, 0.988, 0.994]);
    }

    drawText(ops, 56, y, expense.date, { font: "F1", size: 9, color: [0.28, 0.33, 0.41] });
    drawText(ops, 134, y, truncateText(expense.category, 15), {
      font: "F2",
      size: 9,
      color: [0.18, 0.22, 0.3],
    });
    drawText(ops, 232, y, truncateText(expense.description, 44), {
      font: "F1",
      size: 9,
      color: [0.12, 0.16, 0.23],
    });
    drawText(ops, 492, y, formatUsd(expense.amount), {
      font: "F2",
      size: 9,
      color: [0.09, 0.13, 0.22],
    });

    y -= 19;
  });

  // Total Footer Row
  if (config.includeSummaryRow && expenses.length > 0) {
    if (y < 76) {
      pageStreams.push(ops);
      ops = [];
      y = 720;
    }
    drawLine(ops, MARGIN_X, y + 12, PAGE_WIDTH - MARGIN_X, y + 12, [0.31, 0.27, 0.9], 1);
    drawText(ops, 56, y - 4, `TOTAL (${summary.recordCount} expenses)`, {
      font: "F2",
      size: 9.5,
      color: [0.09, 0.13, 0.22],
    });
    drawText(ops, 492, y - 4, formatUsd(summary.totalAmount), {
      font: "F2",
      size: 10,
      color: [0.31, 0.27, 0.9],
    });
  }

  pageStreams.push(ops);

  // Add page numbers to every page
  const totalPages = pageStreams.length;
  pageStreams.forEach((streamOps, pageIdx) => {
    drawLine(streamOps, MARGIN_X, 52, PAGE_WIDTH - MARGIN_X, 52);
    drawText(
      streamOps,
      MARGIN_X,
      38,
      "Exported from LedgerFlow Personal Expense Tracker",
      { font: "F1", size: 8, color: [0.55, 0.6, 0.68] }
    );
    drawText(
      streamOps,
      PAGE_WIDTH - MARGIN_X - 58,
      38,
      `Page ${pageIdx + 1} of ${totalPages}`,
      { font: "F1", size: 8, color: [0.45, 0.5, 0.58] }
    );
  });

  // Assemble PDF 1.4 Objects with exact byte offsets
  const encoder = new TextEncoder();
  const objects: string[] = [];

  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Helvetica-Bold
  const firstPageObjId = 5;
  const pageObjIds: number[] = [];

  for (let i = 0; i < totalPages; i += 1) {
    pageObjIds.push(firstPageObjId + i * 2);
  }

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj\n`
  );
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n"
  );

  pageStreams.forEach((streamOps, i) => {
    const pageId = firstPageObjId + i * 2;
    const contentId = pageId + 1;
    const contentStr = streamOps.join("\n");
    const contentBytes = encoder.encode(contentStr).length;

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${contentBytes} >>\nstream\n${contentStr}\nendstream\nendobj\n`
    );
  });

  const chunks: Uint8Array[] = [];
  const headerBytes = encoder.encode("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");
  chunks.push(headerBytes);

  let offset = headerBytes.length;
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(offset);
    const bytes = encoder.encode(obj);
    chunks.push(bytes);
    offset += bytes.length;
  }

  const xrefStart = offset;
  const xrefLines = [`xref`, `0 ${objects.length + 1}`, `0000000000 65535 f `];
  for (let i = 1; i < offsets.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n `);
  }

  const trailer = [
    ...xrefLines,
    "trailer",
    `<< /Size ${objects.length + 1} /Root 1 0 R >>`,
    "startxref",
    String(xrefStart),
    "%%EOF\n",
  ].join("\n");

  chunks.push(encoder.encode(trailer));

  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
  const pdf = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of chunks) {
    pdf.set(chunk, pos);
    pos += chunk.length;
  }
  return pdf;
}
