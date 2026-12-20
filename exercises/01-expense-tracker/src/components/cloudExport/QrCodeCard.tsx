"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Lock,
  ShieldOff,
} from "lucide-react";
import { buildQrSvgMarkup, generateQrMatrix } from "@/lib/cloudExport/qrMatrix";
import type { ShareLink } from "@/lib/cloudExport/types";
import { formatCurrency } from "@/lib/format";

interface QrCodeCardProps {
  link: ShareLink;
  onCopy: (url: string) => void;
  onRevoke: (id: string) => void;
}

export function QrCodeCard({ link, onCopy, onRevoke }: QrCodeCardProps) {
  const [copied, setCopied] = useState(false);
  const matrix = useMemo(() => generateQrMatrix(link.url), [link.url]);
  const size = matrix.length;

  const handleCopy = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(link.url).catch(() => {});
    }
    setCopied(true);
    onCopy(link.url);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadQr = () => {
    const svg = buildQrSvgMarkup(link.url, 280);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgerflow-qr-${link.token}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`rounded-2xl border p-4 transition ${
        link.revoked
          ? "border-slate-200 bg-slate-50/70 opacity-60"
          : "border-slate-200 bg-white shadow-soft"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        {/* Crisp SVG QR Code */}
        <div className="flex shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5">
          <svg
            viewBox={`-2 -2 ${size + 4} ${size + 4}`}
            className="h-28 w-28"
            role="img"
            aria-label={`QR code for ${link.title}`}
          >
            <rect
              x={-2}
              y={-2}
              width={size + 4}
              height={size + 4}
              fill="#ffffff"
            />
            {matrix.map((row, r) =>
              row.map((on, c) =>
                on ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c}
                    y={r}
                    width={1}
                    height={1}
                    rx={0.18}
                    fill={link.revoked ? "#94a3b8" : "#0f172a"}
                  />
                ) : null
              )
            )}
          </svg>
          {!link.revoked && (
            <button
              type="button"
              onClick={handleDownloadQr}
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
            >
              <Download className="h-3 w-3" />
              Save QR SVG
            </button>
          )}
        </div>

        {/* Link Details & Actions */}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="truncate text-sm font-semibold text-slate-900">
                {link.title}
              </h4>
              <div className="flex items-center gap-1.5">
                {link.access === "passcode" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    <Lock className="h-3 w-3" />
                    PIN: {link.passcode}
                  </span>
                )}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    link.revoked
                      ? "bg-rose-50 text-rose-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {link.revoked
                    ? "Revoked"
                    : link.expiresIn === "never"
                    ? "Never expires"
                    : `Expires in ${link.expiresIn}`}
                </span>
              </div>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              {link.recordCount} expenses • {formatCurrency(link.totalAmount)}{" "}
              snapshot
            </p>

            {/* URL Bar */}
            <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <code className="flex-1 truncate font-mono text-xs text-slate-700">
                {link.url}
              </code>
              {!link.revoked && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-indigo-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Created {new Date(link.createdAt).toLocaleString()}
            </span>
            {!link.revoked && (
              <button
                type="button"
                onClick={() => onRevoke(link.id)}
                className="inline-flex items-center gap-1 font-medium text-rose-600 hover:underline"
              >
                <ShieldOff className="h-3.5 w-3.5" />
                Revoke access
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
