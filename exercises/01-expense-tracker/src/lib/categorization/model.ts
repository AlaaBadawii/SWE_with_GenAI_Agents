import { isValidIsoCalendarDate } from "@/lib/dates";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";
import {
  CategorizationInput,
  CategorizerModel,
  CategoryScoreBreakdown,
  CategorySuggestion,
  PhraseMemoryEntry,
  SuggestionSource,
  TrainCategorizerOptions,
} from "@/types/categorization";
import { CURATED_PHRASES, NORMALIZED_PRIOR_WEIGHTS } from "./priors";
import {
  MAX_REASON_TOKEN_LENGTH,
  MAX_SNIPPET_LENGTH,
  normalizeDescription,
  sanitizeDisplayText,
} from "./tokenizer";

export const DEFAULT_MAX_TRAINING_EXPENSES = 2000;
export const MAX_USER_VOCAB = 4000;
export const RECENCY_HALF_LIFE_DAYS = 180;
export const RECENCY_FLOOR = 0.35;
export const TIER1_DOMINANCE_THRESHOLD = 0.75;
export const CLASS_PRIOR_GAMMA = 0.35;
export const CLASS_PRIOR_ALPHA = 2.0;

/** Dev-tuned hyperparameters (locked before frozen holdout evaluation). */
export const LAMBDA_PRIOR = 1.0;
export const DIRICHLET_MU = 20.0;
export const MIN_LOG_ODDS_MARGIN = 0.7;

const MS_PER_DAY = 86_400_000;
const CATEGORY_SET: ReadonlySet<string> = new Set(EXPENSE_CATEGORIES);

function compareStringsAsc(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareStringsDesc(a: string, b: string): number {
  return a > b ? -1 : a < b ? 1 : 0;
}

function utcMidnightMs(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function isUneditedSampleExpense(expense: Expense): boolean {
  return (
    expense.id.startsWith("sample-") && expense.createdAt === expense.updatedAt
  );
}

export function computeRecencyWeight(
  expenseDate: string,
  referenceDate: string
): number {
  if (
    !isValidIsoCalendarDate(referenceDate) ||
    !isValidIsoCalendarDate(expenseDate)
  ) {
    return 1.0;
  }

  const rawAgeDays =
    (utcMidnightMs(referenceDate) - utcMidnightMs(expenseDate)) / MS_PER_DAY;
  const ageDays = Math.max(0, rawAgeDays);
  const decayed = Math.pow(0.5, ageDays / RECENCY_HALF_LIFE_DAYS);
  if (!Number.isFinite(decayed)) {
    return 1.0;
  }
  return Math.min(1.0, Math.max(RECENCY_FLOOR, decayed));
}

function isNewerRecord(
  candidate: Expense,
  currentDate: string,
  currentUpdatedAt: string,
  currentId: string
): boolean {
  if (candidate.date !== currentDate) {
    return candidate.date > currentDate;
  }
  if (candidate.updatedAt !== currentUpdatedAt) {
    return candidate.updatedAt > currentUpdatedAt;
  }
  return candidate.id < currentId;
}

function selectTrainingWindow(
  expenses: readonly Expense[],
  maxTrainingExpenses: number
): Expense[] {
  if (!Number.isFinite(maxTrainingExpenses) || maxTrainingExpenses <= 0) {
    return [];
  }

  const eligible: Expense[] = [];
  for (const expense of expenses) {
    if (!expense || typeof expense !== "object") {
      continue;
    }
    if (!CATEGORY_SET.has(expense.category)) {
      continue;
    }
    if (
      typeof expense.description !== "string" ||
      expense.description.trim().length === 0
    ) {
      continue;
    }
    if (isUneditedSampleExpense(expense)) {
      continue;
    }
    eligible.push(expense);
  }

  if (eligible.length <= maxTrainingExpenses) {
    return eligible;
  }

  const sorted = [...eligible].sort(
    (a, b) =>
      compareStringsDesc(a.date, b.date) ||
      compareStringsDesc(a.updatedAt, b.updatedAt) ||
      compareStringsAsc(a.id, b.id)
  );
  return sorted.slice(0, Math.floor(maxTrainingExpenses));
}

function pruneUserVocab(
  userWeights: Map<string, Map<ExpenseCategory, number>>
): void {
  if (userWeights.size <= MAX_USER_VOCAB) {
    return;
  }

  const userOnlyCandidates: Array<{ token: string; totalWeight: number }> = [];
  userWeights.forEach((categoryMap, token) => {
    if (NORMALIZED_PRIOR_WEIGHTS.has(token)) {
      return;
    }
    let totalWeight = 0;
    categoryMap.forEach((value) => {
      totalWeight += value;
    });
    userOnlyCandidates.push({ token, totalWeight });
  });

  userOnlyCandidates.sort(
    (a, b) =>
      a.totalWeight - b.totalWeight || compareStringsAsc(a.token, b.token)
  );

  let excess = userWeights.size - MAX_USER_VOCAB;
  for (const candidate of userOnlyCandidates) {
    if (excess <= 0) {
      break;
    }
    userWeights.delete(candidate.token);
    excess -= 1;
  }
}

export function trainCategorizer(
  expenses: readonly Expense[],
  options: TrainCategorizerOptions
): CategorizerModel {
  const referenceDate =
    typeof options?.referenceDate === "string" ? options.referenceDate : "";
  const maxTrainingExpenses =
    options?.maxTrainingExpenses ?? DEFAULT_MAX_TRAINING_EXPENSES;

  const retained = selectTrainingWindow(expenses, maxTrainingExpenses);

  const phraseMemoryMutable = new Map<
    string,
    {
      weights: Map<ExpenseCategory, number>;
      counts: Map<ExpenseCategory, number>;
      totalCount: number;
      latestSnippet: string;
      latestDate: string;
      latestUpdatedAt: string;
      latestId: string;
    }
  >();

  const userWeights = new Map<string, Map<ExpenseCategory, number>>();
  const userCategoryDocWeights = new Map<ExpenseCategory, number>();
  for (const category of EXPENSE_CATEGORIES) {
    userCategoryDocWeights.set(category, 0);
  }

  for (const expense of retained) {
    const weight = computeRecencyWeight(expense.date, referenceDate);
    userCategoryDocWeights.set(
      expense.category,
      (userCategoryDocWeights.get(expense.category) ?? 0) + weight
    );

    const normalized = normalizeDescription(
      expense.description,
      CURATED_PHRASES
    );

    if (normalized.phraseKey.length > 0) {
      const snippet = sanitizeDisplayText(
        expense.description,
        MAX_SNIPPET_LENGTH
      );
      const existing = phraseMemoryMutable.get(normalized.phraseKey);
      if (!existing) {
        const weights = new Map<ExpenseCategory, number>();
        const counts = new Map<ExpenseCategory, number>();
        weights.set(expense.category, weight);
        counts.set(expense.category, 1);
        phraseMemoryMutable.set(normalized.phraseKey, {
          weights,
          counts,
          totalCount: 1,
          latestSnippet: snippet,
          latestDate: expense.date,
          latestUpdatedAt: expense.updatedAt,
          latestId: expense.id,
        });
      } else {
        existing.weights.set(
          expense.category,
          (existing.weights.get(expense.category) ?? 0) + weight
        );
        existing.counts.set(
          expense.category,
          (existing.counts.get(expense.category) ?? 0) + 1
        );
        existing.totalCount += 1;
        if (
          isNewerRecord(
            expense,
            existing.latestDate,
            existing.latestUpdatedAt,
            existing.latestId
          )
        ) {
          existing.latestSnippet = snippet;
          existing.latestDate = expense.date;
          existing.latestUpdatedAt = expense.updatedAt;
          existing.latestId = expense.id;
        }
      }
    }

    normalized.tokens.forEach((token) => {
      let tokenMap = userWeights.get(token);
      if (!tokenMap) {
        tokenMap = new Map<ExpenseCategory, number>();
        userWeights.set(token, tokenMap);
      }
      tokenMap.set(
        expense.category,
        (tokenMap.get(expense.category) ?? 0) + weight
      );
    });
  }

  pruneUserVocab(userWeights);

  // Recompute unified effective counts and totals strictly from retained vocabulary
  const vocab = new Set<string>();
  NORMALIZED_PRIOR_WEIGHTS.forEach((_, token) => {
    vocab.add(token);
  });
  userWeights.forEach((_, token) => {
    vocab.add(token);
  });

  const effectiveTotals = new Map<ExpenseCategory, number>();
  for (const category of EXPENSE_CATEGORIES) {
    effectiveTotals.set(category, 0);
  }

  const tokenGlobalMass = new Map<string, number>();
  let globalEffectiveTotal = 0;

  vocab.forEach((token) => {
    const priorMap = NORMALIZED_PRIOR_WEIGHTS.get(token);
    const userMap = userWeights.get(token);
    let tokenSum = 0;

    for (const category of EXPENSE_CATEGORIES) {
      const priorW = priorMap?.get(category) ?? 0;
      const userW = userMap?.get(category) ?? 0;
      const eff = LAMBDA_PRIOR * priorW + userW;
      if (eff > 0) {
        effectiveTotals.set(
          category,
          (effectiveTotals.get(category) ?? 0) + eff
        );
        tokenSum += eff;
        globalEffectiveTotal += eff;
      }
    }

    if (tokenSum > 0) {
      tokenGlobalMass.set(token, tokenSum);
    }
  });

  const backgroundProbabilities = new Map<string, number>();
  if (globalEffectiveTotal > 0) {
    tokenGlobalMass.forEach((sum, token) => {
      backgroundProbabilities.set(token, sum / globalEffectiveTotal);
    });
  }

  const numCategories = EXPENSE_CATEGORIES.length;
  let totalUserDocWeight = 0;
  userCategoryDocWeights.forEach((w) => {
    totalUserDocWeight += w;
  });

  const logPriors = new Map<ExpenseCategory, number>();
  const priorDenominator = totalUserDocWeight + numCategories * CLASS_PRIOR_ALPHA;
  for (const category of EXPENSE_CATEGORIES) {
    const catWeight = userCategoryDocWeights.get(category) ?? 0;
    logPriors.set(
      category,
      CLASS_PRIOR_GAMMA *
        Math.log((catWeight + CLASS_PRIOR_ALPHA) / priorDenominator)
    );
  }

  const phraseMemory: ReadonlyMap<string, PhraseMemoryEntry> =
    phraseMemoryMutable;

  return {
    referenceDate,
    eligibleExpenseCount: retained.length,
    userVocabSize: userWeights.size,
    phraseMemory,
    priorWeights: NORMALIZED_PRIOR_WEIGHTS,
    userWeights,
    effectiveTotals,
    globalEffectiveTotal,
    backgroundProbabilities,
    logPriors,
  };
}

function tokenLogLikelihood(
  model: CategorizerModel,
  token: string,
  category: ExpenseCategory
): number {
  const priorW = model.priorWeights.get(token)?.get(category) ?? 0;
  const userW = model.userWeights.get(token)?.get(category) ?? 0;
  const effectiveCount = LAMBDA_PRIOR * priorW + userW;
  const pBg = model.backgroundProbabilities.get(token) ?? 0;
  const totalEffective = model.effectiveTotals.get(category) ?? 0;
  const prob =
    (effectiveCount + DIRICHLET_MU * pBg) / (totalEffective + DIRICHLET_MU);
  return Math.log(prob);
}

function softmaxFromLogScores(
  logScores: ReadonlyMap<ExpenseCategory, number>
): ReadonlyMap<ExpenseCategory, number> {
  let maxScore = -Infinity;
  logScores.forEach((score) => {
    if (score > maxScore) {
      maxScore = score;
    }
  });

  const expValues = new Map<ExpenseCategory, number>();
  let sumExp = 0;
  for (const category of EXPENSE_CATEGORIES) {
    const score = logScores.get(category) ?? -Infinity;
    const val = Math.exp(score - maxScore);
    expValues.set(category, val);
    sumExp += val;
  }

  const probs = new Map<ExpenseCategory, number>();
  for (const category of EXPENSE_CATEGORIES) {
    probs.set(
      category,
      sumExp > 0
        ? (expValues.get(category) ?? 0) / sumExp
        : 1 / EXPENSE_CATEGORIES.length
    );
  }
  return probs;
}

export function scoreCategories(
  model: CategorizerModel,
  input: CategorizationInput
): CategoryScoreBreakdown {
  const description = typeof input?.description === "string" ? input.description : "";
  const normalized = normalizeDescription(description, CURATED_PHRASES);

  // Tier 1: Exact Normalized Phrase Memory (Short-Circuit)
  if (normalized.phraseKey.length > 0) {
    const entry = model.phraseMemory.get(normalized.phraseKey);
    if (entry) {
      let totalWeight = 0;
      entry.weights.forEach((w) => {
        totalWeight += w;
      });

      const rankedMemory = EXPENSE_CATEGORIES.map((category, index) => ({
        category,
        index,
        weight: entry.weights.get(category) ?? 0,
      })).sort((a, b) => b.weight - a.weight || a.index - b.index);

      const top1 = rankedMemory[0];
      const top2 = rankedMemory[1];
      const dominance = totalWeight > 0 ? top1.weight / totalWeight : 0;

      if (dominance >= TIER1_DOMINANCE_THRESHOLD && top1.weight > top2.weight) {
        const count = entry.counts.get(top1.category) ?? 0;
        const snippet =
          entry.latestSnippet.length > 0
            ? entry.latestSnippet
            : sanitizeDisplayText(normalized.phraseKey, MAX_SNIPPET_LENGTH);
        const reason =
          count === 1
            ? `Matches past "${snippet}"`
            : `Matches past "${snippet}" expenses`;

        return {
          logScores: null,
          probabilities: null,
          margin: null,
          suggestion: {
            category: top1.category,
            source: "memory",
            reason,
            matchedTokens: [snippet],
          },
        };
      }

      if (dominance < TIER1_DOMINANCE_THRESHOLD && entry.totalCount >= 2) {
        return {
          logScores: null,
          probabilities: null,
          margin: null,
          suggestion: null,
        };
      }
    }
  }

  // Tier 2: Unified Multinomial Naive Bayes with Dirichlet Background Smoothing
  const knownTokens: string[] = [];
  normalized.tokens.forEach((token) => {
    if (model.backgroundProbabilities.has(token)) {
      knownTokens.push(token);
    }
  });

  if (knownTokens.length === 0) {
    return {
      logScores: null,
      probabilities: null,
      margin: null,
      suggestion: null,
    };
  }

  const logScores = new Map<ExpenseCategory, number>();
  const llCache = new Map<string, Map<ExpenseCategory, number>>();

  for (const token of knownTokens) {
    const perCategory = new Map<ExpenseCategory, number>();
    for (const category of EXPENSE_CATEGORIES) {
      perCategory.set(category, tokenLogLikelihood(model, token, category));
    }
    llCache.set(token, perCategory);
  }

  for (const category of EXPENSE_CATEGORIES) {
    let score = model.logPriors.get(category) ?? 0;
    for (const token of knownTokens) {
      score += llCache.get(token)?.get(category) ?? 0;
    }
    logScores.set(category, score);
  }

  const probabilities = softmaxFromLogScores(logScores);

  const ranked = EXPENSE_CATEGORIES.map((category, index) => ({
    category,
    index,
    score: logScores.get(category) ?? -Infinity,
  })).sort((a, b) => b.score - a.score || a.index - b.index);

  const c1 = ranked[0];
  const c2 = ranked[1];
  const margin = c1.score - c2.score;

  if (!Number.isFinite(margin) || margin < MIN_LOG_ODDS_MARGIN) {
    return {
      logScores,
      probabilities,
      margin: Number.isFinite(margin) ? margin : null,
      suggestion: null,
    };
  }

  // Lexical Support Guard (VN-1): require positive lexical advantage over runner-up
  let lexicalAdv = 0;
  const positiveTokens: Array<{ token: string; adv: number }> = [];
  for (const token of knownTokens) {
    const ll1 = llCache.get(token)?.get(c1.category) ?? 0;
    const ll2 = llCache.get(token)?.get(c2.category) ?? 0;
    const adv = ll1 - ll2;
    lexicalAdv += adv;
    if (adv > 0) {
      positiveTokens.push({ token, adv });
    }
  }

  if (positiveTokens.length === 0 || lexicalAdv <= 0) {
    return {
      logScores,
      probabilities,
      margin,
      suggestion: null,
    };
  }

  positiveTokens.sort(
    (a, b) => b.adv - a.adv || compareStringsAsc(a.token, b.token)
  );

  const anyKnownInUser = knownTokens.some((token) =>
    model.userWeights.has(token)
  );
  const allSupportingInUser = positiveTokens.every((item) =>
    model.userWeights.has(item.token)
  );

  const source: SuggestionSource = !anyKnownInUser
    ? "prior"
    : allSupportingInUser
      ? "learned"
      : "hybrid";

  const topLabels: string[] = [];
  for (const item of positiveTokens) {
    if (topLabels.length >= 2) {
      break;
    }
    const label =
      normalized.displayByToken.get(item.token) ??
      sanitizeDisplayText(
        item.token.replace(/_/g, " "),
        MAX_REASON_TOKEN_LENGTH
      );
    if (label.length > 0 && !topLabels.includes(label)) {
      topLabels.push(label);
    }
  }

  if (topLabels.length === 0) {
    return {
      logScores,
      probabilities,
      margin,
      suggestion: null,
    };
  }

  const reason = `Based on ${topLabels.map((lbl) => `"${lbl}"`).join(", ")}`;

  return {
    logScores,
    probabilities,
    margin,
    suggestion: {
      category: c1.category,
      source,
      reason,
      matchedTokens: topLabels,
    },
  };
}

export function predictCategory(
  model: CategorizerModel,
  input: CategorizationInput
): CategorySuggestion | null {
  return scoreCategories(model, input).suggestion;
}
