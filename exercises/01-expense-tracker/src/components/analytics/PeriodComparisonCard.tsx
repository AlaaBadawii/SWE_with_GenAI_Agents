"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  Info,
  Minus,
} from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import { PeriodComparison } from "@/types/analytics";
import { CategoryIcon } from "@/components/CategoryIcon";

interface PeriodComparisonCardProps {
  comparison: PeriodComparison;
}

function ComparisonDeltaBadge({
  percent,
  amountLabel,
}: {
  percent: number | null;
  amountLabel?: string;
}) {
  if (percent === null || !Number.isFinite(percent)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
        <Minus className="h-3 w-3" />
        N/A
      </span>
    );
  }

  const isNeutral = Math.abs(percent) < 0.05;
  const isIncrease = percent > 0;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
        isNeutral
          ? "bg-slate-100 text-slate-600"
          : isIncrease
          ? "bg-rose-50 text-rose-700"
          : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {!isNeutral &&
        (isIncrease ? (
          <ArrowUpRight className="h-3 w-3" />
        ) : (
          <ArrowDownRight className="h-3 w-3" />
        ))}
      {isNeutral ? "0.0%" : `${isIncrease ? "+" : "-"}${Math.abs(percent).toFixed(1)}%`}
      {amountLabel ? <span className="ml-0.5 opacity-80">({amountLabel})</span> : null}
    </span>
  );
}

export function PeriodComparisonCard({
  comparison,
}: PeriodComparisonCardProps) {
  const isComparable =
    comparison.status === "comparable" &&
    comparison.current !== null &&
    comparison.previous !== null;

  const maxPeriodTotal = isComparable
    ? Math.max(
        comparison.current!.totalSpending,
        comparison.previous!.totalSpending,
        1
      )
    : 1;

  const topMovers = isComparable
    ? comparison.categoryShifts.filter((s) => Math.abs(s.deltaAmount) >= 0.01).slice(0, 3)
    : [];

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Period Comparison
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {comparison.basisLabel}
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <CalendarRange className="h-4 w-4" />
        </div>
      </div>

      {!isComparable ? (
        <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
          {comparison.current && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                  Current Window
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {comparison.current.window.label}
                </p>
                <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                  {formatCurrency(comparison.current.totalSpending)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {comparison.current.transactionCount}{" "}
                  {comparison.current.transactionCount === 1
                    ? "transaction"
                    : "transactions"}
                </p>
              </div>
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Prior Window
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {comparison.previous?.window.label ?? "Not enough history"}
                </p>
                <p className="mt-2 text-xl font-bold text-slate-400 tabular-nums">
                  {comparison.previous
                    ? formatCurrency(comparison.previous.totalSpending)
                    : "—"}
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {comparison.previous
                    ? `${comparison.previous.transactionCount} transactions`
                    : "No baseline available"}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs text-slate-600">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
            <p className="leading-relaxed">
              {comparison.unavailableReason ??
                "Record expenses across two consecutive periods to unlock period-over-period comparisons."}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-1 flex-col gap-4">
          {/* Side-by-side period totals with proportion bars */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                  Current Period
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  {comparison.current!.window.dayCount}d
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {comparison.current!.window.label}
              </p>
              <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                {formatCurrency(comparison.current!.totalSpending)}
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{
                    width: `${Math.max(
                      (comparison.current!.totalSpending / maxPeriodTotal) * 100,
                      4
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Previous Period
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  {comparison.previous!.window.dayCount}d
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {comparison.previous!.window.label}
              </p>
              <p className="mt-2 text-xl font-bold text-slate-700 tabular-nums">
                {formatCurrency(comparison.previous!.totalSpending)}
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-slate-400 transition-all duration-300"
                  style={{
                    width: `${Math.max(
                      (comparison.previous!.totalSpending / maxPeriodTotal) * 100,
                      4
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Metric comparison table */}
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/40 px-3.5 py-1">
            {[
              {
                label: "Total Spending",
                current: formatCurrency(comparison.current!.totalSpending),
                previous: formatCurrency(comparison.previous!.totalSpending),
                deltaPercent: comparison.totalDeltaPercent,
                deltaAmount:
                  comparison.totalDeltaAmount !== null
                    ? `${comparison.totalDeltaAmount >= 0 ? "+" : "-"}${formatCurrency(
                        Math.abs(comparison.totalDeltaAmount)
                      )}`
                    : undefined,
              },
              {
                label: "Daily Average",
                current: `${formatCurrency(comparison.current!.dailyAverage)}/d`,
                previous: `${formatCurrency(comparison.previous!.dailyAverage)}/d`,
                deltaPercent: comparison.dailyAverageDeltaPercent,
              },
              {
                label: "Avg. Transaction",
                current: formatCurrency(comparison.current!.averageTransaction),
                previous: formatCurrency(comparison.previous!.averageTransaction),
                deltaPercent: comparison.averageDeltaPercent,
              },
              {
                label: "Transactions",
                current: String(comparison.current!.transactionCount),
                previous: String(comparison.previous!.transactionCount),
                deltaPercent: comparison.countDeltaPercent,
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <span className="font-medium text-slate-600">{row.label}</span>
                <div className="flex items-center gap-2.5">
                  <span className="text-slate-400 tabular-nums">
                    {row.previous} →{" "}
                    <span className="font-semibold text-slate-900">
                      {row.current}
                    </span>
                  </span>
                  <ComparisonDeltaBadge
                    percent={row.deltaPercent}
                    amountLabel={row.deltaAmount}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Top Category Movers */}
          {topMovers.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Biggest Category Shifts
              </p>
              <div className="mt-2 space-y-1.5">
                {topMovers.map((shift) => {
                  const style = CATEGORY_STYLES[shift.category];
                  const isUp = shift.deltaAmount > 0;
                  return (
                    <div
                      key={shift.category}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md ${style.bgClass} ${style.textClass}`}
                        >
                          <CategoryIcon
                            category={shift.category}
                            className="h-3 w-3"
                          />
                        </span>
                        {shift.category}
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          isUp ? "text-rose-600" : "text-emerald-600"
                        }`}
                      >
                        {isUp ? "+" : "-"}
                        {formatCurrency(Math.abs(shift.deltaAmount))}
                        {shift.deltaPercent !== null
                          ? ` (${isUp ? "+" : "-"}${Math.abs(
                              shift.deltaPercent
                            ).toFixed(0)}%)`
                          : " (new)"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
