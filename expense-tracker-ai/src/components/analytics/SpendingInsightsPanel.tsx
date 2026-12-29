"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { InsightTone, SpendingInsight } from "@/types/analytics";

interface SpendingInsightsPanelProps {
  insights: SpendingInsight[];
}

const TONE_STYLES: Record<
  InsightTone,
  {
    cardBorder: string;
    iconBg: string;
    iconColor: string;
    badgeBg: string;
    badgeText: string;
    tipBg: string;
  }
> = {
  positive: {
    cardBorder: "border-emerald-200/80",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-700",
    tipBg: "bg-emerald-50/50 text-emerald-900",
  },
  warning: {
    cardBorder: "border-amber-200/80",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-700",
    tipBg: "bg-amber-50/50 text-amber-900",
  },
  alert: {
    cardBorder: "border-rose-200/80",
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
    badgeBg: "bg-rose-50",
    badgeText: "text-rose-700",
    tipBg: "bg-rose-50/50 text-rose-900",
  },
  info: {
    cardBorder: "border-indigo-200/70",
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    badgeBg: "bg-indigo-50",
    badgeText: "text-indigo-700",
    tipBg: "bg-slate-50 text-slate-700",
  },
};

function InsightIcon({ tone }: { tone: InsightTone }) {
  switch (tone) {
    case "positive":
      return <CheckCircle2 className="h-4 w-4" />;
    case "warning":
      return <AlertTriangle className="h-4 w-4" />;
    case "alert":
      return <TrendingUp className="h-4 w-4" />;
    case "info":
    default:
      return <Lightbulb className="h-4 w-4" />;
  }
}

export function SpendingInsightsPanel({
  insights,
}: SpendingInsightsPanelProps) {
  return (
    <section
      aria-label="Spending Insights"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Actionable Spending Insights
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Data-driven observations computed from your active analytics scope
          </p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Sparkles className="h-4 w-4" />
        </div>
      </div>

      {insights.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
          <p className="text-sm font-medium text-slate-600">
            No insights available yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Record expenses across categories and dates to generate tailored
            spending insights.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {insights.map((insight) => {
            const style = TONE_STYLES[insight.tone];
            return (
              <article
                key={insight.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-4 transition hover:shadow-soft ${style.cardBorder}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconBg} ${style.iconColor}`}
                      >
                        <InsightIcon tone={insight.tone} />
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {insight.title}
                      </h3>
                    </div>
                    {insight.metricBadge && (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${style.badgeBg} ${style.badgeText}`}
                      >
                        {insight.metricBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {insight.description}
                  </p>
                </div>

                <div
                  className={`mt-3 rounded-lg px-3 py-2 text-xs leading-relaxed ${style.tipBg}`}
                >
                  <span className="font-semibold">Tip: </span>
                  {insight.actionTip}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
