import { ExpenseCategory } from "./expense";

export type SuggestionSource = "memory" | "prior" | "learned" | "hybrid";

export interface CategorizationInput {
  description: string;
}

export interface CategorySuggestion {
  category: ExpenseCategory;
  source: SuggestionSource;
  /** Plain-language explanation without raw "%" numbers (e.g. `Based on "internet", "bill"`). */
  reason: string;
  /** Up to 2 clean matched terms (Tier 2) or matched phrase snippet (Tier 1). */
  matchedTokens: readonly string[];
}

/** Canonical training options type (unified across all modules). */
export interface TrainCategorizerOptions {
  /** Local ISO calendar date YYYY-MM-DD used for deterministic recency decay. */
  referenceDate: string;
  /** Maximum most-recent eligible expenses retained (default: 2000). */
  maxTrainingExpenses?: number;
}

/** Optional diagnostic score breakdown for offline tests/evaluation ONLY (never rendered as "%" in UI). */
export interface CategoryScoreBreakdown {
  /** Log-scores S(c | x) per category (Tier 2), or null when Tier 1 short-circuits or no known tokens exist. */
  logScores: ReadonlyMap<ExpenseCategory, number> | null;
  /** Softmax probability distribution derived from logScores for Brier/log-loss evaluation only. */
  probabilities: ReadonlyMap<ExpenseCategory, number> | null;
  /** Margin S(c1 | x) - S(c2 | x) in nats when logScores is present; otherwise null. */
  margin: number | null;
  /** Final suggestion returned by predictCategory (or null on abstention). */
  suggestion: CategorySuggestion | null;
}

export interface PriorTerm {
  term: string;
  /** Prior pseudo-count weight strictly in [1.0, 2.5]. */
  weight: number;
}

export interface PhraseMemoryEntry {
  readonly weights: ReadonlyMap<ExpenseCategory, number>;
  readonly counts: ReadonlyMap<ExpenseCategory, number>;
  readonly totalCount: number;
  readonly latestSnippet: string;
  readonly latestDate: string;
  readonly latestUpdatedAt: string;
  readonly latestId: string;
}

export interface CategorizerModel {
  readonly referenceDate: string;
  readonly eligibleExpenseCount: number;
  readonly userVocabSize: number;
  readonly phraseMemory: ReadonlyMap<string, PhraseMemoryEntry>;
  readonly priorWeights: ReadonlyMap<string, ReadonlyMap<ExpenseCategory, number>>;
  readonly userWeights: ReadonlyMap<string, ReadonlyMap<ExpenseCategory, number>>;
  readonly effectiveTotals: ReadonlyMap<ExpenseCategory, number>;
  readonly globalEffectiveTotal: number;
  readonly backgroundProbabilities: ReadonlyMap<string, number>;
  readonly logPriors: ReadonlyMap<ExpenseCategory, number>;
}
