import { Expense } from "../../types/expense";
import {
  AnalyticsKpis,
  CategoryAnalyticsItem,
  PeriodComparison,
  SpendingInsight,
  TrendSeries,
} from "../../types/analytics";
import { getDayOfWeekUTC, isValidISODate } from "./dateUtils";
import { fromCents, toCents } from "./calculations";

const USD_CURRENCY_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatUsd(amount: number): string {
  return USD_CURRENCY_FORMATTER.format(amount);
}

export function generateSpendingInsights(params: {
  filteredExpenses: Expense[];
  kpis: AnalyticsKpis;
  topCategories: CategoryAnalyticsItem[];
  comparison: PeriodComparison;
  trend: TrendSeries;
}): SpendingInsight[] {
  const { filteredExpenses, kpis, topCategories, comparison, trend } = params;

  if (filteredExpenses.length === 0) {
    return [];
  }

  const insights: SpendingInsight[] = [];

  // 1. Period-over-period comparison insight
  if (
    comparison.status === "comparable" &&
    comparison.totalDeltaPercent !== null &&
    comparison.totalDeltaAmount !== null
  ) {
    const pct = comparison.totalDeltaPercent;
    const absPct = Math.abs(pct).toFixed(1);
    const absDelta = formatUsd(Math.abs(comparison.totalDeltaAmount));
    const topRiser = comparison.categoryShifts.find((s) => s.deltaAmount > 0);
    const topSaver = comparison.categoryShifts.find((s) => s.deltaAmount < 0);

    if (pct >= 15) {
      insights.push({
        id: "period-spike",
        kind: "period-change",
        tone: "alert",
        title: `Spending rose ${absPct}% vs. prior period`,
        description: topRiser
          ? `You spent ${absDelta} more (${comparison.basisLabel.toLowerCase()}). ${topRiser.category} accounted for the largest increase (+${formatUsd(topRiser.deltaAmount)}).`
          : `You spent ${absDelta} more (${comparison.basisLabel.toLowerCase()}).`,
        actionTip: topRiser
          ? `Review recent ${topRiser.category} purchases to see if the jump came from one-off items or recurring creep.`
          : "Audit your highest transactions in this period to spot avoidable increases.",
        metricBadge: `+${absPct}%`,
      });
    } else if (pct >= 5) {
      insights.push({
        id: "period-up",
        kind: "period-change",
        tone: "warning",
        title: `Spending edged up ${absPct}%`,
        description: topRiser
          ? `Total outflows increased by ${absDelta} (${comparison.basisLabel.toLowerCase()}), led by ${topRiser.category} (+${formatUsd(topRiser.deltaAmount)}).`
          : `Total outflows increased by ${absDelta} (${comparison.basisLabel.toLowerCase()}).`,
        actionTip:
          "Keep an eye on daily pace over the rest of the cycle to stay aligned with prior spending.",
        metricBadge: `+${absPct}%`,
      });
    } else if (pct <= -10) {
      insights.push({
        id: "period-down",
        kind: "period-change",
        tone: "positive",
        title: `Spending dropped ${absPct}% — saving ${absDelta}`,
        description: topSaver
          ? `Great momentum: outflows declined by ${absDelta} (${comparison.basisLabel.toLowerCase()}), with the biggest reduction in ${topSaver.category} (-${formatUsd(Math.abs(topSaver.deltaAmount))}).`
          : `Outflows declined by ${absDelta} (${comparison.basisLabel.toLowerCase()}).`,
        actionTip:
          "Consider redirecting part of this savings directly into an emergency fund or savings goal.",
        metricBadge: `-${absPct}%`,
      });
    } else {
      insights.push({
        id: "period-steady",
        kind: "period-change",
        tone: "info",
        title: "Spending pace is steady period-over-period",
        description: `Spending changed by ${pct >= 0 ? "+" : "-"}${absPct}% (${pct >= 0 ? "+" : "-"}${absDelta}) compared with the prior period.`,
        actionTip:
          "Stable spending makes it easier to set reliable monthly category targets.",
        metricBadge: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
      });
    }
  } else if (comparison.status === "insufficient_previous_data") {
    insights.push({
      id: "insufficient-comparison-history",
      kind: "insufficient-data",
      tone: "info",
      title: "Limited historical baseline for comparisons",
      description:
        comparison.unavailableReason ??
        "No matching expenses exist in the prior comparison period yet.",
      actionTip:
        "Log expenses across consecutive periods or switch to a wider date window to unlock trend deltas.",
      metricBadge: "Early data",
    });
  }

  // 2. Category concentration insight
  if (topCategories.length >= 2) {
    const leader = topCategories[0];
    if (leader.percentage >= 45) {
      insights.push({
        id: "category-concentration",
        kind: "category-concentration",
        tone: leader.percentage >= 55 ? "warning" : "info",
        title: `${leader.category} drives ${leader.percentage.toFixed(0)}% of your spending`,
        description: `${formatUsd(leader.total)} across ${leader.count} ${
          leader.count === 1 ? "transaction" : "transactions"
        } (averaging ${formatUsd(leader.averageTransaction)} each) went to ${leader.category}.`,
        actionTip: `Trimming ${leader.category} by 15% would free up ${formatUsd(
          leader.total * 0.15
        )} in a similar window.`,
        metricBadge: `${leader.percentage.toFixed(0)}% share`,
      });
    } else if (topCategories.length >= 3) {
      const topTwoShare = topCategories[0].percentage + topCategories[1].percentage;
      if (topTwoShare >= 70) {
        insights.push({
          id: "top-two-concentration",
          kind: "category-concentration",
          tone: "info",
          title: `${topCategories[0].category} & ${topCategories[1].category} represent ${topTwoShare.toFixed(0)}% of spend`,
          description: `Together these two categories total ${formatUsd(
            topCategories[0].total + topCategories[1].total
          )} out of ${formatUsd(kpis.totalSpending)}.`,
          actionTip:
            "Focus budget tracking on these two categories first for the highest leverage.",
          metricBadge: `${topTwoShare.toFixed(0)}% combined`,
        });
      }
    }
  }

  // 3. Outlier / single high-impact expense insight
  if (
    kpis.transactionCount >= 3 &&
    kpis.largestExpense &&
    kpis.totalSpending > 0 &&
    kpis.averageTransaction > 0
  ) {
    const share = (kpis.largestExpense.amount / kpis.totalSpending) * 100;
    const multiple = kpis.largestExpense.amount / kpis.averageTransaction;
    if (share >= 25 && multiple >= 2.0) {
      insights.push({
        id: "outlier-expense",
        kind: "outlier-expense",
        tone: "info",
        title: `One expense accounts for ${share.toFixed(0)}% of total spend`,
        description: `"${kpis.largestExpense.description}" (${formatUsd(
          kpis.largestExpense.amount
        )} in ${kpis.largestExpense.category}) is ${multiple.toFixed(1)}× your average transaction (${formatUsd(
          kpis.averageTransaction
        )}).`,
        actionTip: `Your typical (median) transaction is ${formatUsd(
          kpis.medianTransaction
        )} — separate recurring costs from one-off purchases when setting budgets.`,
        metricBadge: formatUsd(kpis.largestExpense.amount),
      });
    }
  }

  // 4. Weekend vs. Weekday spending pattern (requires >= 5 transactions spanning both)
  if (filteredExpenses.length >= 5) {
    let weekendCents = 0;
    let weekendCount = 0;
    let weekdayCents = 0;
    let weekdayCount = 0;

    for (const expense of filteredExpenses) {
      if (!isValidISODate(expense.date)) continue;
      const dow = getDayOfWeekUTC(expense.date);
      if (dow === 0 || dow === 6) {
        weekendCents += toCents(expense.amount);
        weekendCount += 1;
      } else {
        weekdayCents += toCents(expense.amount);
        weekdayCount += 1;
      }
    }

    if (weekendCount >= 2 && weekdayCount >= 2) {
      const weekendAvg = fromCents(weekendCents) / weekendCount;
      const weekdayAvg = fromCents(weekdayCents) / weekdayCount;

      if (weekendAvg >= weekdayAvg * 1.35) {
        const diffPct = (((weekendAvg - weekdayAvg) / weekdayAvg) * 100).toFixed(0);
        insights.push({
          id: "weekend-bias",
          kind: "day-of-week",
          tone: "warning",
          title: `Weekend purchases average ${diffPct}% more`,
          description: `Weekend transactions average ${formatUsd(
            weekendAvg
          )} vs. ${formatUsd(weekdayAvg)} on weekdays (${weekendCount} weekend entries totaling ${formatUsd(
            fromCents(weekendCents)
          )}).`,
          actionTip:
            "Setting a weekend discretionary cap can smooth out end-of-week spending spikes.",
          metricBadge: `+${diffPct}% wknd`,
        });
      } else if (weekdayAvg >= weekendAvg * 1.35) {
        const diffPct = (((weekdayAvg - weekendAvg) / weekendAvg) * 100).toFixed(0);
        insights.push({
          id: "weekday-bias",
          kind: "day-of-week",
          tone: "info",
          title: `Weekday purchases average ${diffPct}% more`,
          description: `Weekday transactions average ${formatUsd(
            weekdayAvg
          )} vs. ${formatUsd(weekendAvg)} on weekends, driven by recurring bills or workweek routines.`,
          actionTip:
            "Check if recurring subscriptions or weekday convenience purchases can be consolidated.",
          metricBadge: `+${diffPct}% wkday`,
        });
      }
    }
  }

  // 5. Peak spending bucket insight (if trend has >= 3 active buckets and a clear spike)
  if (
    trend.activeBucketCount >= 3 &&
    trend.peakBucket &&
    trend.averagePerBucket > 0
  ) {
    const ratio = trend.peakBucket.total / trend.averagePerBucket;
    if (ratio >= 1.6) {
      insights.push({
        id: "peak-period",
        kind: "spending-pace",
        tone: "info",
        title: `Peak spending occurred in ${trend.peakBucket.fullLabel}`,
        description: `${formatUsd(trend.peakBucket.total)} across ${
          trend.peakBucket.count
        } ${trend.peakBucket.count === 1 ? "entry" : "entries"} — ${ratio.toFixed(
          1
        )}× the ${trend.granularity} average of ${formatUsd(
          trend.averagePerBucket
        )}.`,
        actionTip:
          "Compare this peak window with quieter periods to identify seasonal or billing-cycle clusters.",
        metricBadge: formatUsd(trend.peakBucket.total),
      });
    }
  }

  // 6. Sparse-data guidance when fewer than 3 transactions exist in the filtered range
  if (filteredExpenses.length < 3) {
    insights.push({
      id: "sparse-sample",
      kind: "insufficient-data",
      tone: "info",
      title: `Only ${filteredExpenses.length} ${
        filteredExpenses.length === 1 ? "transaction" : "transactions"
      } in this view`,
      description:
        "More transactions are needed to detect reliable spending patterns, outliers, and day-of-week habits.",
      actionTip:
        "Record additional expenses or broaden your active date and category filters.",
      metricBadge: `${filteredExpenses.length} ${
        filteredExpenses.length === 1 ? "entry" : "entries"
      }`,
    });
  }

  return insights.slice(0, 4);
}
