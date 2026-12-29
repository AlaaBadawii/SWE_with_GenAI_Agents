import {
  CURATED_PHRASES,
  normalizeDescription,
  predictCategory,
  scoreCategories,
  trainCategorizer,
} from "@/lib/categorization";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";
import {
  CATEGORIZATION_DEV_FIXTURE,
  LabeledEvalExpense,
} from "./fixtures/categorization-dev";
import { CATEGORIZATION_HOLDOUT_FIXTURE } from "./fixtures/categorization-holdout";

function computeMacroF1(
  pairs: readonly { actual: ExpenseCategory; predicted: ExpenseCategory | null }[]
): number {
  let sum = 0;
  let classes = 0;
  for (const cat of EXPENSE_CATEGORIES) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let support = 0;
    for (const p of pairs) {
      if (p.actual === cat) {
        support += 1;
        if (p.predicted === cat) tp += 1;
        else fn += 1;
      } else if (p.predicted === cat) {
        fp += 1;
      }
    }
    if (support === 0) continue;
    classes += 1;
    sum += 2 * tp + fp + fn > 0 ? (2 * tp) / (2 * tp + fp + fn) : 0;
  }
  return classes > 0 ? sum / classes : 0;
}

function smoothedMemoryProbabilities(
  weights: ReadonlyMap<ExpenseCategory, number>
): ReadonlyMap<ExpenseCategory, number> {
  const alpha = 0.5;
  let total = 0;
  weights.forEach((w) => {
    total += w;
  });
  const denom = total + alpha * EXPENSE_CATEGORIES.length;
  const probs = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) {
    probs.set(cat, ((weights.get(cat) ?? 0) + alpha) / denom);
  }
  return probs;
}

function uniformProbabilities(): ReadonlyMap<ExpenseCategory, number> {
  const p = 1 / EXPENSE_CATEGORIES.length;
  const probs = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) {
    probs.set(cat, p);
  }
  return probs;
}

const UNIFORM_PROBS = uniformProbabilities();

function runAblation(
  label: string,
  fixture: readonly LabeledEvalExpense[],
  mode: "prior_only" | "memory_plus_prior" | "full_mvp"
) {
  let evalCount = 0;
  let predCount = 0;
  let correctCount = 0;
  let personalCount = 0;
  let personalCorrect = 0;
  let partialCount = 0;
  let partialCorrect = 0;
  let fullPopBrierSum = 0;
  let fullPopLogLossSum = 0;
  let tier2BrierSum = 0;
  let tier2LogLossSum = 0;
  let tier2ProbCount = 0;

  const matureStart = Math.floor(fixture.length / 2);
  let matureTotal = 0;
  let maturePred = 0;
  let matureCorrect = 0;
  const maturePairs: Array<{
    actual: ExpenseCategory;
    predicted: ExpenseCategory | null;
  }> = [];

  for (let i = 0; i < fixture.length; i += 1) {
    const item = fixture[i];
    if (item.slice === "ambiguous_abstain") continue;

    const history = fixture.slice(0, i).map((e) => e.expense);
    const refDate = item.expense.date;

    let suggestion = null;
    let tier2Probs: ReadonlyMap<ExpenseCategory, number> | null = null;
    let fullPopProbs: ReadonlyMap<ExpenseCategory, number> = UNIFORM_PROBS;

    if (mode === "prior_only") {
      const m = trainCategorizer([], { referenceDate: refDate });
      const b = scoreCategories(m, { description: item.expense.description });
      suggestion = b.suggestion;
      tier2Probs = b.probabilities;
      fullPopProbs = b.probabilities ?? UNIFORM_PROBS;
    } else if (mode === "memory_plus_prior") {
      const full = trainCategorizer(history, { referenceDate: refDate });
      const prior = trainCategorizer([], { referenceDate: refDate });
      const norm = normalizeDescription(item.expense.description, CURATED_PHRASES);
      const memEntry =
        norm.phraseKey.length > 0
          ? full.phraseMemory.get(norm.phraseKey)
          : undefined;
      if (memEntry) {
        suggestion = scoreCategories(full, {
          description: item.expense.description,
        }).suggestion;
        fullPopProbs = smoothedMemoryProbabilities(memEntry.weights);
      } else {
        const b = scoreCategories(prior, {
          description: item.expense.description,
        });
        suggestion = b.suggestion;
        tier2Probs = b.probabilities;
        fullPopProbs = b.probabilities ?? UNIFORM_PROBS;
      }
    } else {
      const full = trainCategorizer(history, { referenceDate: refDate });
      const b = scoreCategories(full, { description: item.expense.description });
      suggestion = b.suggestion;
      tier2Probs = b.probabilities;
      if (b.probabilities) {
        fullPopProbs = b.probabilities;
      } else {
        const norm = normalizeDescription(
          item.expense.description,
          CURATED_PHRASES
        );
        const memEntry =
          norm.phraseKey.length > 0
            ? full.phraseMemory.get(norm.phraseKey)
            : undefined;
        fullPopProbs = memEntry
          ? smoothedMemoryProbabilities(memEntry.weights)
          : UNIFORM_PROBS;
      }
    }

    evalCount += 1;
    if (suggestion) {
      predCount += 1;
      if (suggestion.category === item.expense.category) correctCount += 1;
    }
    if (i >= matureStart) {
      matureTotal += 1;
      if (suggestion) {
        maturePred += 1;
        if (suggestion.category === item.expense.category) matureCorrect += 1;
      }
      maturePairs.push({
        actual: item.expense.category,
        predicted: suggestion?.category ?? null,
      });
    }
    if (item.slice === "personal_repeat" || item.slice === "personal_partial") {
      personalCount += 1;
      if (suggestion?.category === item.expense.category) personalCorrect += 1;
    }
    if (item.slice === "personal_partial") {
      partialCount += 1;
      if (suggestion?.category === item.expense.category) partialCorrect += 1;
    }

    // Equivalent full-population Brier & negative log-loss (identical evalCount across all modes, IR-02)
    let fullSq = 0;
    for (const cat of EXPENSE_CATEGORIES) {
      const p = fullPopProbs.get(cat) ?? 0;
      const y = cat === item.expense.category ? 1 : 0;
      fullSq += (p - y) * (p - y);
    }
    fullPopBrierSum += fullSq;
    fullPopLogLossSum += -Math.log(
      Math.max(1e-12, fullPopProbs.get(item.expense.category) ?? 0)
    );

    if (tier2Probs) {
      let sq = 0;
      for (const cat of EXPENSE_CATEGORIES) {
        const p = tier2Probs.get(cat) ?? 0;
        const y = cat === item.expense.category ? 1 : 0;
        sq += (p - y) * (p - y);
      }
      tier2BrierSum += sq;
      tier2LogLossSum += -Math.log(
        Math.max(1e-12, tier2Probs.get(item.expense.category) ?? 0)
      );
      tier2ProbCount += 1;
    }
  }

  return {
    split: label,
    mode,
    evalCount,
    coverage: `${((predCount / evalCount) * 100).toFixed(1)}%`,
    matureCoverage: `${((maturePred / matureTotal) * 100).toFixed(1)}%`,
    selectivePrecision: `${((correctCount / predCount) * 100).toFixed(1)}%`,
    matureSelectivePrecision: `${((matureCorrect / maturePred) * 100).toFixed(1)}%`,
    overallTop1: `${((correctCount / evalCount) * 100).toFixed(1)}%`,
    matureMacroF1: computeMacroF1(maturePairs).toFixed(3),
    personalAcc: `${((personalCorrect / personalCount) * 100).toFixed(1)}%`,
    partialAcc: `${((partialCorrect / partialCount) * 100).toFixed(1)}%`,
    fullBrier: (fullPopBrierSum / evalCount).toFixed(4),
    fullLogLoss: (fullPopLogLossSum / evalCount).toFixed(4),
    tier2N: tier2ProbCount,
    tier2Brier: tier2ProbCount > 0 ? (tier2BrierSum / tier2ProbCount).toFixed(4) : "n/a",
    tier2LogLoss: tier2ProbCount > 0 ? (tier2LogLossSum / tier2ProbCount).toFixed(4) : "n/a",
  };
}

function benchmarkLatency() {
  const corpus: Expense[] = [];
  for (let i = 0; i < 1000; i += 1) {
    corpus.push({
      id: `bench-${i}`,
      date: "2026-10-01",
      amount: 25 + (i % 50),
      category: EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length],
      description: `Merchant ${i % 150} neighborhood service item ${i % 40}`,
      createdAt: "2026-10-01T12:00:00.000Z",
      updatedAt: "2026-10-01T12:00:00.000Z",
    });
  }

  // Warmup
  const model = trainCategorizer(corpus, { referenceDate: "2026-10-15" });
  for (let i = 0; i < 50; i += 1) {
    predictCategory(model, { description: "Merchant 42 neighborhood service" });
  }

  const rebuildTimes: number[] = [];
  for (let r = 0; r < 10; r += 1) {
    const t0 = performance.now();
    trainCategorizer(corpus, { referenceDate: "2026-10-15" });
    rebuildTimes.push(performance.now() - t0);
  }
  rebuildTimes.sort((a, b) => a - b);

  const probes = CATEGORIZATION_HOLDOUT_FIXTURE.map((i) => i.expense.description);
  const predictTimes: number[] = [];
  for (const desc of probes) {
    const t0 = performance.now();
    predictCategory(model, { description: desc });
    predictTimes.push(performance.now() - t0);
  }
  predictTimes.sort((a, b) => a - b);

  const p50 = (arr: number[]) => arr[Math.floor(arr.length * 0.5)].toFixed(3);
  const p95 = (arr: number[]) => arr[Math.floor(arr.length * 0.95)].toFixed(3);

  return {
    rebuild1000_p50_ms: p50(rebuildTimes),
    rebuild1000_p95_ms: p95(rebuildTimes),
    predict_p50_ms: p50(predictTimes),
    predict_p95_ms: p95(predictTimes),
  };
}

console.log("=== Prequential Ablations (Dev & Frozen Holdout) ===");
console.table([
  runAblation("dev", CATEGORIZATION_DEV_FIXTURE, "prior_only"),
  runAblation("dev", CATEGORIZATION_DEV_FIXTURE, "memory_plus_prior"),
  runAblation("dev", CATEGORIZATION_DEV_FIXTURE, "full_mvp"),
  runAblation("holdout", CATEGORIZATION_HOLDOUT_FIXTURE, "prior_only"),
  runAblation("holdout", CATEGORIZATION_HOLDOUT_FIXTURE, "memory_plus_prior"),
  runAblation("holdout", CATEGORIZATION_HOLDOUT_FIXTURE, "full_mvp"),
]);

console.log("=== Runtime Latency Profile (1,000 Expenses) ===");
console.table([benchmarkLatency()]);
