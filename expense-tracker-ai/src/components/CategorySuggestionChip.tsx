"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { CATEGORY_STYLES } from "@/lib/constants";
import { CategorySuggestion } from "@/types/categorization";
import { ExpenseCategory } from "@/types/expense";

interface CategorySuggestionChipProps {
  suggestion: CategorySuggestion | null;
  onApply: (category: ExpenseCategory) => void;
  onDismiss: () => void;
}

export function CategorySuggestionChip({
  suggestion,
  onApply,
  onDismiss,
}: CategorySuggestionChipProps) {
  const [announcement, setAnnouncement] = useState("");
  const lastAnnouncedCategoryRef = useRef<ExpenseCategory | null>(null);

  useEffect(() => {
    if (!suggestion) {
      lastAnnouncedCategoryRef.current = null;
      return;
    }
    if (lastAnnouncedCategoryRef.current !== suggestion.category) {
      lastAnnouncedCategoryRef.current = suggestion.category;
      setAnnouncement(
        `Suggested category: ${suggestion.category}. ${suggestion.reason}.`
      );
    }
  }, [suggestion]);

  const style = suggestion ? CATEGORY_STYLES[suggestion.category] : null;

  return (
    <div
      className="mt-2 flex h-9 items-center"
      data-testid="category-suggestion-slot"
    >
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>

      {suggestion && style ? (
        <div
          className={`flex h-9 w-full items-center justify-between gap-2 rounded-xl border px-2.5 text-xs ${style.borderClass} ${style.bgClass}`}
          data-testid="category-suggestion-chip"
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
            <Sparkles
              className={`h-3.5 w-3.5 shrink-0 ${style.textClass}`}
              aria-hidden="true"
            />
            <span className={`shrink-0 font-semibold ${style.textClass}`}>
              Suggested: {suggestion.category}
            </span>
            <span className="truncate text-slate-600" title={suggestion.reason}>
              — {suggestion.reason}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onApply(suggestion.category)}
              aria-label={`Apply suggested category ${suggestion.category}`}
              className="rounded-lg bg-white/90 px-2 py-1 text-xs font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss category suggestion"
              className="rounded-lg p-1 text-slate-500 transition hover:bg-white/70 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
