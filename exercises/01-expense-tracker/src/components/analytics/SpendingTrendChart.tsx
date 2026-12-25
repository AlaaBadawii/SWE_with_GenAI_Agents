"use client";

import { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import {
  TrendBucket,
  TrendGranularity,
  TrendSeries,
} from "@/types/analytics";

interface SpendingTrendChartProps {
  trend: TrendSeries;
  requestedGranularity: TrendGranularity;
  onGranularityChange: (granularity: TrendGranularity) => void;
}

const GRANULARITY_OPTIONS: Array<{ id: TrendGranularity; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
];

export function SpendingTrendChart({
  trend,
  requestedGranularity,
  onGranularityChange,
}: SpendingTrendChartProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const buckets = trend.buckets;
  const focusedBucket: TrendBucket | null =
    activeKey !== null
      ? buckets.find((b) => b.key === activeKey) ?? null
      : null;

  // Chart dimensions in SVG coordinate space
  const viewWidth = 640;
  const viewHeight = 230;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotWidth = viewWidth - padLeft - padRight;
  const plotHeight = viewHeight - padTop - padBottom;

  const yMax = trend.maxTotal > 0 ? trend.maxTotal * 1.15 : 100;
  const yTicks = [0, yMax * 0.5, yMax];
  const avgY =
    trend.averagePerBucket > 0
      ? padTop + plotHeight - (trend.averagePerBucket / yMax) * plotHeight
      : null;

  const useAreaLine = buckets.length > 20;

  // Compute x-axis label stride to prevent crowding
  const maxLabels = 7;
  const labelStep =
    buckets.length <= maxLabels
      ? 1
      : Math.ceil(buckets.length / maxLabels);

  const getPointX = (index: number): number => {
    if (buckets.length <= 1) {
      return padLeft + plotWidth / 2;
    }
    return padLeft + (index / (buckets.length - 1)) * plotWidth;
  };

  const getPointY = (total: number): number => {
    return padTop + plotHeight - (total / yMax) * plotHeight;
  };

  const linePath = useMemo(() => {
    if (!useAreaLine) return "";
    return buckets
      .map((bucket, idx) => {
        const x =
          buckets.length <= 1
            ? padLeft + plotWidth / 2
            : padLeft + (idx / (buckets.length - 1)) * plotWidth;
        const y = padTop + plotHeight - (bucket.total / yMax) * plotHeight;
        return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");
  }, [useAreaLine, buckets, padLeft, plotWidth, padTop, plotHeight, yMax]);

  const areaPath = useMemo(() => {
    if (!useAreaLine || buckets.length === 0) return "";
    const firstX =
      buckets.length <= 1 ? padLeft + plotWidth / 2 : padLeft;
    const lastX =
      buckets.length <= 1 ? padLeft + plotWidth / 2 : padLeft + plotWidth;
    const bottomY = (padTop + plotHeight).toFixed(1);
    return `${linePath} L ${lastX.toFixed(1)} ${bottomY} L ${firstX.toFixed(
      1
    )} ${bottomY} Z`;
  }, [useAreaLine, buckets.length, linePath, padLeft, plotWidth, padTop, plotHeight]);

  const barSlotWidth =
    buckets.length > 0 ? plotWidth / buckets.length : plotWidth;
  const barWidth = Math.min(Math.max(barSlotWidth * 0.62, 10), 42);

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              Spending Over Time
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
              {trend.granularity}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {focusedBucket ? (
              <span>
                <span className="font-semibold text-slate-800">
                  {focusedBucket.fullLabel}:
                </span>{" "}
                <span className="font-semibold text-indigo-700 tabular-nums">
                  {formatCurrency(focusedBucket.total)}
                </span>{" "}
                ({focusedBucket.count}{" "}
                {focusedBucket.count === 1 ? "entry" : "entries"}
                {focusedBucket.count > 0
                  ? `, avg ${formatCurrency(focusedBucket.averageTransaction)}`
                  : ""}
                )
              </span>
            ) : trend.peakBucket ? (
              <span>
                Avg{" "}
                <span className="font-semibold text-slate-700 tabular-nums">
                  {formatCurrency(trend.averagePerBucket)}
                </span>{" "}
                per{" "}
                {trend.granularity === "daily"
                  ? "day"
                  : trend.granularity === "weekly"
                  ? "week"
                  : "month"}{" "}
                • Peak{" "}
                <span className="font-semibold text-slate-700 tabular-nums">
                  {formatCurrency(trend.peakBucket.total)}
                </span>{" "}
                ({trend.peakBucket.label})
              </span>
            ) : (
              "Select a date range to visualize spending trends"
            )}
          </p>
        </div>

        {/* Granularity Switcher */}
        <div
          role="group"
          aria-label="Trend time granularity"
          className="flex items-center rounded-xl bg-slate-100/90 p-1"
        >
          {GRANULARITY_OPTIONS.map((opt) => {
            const isActive = requestedGranularity === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onGranularityChange(opt.id)}
                aria-pressed={isActive}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  isActive
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart Body */}
      {buckets.length === 0 ? (
        <div className="flex h-56 flex-col items-center justify-center text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
            <BarChart3 className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-600">
            No trend data available
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Expenses in the selected range will appear here over time.
          </p>
        </div>
      ) : (
        <div className="mt-5 flex-1">
          <svg
            viewBox={`0 0 ${viewWidth} ${viewHeight}`}
            className="h-56 w-full overflow-visible sm:h-64"
            role="img"
            aria-label={`Spending trend chart grouped ${trend.granularity}`}
            onMouseLeave={() => setActiveKey(null)}
          >
            <defs>
              <linearGradient
                id="analytics-trend-area"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines + Y-axis labels */}
            {yTicks.map((tick, idx) => {
              const y = getPointY(tick);
              return (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    x2={viewWidth - padRight}
                    y1={y}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                    strokeDasharray={idx === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-medium tabular-nums"
                  >
                    {tick === 0 ? "$0" : formatCompactCurrency(tick)}
                  </text>
                </g>
              );
            })}

            {/* Average reference line */}
            {avgY !== null && buckets.length > 1 && (
              <g>
                <line
                  x1={padLeft}
                  x2={viewWidth - padRight}
                  y1={avgY}
                  y2={avgY}
                  stroke="#6366f1"
                  strokeOpacity="0.45"
                  strokeWidth="1.25"
                  strokeDasharray="5 4"
                />
                <g transform={`translate(${viewWidth - padRight - 108}, 2)`}>
                  <line
                    x1="0"
                    x2="14"
                    y1="7"
                    y2="7"
                    stroke="#6366f1"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="19"
                    y="10"
                    className="fill-indigo-600 text-[10px] font-semibold tabular-nums"
                  >
                    Avg {formatCompactCurrency(trend.averagePerBucket)}
                  </text>
                </g>
              </g>
            )}

            {/* Area + Line mode (> 20 buckets) */}
            {useAreaLine ? (
              <g>
                <path d={areaPath} fill="url(#analytics-trend-area)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="2.25"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {buckets.map((bucket, idx) => {
                  const x = getPointX(idx);
                  const y = getPointY(bucket.total);
                  const isFocused = activeKey === bucket.key;
                  const isPeak = trend.peakBucket?.key === bucket.key;
                  const hitWidth =
                    buckets.length > 1 ? plotWidth / (buckets.length - 1) : 24;

                  return (
                    <g key={bucket.key}>
                      {isFocused && (
                        <line
                          x1={x}
                          x2={x}
                          y1={padTop}
                          y2={padTop + plotHeight}
                          stroke="#6366f1"
                          strokeOpacity="0.35"
                          strokeWidth="1"
                        />
                      )}
                      {(bucket.total > 0 || isFocused) && (
                        <circle
                          cx={x}
                          cy={y}
                          r={isFocused ? 5 : isPeak ? 4 : 2.5}
                          fill={isFocused || isPeak ? "#4f46e5" : "#818cf8"}
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                      )}
                      {/* Invisible hit target */}
                      <rect
                        x={x - hitWidth / 2}
                        y={padTop}
                        width={Math.max(hitWidth, 8)}
                        height={plotHeight}
                        fill="transparent"
                        className="cursor-pointer"
                        tabIndex={0}
                        aria-label={`${bucket.fullLabel}: ${formatCurrency(
                          bucket.total
                        )}, ${bucket.count} transactions`}
                        onMouseEnter={() => setActiveKey(bucket.key)}
                        onFocus={() => setActiveKey(bucket.key)}
                        onBlur={() => setActiveKey(null)}
                      />
                    </g>
                  );
                })}
              </g>
            ) : (
              /* Bar mode (<= 20 buckets) */
              <g>
                {buckets.map((bucket, idx) => {
                  const centerX = padLeft + barSlotWidth * (idx + 0.5);
                  const barHeight =
                    bucket.total > 0
                      ? Math.max((bucket.total / yMax) * plotHeight, 5)
                      : 3;
                  const y = padTop + plotHeight - barHeight;
                  const isFocused = activeKey === bucket.key;
                  const isPeak =
                    trend.peakBucket?.key === bucket.key && bucket.total > 0;

                  return (
                    <g
                      key={bucket.key}
                      className="cursor-pointer"
                      tabIndex={0}
                      aria-label={`${bucket.fullLabel}: ${formatCurrency(
                        bucket.total
                      )}, ${bucket.count} transactions`}
                      onMouseEnter={() => setActiveKey(bucket.key)}
                      onFocus={() => setActiveKey(bucket.key)}
                      onBlur={() => setActiveKey(null)}
                    >
                      {/* Full-height hover track */}
                      <rect
                        x={centerX - barWidth / 2}
                        y={padTop}
                        width={barWidth}
                        height={plotHeight}
                        rx="6"
                        fill={isFocused ? "#eef2ff" : "transparent"}
                      />
                      <rect
                        x={centerX - barWidth / 2}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx="6"
                        fill={
                          bucket.total === 0
                            ? "#e2e8f0"
                            : isFocused
                            ? "#4338ca"
                            : isPeak
                            ? "#4f46e5"
                            : "#818cf8"
                        }
                        className="transition-all duration-150"
                      />
                      {buckets.length <= 10 && bucket.total > 0 && (
                        <text
                          x={centerX}
                          y={y - 6}
                          textAnchor="middle"
                          className={`text-[10px] font-semibold tabular-nums ${
                            isFocused || isPeak
                              ? "fill-indigo-700"
                              : "fill-slate-500"
                          }`}
                        >
                          {formatCompactCurrency(bucket.total)}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {/* X-axis labels */}
            {buckets.map((bucket, idx) => {
              const isLast = idx === buckets.length - 1;
              const shouldShow = idx % labelStep === 0 || (isLast && buckets.length > 1);
              if (!shouldShow) return null;

              const x = useAreaLine
                ? getPointX(idx)
                : padLeft + barSlotWidth * (idx + 0.5);

              return (
                <text
                  key={`x-${bucket.key}`}
                  x={x}
                  y={viewHeight - 10}
                  textAnchor="middle"
                  className={`text-[10px] font-medium ${
                    activeKey === bucket.key
                      ? "fill-indigo-700 font-semibold"
                      : "fill-slate-500"
                  }`}
                >
                  {bucket.label}
                </text>
              );
            })}
          </svg>

          {buckets.length === 1 && (
            <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-center text-xs text-slate-500">
              Only one time period contains matching expenses. Add transactions
              across multiple dates or switch granularity to see trend movement.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
