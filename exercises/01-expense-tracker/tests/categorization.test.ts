import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSampleExpenses } from "@/lib/constants";
import {
  COLD_START_PRIORS,
  computeRecencyWeight,
  CURATED_PHRASES,
  isUneditedSampleExpense,
  MAX_USER_VOCAB,
  MIN_LOG_ODDS_MARGIN,
  normalizeDescription,
  normalizePriorTerm,
  predictCategory,
  scoreCategories,
  trainCategorizer,
} from "@/lib/categorization";
import { EXPENSE_CATEGORIES, Expense, ExpenseCategory } from "@/types/expense";
import {
  CATEGORIZATION_DEV_FIXTURE,
  LabeledEvalExpense,
} from "./fixtures/categorization-dev";
import {
  buildHoldoutImbalanceSlice,
  CATEGORIZATION_HOLDOUT_FIXTURE,
  HOLDOUT_ABSTAIN_INPUTS,
  HOLDOUT_DRIFT_SEQUENCE,
} from "./fixtures/categorization-holdout";

function makeExpense(overrides: Partial<Expense> & { id: string }): Expense {
  const date = overrides.date ?? "2026-10-15";
  const createdAt = overrides.createdAt ?? `${date}T10:00:00.000Z`;
  const updatedAt = overrides.updatedAt ?? createdAt;
  return {
    id: overrides.id,
    date,
    amount: overrides.amount ?? 25.0,
    category: overrides.category ?? "Food",
    description: overrides.description ?? "Neighborhood cafe",
    createdAt,
    updatedAt,
  };
}

interface PrequentialMetrics {
  readonly total: number;
  readonly nonAbstainTotal: number;
  readonly predicted: number;
  readonly correct: number;
  readonly coverage: number;
  readonly selectivePrecision: number;
  readonly overallTop1: number;
  readonly matureMacroF1: number;
  readonly personalTotal: number;
  readonly personalCorrect: number;
  readonly personalPartialTotal: number;
  readonly personalPartialCorrect: number;
  readonly abstainSliceTotal: number;
  readonly abstainSliceAbstained: number;
  readonly fullPopBrierScore: number;
  readonly fullPopNegLogLoss: number;
  readonly tier2ProbCount: number;
  readonly brierScore: number | null;
  readonly negLogLoss: number | null;
}

function computeMacroF1(
  pairs: readonly { actual: ExpenseCategory; predicted: ExpenseCategory | null }[]
): number {
  let f1Sum = 0;
  let activeClasses = 0;

  for (const cat of EXPENSE_CATEGORIES) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let support = 0;

    for (const pair of pairs) {
      if (pair.actual === cat) {
        support += 1;
        if (pair.predicted === cat) {
          tp += 1;
        } else {
          fn += 1;
        }
      } else if (pair.predicted === cat) {
        fp += 1;
      }
    }

    if (support === 0) continue;
    activeClasses += 1;
    const denom = 2 * tp + fp + fn;
    f1Sum += denom > 0 ? (2 * tp) / denom : 0;
  }

  return activeClasses > 0 ? f1Sum / activeClasses : 0;
}

function evaluatePrequential(
  fixture: readonly LabeledEvalExpense[],
  mode: "prior_only" | "memory_plus_prior" | "full_mvp"
): PrequentialMetrics {
  let nonAbstainTotal = 0;
  let predicted = 0;
  let correct = 0;
  let personalTotal = 0;
  let personalCorrect = 0;
  let personalPartialTotal = 0;
  let personalPartialCorrect = 0;
  let abstainSliceTotal = 0;
  let abstainSliceAbstained = 0;

  let brierSum = 0;
  let logLossSum = 0;
  let probCount = 0;
  let fullPopBrierSum = 0;
  let fullPopLogLossSum = 0;

  const uniformP = 1 / EXPENSE_CATEGORIES.length;
  const smoothMemoryProbs = (
    weights: ReadonlyMap<ExpenseCategory, number>
  ): ReadonlyMap<ExpenseCategory, number> => {
    const alpha = 0.5;
    let total = 0;
    weights.forEach((w) => {
      total += w;
    });
    const denom = total + alpha * EXPENSE_CATEGORIES.length;
    const out = new Map<ExpenseCategory, number>();
    for (const cat of EXPENSE_CATEGORIES) {
      out.set(cat, ((weights.get(cat) ?? 0) + alpha) / denom);
    }
    return out;
  };

  const matureStart = Math.floor(fixture.length / 2);
  const maturePairs: Array<{
    actual: ExpenseCategory;
    predicted: ExpenseCategory | null;
  }> = [];

  for (let i = 0; i < fixture.length; i += 1) {
    const item = fixture[i];
    const history = fixture.slice(0, i).map((entry) => entry.expense);
    const refDate = item.expense.date;

    let suggestion = null;
    let probabilities: ReadonlyMap<ExpenseCategory, number> | null = null;
    let fullPopProbs: ReadonlyMap<ExpenseCategory, number> | null = null;

    if (mode === "prior_only") {
      const priorModel = trainCategorizer([], { referenceDate: refDate });
      const breakdown = scoreCategories(priorModel, {
        description: item.expense.description,
      });
      suggestion = breakdown.suggestion;
      probabilities = breakdown.probabilities;
      fullPopProbs = breakdown.probabilities;
    } else if (mode === "memory_plus_prior") {
      const fullModel = trainCategorizer(history, { referenceDate: refDate });
      const priorModel = trainCategorizer([], { referenceDate: refDate });
      const normalized = normalizeDescription(
        item.expense.description,
        CURATED_PHRASES
      );
      const memEntry =
        normalized.phraseKey.length > 0
          ? fullModel.phraseMemory.get(normalized.phraseKey)
          : undefined;
      // Use Tier 1 memory from fullModel, otherwise fall back strictly to cold-start priorModel
      if (memEntry) {
        const memBreakdown = scoreCategories(fullModel, {
          description: item.expense.description,
        });
        suggestion = memBreakdown.suggestion;
        fullPopProbs = smoothMemoryProbs(memEntry.weights);
      } else {
        const priorBreakdown = scoreCategories(priorModel, {
          description: item.expense.description,
        });
        suggestion = priorBreakdown.suggestion;
        probabilities = priorBreakdown.probabilities;
        fullPopProbs = priorBreakdown.probabilities;
      }
    } else {
      const fullModel = trainCategorizer(history, { referenceDate: refDate });
      const breakdown = scoreCategories(fullModel, {
        description: item.expense.description,
      });
      suggestion = breakdown.suggestion;
      probabilities = breakdown.probabilities;
      if (breakdown.probabilities) {
        fullPopProbs = breakdown.probabilities;
      } else {
        const normalized = normalizeDescription(
          item.expense.description,
          CURATED_PHRASES
        );
        const memEntry =
          normalized.phraseKey.length > 0
            ? fullModel.phraseMemory.get(normalized.phraseKey)
            : undefined;
        fullPopProbs = memEntry ? smoothMemoryProbs(memEntry.weights) : null;
      }
    }

    if (item.slice === "ambiguous_abstain") {
      // Count probes where history ALREADY has >= 2 distinct categories for this phraseKey (conflict exists)
      const currentKey = normalizeDescription(
        item.expense.description,
        CURATED_PHRASES
      ).phraseKey;
      const priorCategories = new Set(
        history
          .filter(
            (h) =>
              normalizeDescription(h.description, CURATED_PHRASES).phraseKey ===
              currentKey
          )
          .map((h) => h.category)
      );
      if (priorCategories.size >= 2) {
        abstainSliceTotal += 1;
        if (suggestion === null) {
          abstainSliceAbstained += 1;
        }
      }
      continue;
    }

    nonAbstainTotal += 1;
    if (suggestion !== null) {
      predicted += 1;
      if (suggestion.category === item.expense.category) {
        correct += 1;
      }
    }

    if (i >= matureStart) {
      maturePairs.push({
        actual: item.expense.category,
        predicted: suggestion?.category ?? null,
      });
    }

    if (item.slice === "personal_repeat" || item.slice === "personal_partial") {
      personalTotal += 1;
      if (suggestion?.category === item.expense.category) {
        personalCorrect += 1;
      }
    }
    if (item.slice === "personal_partial") {
      personalPartialTotal += 1;
      if (suggestion?.category === item.expense.category) {
        personalPartialCorrect += 1;
      }
    }

    let fullSqErr = 0;
    for (const cat of EXPENSE_CATEGORIES) {
      const p = fullPopProbs ? (fullPopProbs.get(cat) ?? 0) : uniformP;
      const y = cat === item.expense.category ? 1 : 0;
      fullSqErr += (p - y) * (p - y);
    }
    fullPopBrierSum += fullSqErr;
    const pTrueFull = Math.max(
      1e-12,
      fullPopProbs ? (fullPopProbs.get(item.expense.category) ?? 0) : uniformP
    );
    fullPopLogLossSum += -Math.log(pTrueFull);

    if (probabilities) {
      let sqErr = 0;
      for (const cat of EXPENSE_CATEGORIES) {
        const p = probabilities.get(cat) ?? 0;
        const y = cat === item.expense.category ? 1 : 0;
        sqErr += (p - y) * (p - y);
      }
      brierSum += sqErr;
      const pTrue = Math.max(1e-12, probabilities.get(item.expense.category) ?? 0);
      logLossSum += -Math.log(pTrue);
      probCount += 1;
    }
  }

  return {
    total: fixture.length,
    nonAbstainTotal,
    predicted,
    correct,
    coverage: nonAbstainTotal > 0 ? predicted / nonAbstainTotal : 0,
    selectivePrecision: predicted > 0 ? correct / predicted : 0,
    overallTop1: nonAbstainTotal > 0 ? correct / nonAbstainTotal : 0,
    matureMacroF1: computeMacroF1(maturePairs),
    personalTotal,
    personalCorrect,
    personalPartialTotal,
    personalPartialCorrect,
    abstainSliceTotal,
    abstainSliceAbstained,
    fullPopBrierScore:
      nonAbstainTotal > 0 ? fullPopBrierSum / nonAbstainTotal : 0,
    fullPopNegLogLoss:
      nonAbstainTotal > 0 ? fullPopLogLossSum / nonAbstainTotal : 0,
    tier2ProbCount: probCount,
    brierScore: probCount > 0 ? brierSum / probCount : null,
    negLogLoss: probCount > 0 ? logLossSum / probCount : null,
  };
}

describe("Tokenizer, Normalization, & Security (FR-02, NFR-02, AC-5, AC-10)", () => {
  it("normalizes diacritics, apostrophes, trailing store tags, and preserves numeric-leading brands", () => {
    const tj = normalizeDescription("Trader Joe's #412", CURATED_PHRASES);
    assert.equal(tj.phraseKey, "trader joes");
    assert.ok(tj.tokens.has("trader"));
    assert.ok(tj.tokens.has("joe"));
    assert.ok(tj.tokens.has("trader_joe"));
    assert.equal(tj.displayByToken.get("trader_joe"), "trader joes");

    const sb = normalizeDescription("Starbucks 0492", CURATED_PHRASES);
    assert.equal(sb.phraseKey, "starbucks");

    const sevenEleven = normalizeDescription("7-Eleven #104", CURATED_PHRASES);
    assert.equal(sevenEleven.phraseKey, "7 eleven");

    const gym = normalizeDescription("24 Hour Fitness", CURATED_PHRASES);
    assert.equal(gym.phraseKey, "24 hour fitness");

    const cafe = normalizeDescription("Café Crème", CURATED_PHRASES);
    assert.equal(cafe.phraseKey, "cafe creme");
    assert.ok(cafe.tokens.has("cafe"));
  });

  it("handles English plurals cleanly and avoids awkward display stems like 'movy' (VN-3)", () => {
    const groceries = normalizeDescription("Weekly groceries & utilities", CURATED_PHRASES);
    assert.ok(groceries.tokens.has("grocery"));
    assert.ok(groceries.tokens.has("utility"));

    const movies = normalizeDescription("Weekend movies and cookies", CURATED_PHRASES);
    assert.ok(movies.tokens.has("movie"));
    assert.ok(movies.tokens.has("cookie"));
    assert.equal(movies.tokens.has("movy"), false);
    assert.equal(movies.displayByToken.get("movie"), "movie");

    const bills = normalizeDescription("Bus gas bills and watches", CURATED_PHRASES);
    assert.ok(bills.tokens.has("bus"));
    assert.ok(bills.tokens.has("gas"));
    assert.ok(bills.tokens.has("bill"));
    assert.ok(bills.tokens.has("watch"));
  });

  it("prevents char 3-gram style collisions ('office' vs 'coffee') and supports CJK at phrase level", () => {
    const model = trainCategorizer([], { referenceDate: "2026-10-15" });
    const officePred = predictCategory(model, { description: "office supply" });
    const coffeePred = predictCategory(model, { description: "coffee" });
    assert.equal(officePred?.category, "Other");
    assert.equal(coffeePred?.category, "Food");

    const cjk = normalizeDescription("スーパー", CURATED_PHRASES);
    assert.ok(cjk.phraseKey.length >= 2);
    assert.ok(cjk.tokens.has(cjk.phraseKey));

    const cjkModel = trainCategorizer(
      [makeExpense({ id: "cjk-1", category: "Food", description: "スーパー" })],
      { referenceDate: "2026-10-15" }
    );
    const cjkPred = predictCategory(cjkModel, { description: "スーパー" });
    assert.equal(cjkPred?.category, "Food");
    assert.equal(cjkPred?.source, "memory");
  });

  it("guards against prototype-pollution keys and 500-char ReDoS inputs", () => {
    const evilExpenses = [
      makeExpense({
        id: "evil-1",
        category: "Other",
        description: "__proto__ constructor toString hasOwnProperty",
      }),
    ];
    const model = trainCategorizer(evilExpenses, { referenceDate: "2026-10-15" });
    const pred = predictCategory(model, {
      description: "__proto__ constructor toString",
    });
    assert.equal(pred?.category, "Other");
    assert.equal(({} as Record<string, unknown>)["__proto__"], Object.prototype);

    const huge = `${"coffee ".repeat(2000)} ${"'".repeat(2000)} #999999`;
    const start = performance.now();
    const norm = normalizeDescription(huge, CURATED_PHRASES);
    const elapsedMs = performance.now() - start;
    assert.ok(norm.tokens.has("coffee"));
    assert.ok(elapsedMs < 100, `Normalization took too long: ${elapsedMs}ms`);
  });

  it("compiles balanced non-zero cold-start priors for all 6 EXPENSE_CATEGORIES", () => {
    for (const category of EXPENSE_CATEGORIES) {
      const terms = COLD_START_PRIORS[category];
      assert.ok(terms.length >= 20, `${category} should have balanced priors`);
      for (const item of terms) {
        assert.ok(item.weight >= 1.0 && item.weight <= 2.5);
        assert.ok(normalizePriorTerm(item.term).length > 0);
      }
    }
    assert.ok(CURATED_PHRASES.has("trader_joe"));
    assert.ok(CURATED_PHRASES.has("whole_food"));
    assert.ok(CURATED_PHRASES.has("phone_bill"));
  });
});

describe("Mathematical Guarantees, Determinism, & Abstention (AC-1, AC-2, AC-4, AC-5)", () => {
  it("clamps future dates up to 2100 and falls back safely on invalid dates (AC-1)", () => {
    assert.equal(computeRecencyWeight("2100-12-31", "2026-12-27"), 1.0);
    assert.equal(computeRecencyWeight("2026-12-27", "2026-12-27"), 1.0);
    assert.equal(computeRecencyWeight("1900-01-01", "2026-12-27"), 0.35);
    assert.equal(computeRecencyWeight("invalid-date", "2026-12-27"), 1.0);
    assert.equal(computeRecencyWeight("2026-12-27", "2026-02-30"), 1.0);
  });

  it("is deterministic and input-order-invariant for training, snippets, and pruning (AC-1, VN-3)", () => {
    const expenses = [
      makeExpense({
        id: "e-1",
        date: "2026-09-01",
        category: "Food",
        description: "Joe's Bagels #01",
      }),
      makeExpense({
        id: "e-2",
        date: "2026-10-01",
        category: "Food",
        description: "Joe's Bagels #99",
      }),
      makeExpense({
        id: "e-3",
        date: "2026-09-15",
        category: "Bills",
        description: "Municipal Grid Co",
      }),
    ];
    const reversed = [...expenses].reverse();
    const modelA = trainCategorizer(expenses, { referenceDate: "2026-10-15" });
    const modelB = trainCategorizer(reversed, { referenceDate: "2026-10-15" });

    const predA = predictCategory(modelA, { description: "Joe's Bagels" });
    const predB = predictCategory(modelB, { description: "Joe's Bagels" });
    assert.deepEqual(predA, predB);
    assert.equal(predA?.reason, `Matches past "Joe's Bagels #99" expenses`);
  });

  it("enforces OOV skipping and 95/5 unique-token class-imbalance invariance (AC-2, VN-2)", () => {
    const { trainingExpenses, referenceDate } = buildHoldoutImbalanceSlice();
    const model = trainCategorizer(trainingExpenses, { referenceDate });

    // Single-occurrence token unique to majority class (Food) still outscores empty/minority classes
    const majBreakdown = scoreCategories(model, {
      description: "zestbowl unseenword1 unseenword2",
    });
    assert.ok(majBreakdown.logScores !== null);
    const foodScore = majBreakdown.logScores.get("Food") ?? -Infinity;
    for (const cat of EXPENSE_CATEGORIES) {
      if (cat === "Food") continue;
      assert.ok(
        foodScore > (majBreakdown.logScores.get(cat) ?? Infinity),
        `Food (${foodScore}) should outscore ${cat}`
      );
    }
    assert.equal(majBreakdown.suggestion?.category, "Food");

    // Cold-start minority class token still classifies cleanly despite 85% Food dominance
    const rarePred = predictCategory(model, { description: "electricity utility" });
    assert.equal(rarePred?.category, "Bills");
  });

  it("enforces Tier 2 lexical-support guard under strong class skew so class prior alone cannot emit predictions (VN-1, AC-5, IR-01)", () => {
    // 600 Food (12 with "neuttok") vs 10 Shopping (1 with "neuttok"):
    // logPrior(Food) >> logPrior(Shopping) pushes Food's total score over Shopping by >= 0.70 nats,
    // even though "neuttok" has higher smoothed likelihood in Shopping (adv("neuttok") < 0 for Food).
    const skewed: Expense[] = [];
    for (let i = 0; i < 600; i += 1) {
      skewed.push(
        makeExpense({
          id: `skew-food-${i}`,
          date: "2026-10-01",
          category: "Food",
          description: i < 12 ? "neuttok meal" : `food item ${i} lunch`,
        })
      );
    }
    for (let i = 0; i < 10; i += 1) {
      skewed.push(
        makeExpense({
          id: `skew-shop-${i}`,
          date: "2026-10-01",
          category: "Shopping",
          description: i < 1 ? "neuttok gadget" : `shopping item ${i} shirt`,
        })
      );
    }

    const model = trainCategorizer(skewed, { referenceDate: "2026-10-15" });
    const breakdown = scoreCategories(model, { description: "neuttok" });

    assert.ok(breakdown.logScores !== null);
    assert.ok(
      (breakdown.logScores.get("Food") ?? -Infinity) >
        (breakdown.logScores.get("Shopping") ?? Infinity),
      "Expected Food to lead on combined score due to class prior"
    );
    assert.ok(
      breakdown.margin !== null && breakdown.margin >= MIN_LOG_ODDS_MARGIN,
      `Expected margin >= ${MIN_LOG_ODDS_MARGIN} so the lexical-support guard (not the margin gate) is exercised; got ${breakdown.margin}`
    );
    // Unconditional assertion: VN-1 lexical-support guard MUST force abstention
    assert.equal(breakdown.suggestion, null);
  });

  it("abstains safely on empty, numeric, punctuation, gibberish, exact ties, and conflicting merchants (AC-5)", () => {
    const emptyModel = trainCategorizer([], { referenceDate: "2026-10-15" });
    for (const badInput of HOLDOUT_ABSTAIN_INPUTS) {
      assert.equal(
        predictCategory(emptyModel, { description: badInput }),
        null,
        `Expected abstention for "${badInput}"`
      );
    }

    // Ambiguous 2-category collision at cold start
    const tieBreakdown = scoreCategories(emptyModel, {
      description: "electricity coffee",
    });
    assert.ok(
      tieBreakdown.margin === null || tieBreakdown.margin < MIN_LOG_ODDS_MARGIN
    );
    assert.equal(tieBreakdown.suggestion, null);

    // Conflicting personal exact phrase ("Venmo") abstains on bare phrase, allows clarified phrase
    const conflictModel = trainCategorizer(
      [
        makeExpense({ id: "v1", category: "Food", description: "Venmo" }),
        makeExpense({ id: "v2", category: "Other", description: "Venmo" }),
      ],
      { referenceDate: "2026-10-15" }
    );
    assert.equal(predictCategory(conflictModel, { description: "Venmo" }), null);
    assert.equal(
      predictCategory(conflictModel, { description: "Venmo pizza dinner" })
        ?.category,
      "Food"
    );
  });

  it("excludes unedited sample-* expenses and graduates user-edited sample-* records (AC-4)", () => {
    const samples = createSampleExpenses();
    for (const s of samples) {
      assert.equal(isUneditedSampleExpense(s), true);
    }

    const sampleModel = trainCategorizer(samples, { referenceDate: "2026-12-27" });
    assert.equal(sampleModel.eligibleExpenseCount, 0);
    assert.equal(sampleModel.phraseMemory.size, 0);

    const editedSample: Expense = {
      ...samples[0],
      description: "Bespoke Roastery XYZ",
      category: "Food",
      updatedAt: "2026-12-27T18:00:00.000Z",
    };
    assert.equal(isUneditedSampleExpense(editedSample), false);

    const editedModel = trainCategorizer([editedSample, ...samples.slice(1)], {
      referenceDate: "2026-12-27",
    });
    assert.equal(editedModel.eligibleExpenseCount, 1);
    const pred = predictCategory(editedModel, {
      description: "Bespoke Roastery XYZ",
    });
    assert.equal(pred?.category, "Food");
    assert.equal(pred?.source, "memory");
  });

  it("caps user vocabulary deterministically without pruning priors and keeps totals exact (AC-10, VN-3)", () => {
    const many: Expense[] = [];
    for (let i = 0; i < 650; i += 1) {
      const tokens = Array.from(
        { length: 8 },
        (_, j) => `utok${i}w${j}`
      ).join(" ");
      many.push(
        makeExpense({
          id: `vocab-${i}`,
          date: "2026-10-01",
          category: EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length],
          description: tokens,
        })
      );
    }

    const model = trainCategorizer(many, { referenceDate: "2026-10-15" });
    assert.ok(model.userVocabSize <= MAX_USER_VOCAB);
    // All prior tokens remain intact
    assert.ok(model.backgroundProbabilities.has("coffee"));
    assert.ok(model.backgroundProbabilities.has("electricity"));

    // Verify background probabilities sum to 1.0 (totals exact after pruning)
    let probSum = 0;
    model.backgroundProbabilities.forEach((p) => {
      probSum += p;
    });
    assert.ok(Math.abs(probSum - 1.0) < 1e-9, `Expected sum 1.0, got ${probSum}`);
  });
});

describe("Exact Unlearning & Mid-Stream Habit Drift (AC-3, AC-6)", () => {
  it("immediately unlearns removed, edited, cleared, and sample-reloaded records with zero residual influence", () => {
    const custom = makeExpense({
      id: "u-1",
      category: "Shopping",
      description: "Zephyr Atelier",
    });

    // Learned from 1 record
    const trained = trainCategorizer([custom], { referenceDate: "2026-10-15" });
    assert.equal(
      predictCategory(trained, { description: "Zephyr Atelier" })?.category,
      "Shopping"
    );

    // Delete -> immediate exact unlearning
    const afterDelete = trainCategorizer([], { referenceDate: "2026-10-15" });
    assert.equal(
      predictCategory(afterDelete, { description: "Zephyr Atelier" }),
      null
    );

    // Edit category -> immediately reflects new category
    const edited = { ...custom, category: "Entertainment" as const };
    const afterEdit = trainCategorizer([edited], { referenceDate: "2026-10-15" });
    assert.equal(
      predictCategory(afterEdit, { description: "Zephyr Atelier" })?.category,
      "Entertainment"
    );

    // Load sample data -> pure cold-start
    const afterSample = trainCategorizer(createSampleExpenses(), {
      referenceDate: "2026-10-15",
    });
    assert.equal(
      predictCategory(afterSample, { description: "Zephyr Atelier" }),
      null
    );
  });

  it("adapts cleanly to mid-stream habit drift (old Food -> 2 recent Entertainment)", () => {
    const refDate = "2026-09-20";
    // After 1 old Food record -> predicts Food
    const m1 = trainCategorizer(HOLDOUT_DRIFT_SEQUENCE.slice(0, 1), {
      referenceDate: refDate,
    });
    assert.equal(
      predictCategory(m1, { description: "Lantern Hall" })?.category,
      "Food"
    );

    // After 1 recent Entertainment conflict -> abstains cleanly (dominance ~0.74 < 0.75)
    const m2 = trainCategorizer(HOLDOUT_DRIFT_SEQUENCE.slice(0, 2), {
      referenceDate: refDate,
    });
    assert.equal(predictCategory(m2, { description: "Lantern Hall" }), null);

    // After 2 recent Entertainment records -> flips cleanly to Entertainment
    const m3 = trainCategorizer(HOLDOUT_DRIFT_SEQUENCE, {
      referenceDate: refDate,
    });
    assert.equal(
      predictCategory(m3, { description: "Lantern Hall" })?.category,
      "Entertainment"
    );
  });
});

describe("Disjoint Evaluation, Ablations, & Sanity Latency Guard (AC-6, NFR-04, NFR-06)", () => {
  it("enforces strict disjointness between development and frozen holdout fixtures", () => {
    const devMerchants = new Set(
      CATEGORIZATION_DEV_FIXTURE.map((i) => i.customMerchant).filter(Boolean)
    );
    const holdoutMerchants = new Set(
      CATEGORIZATION_HOLDOUT_FIXTURE.map((i) => i.customMerchant).filter(Boolean)
    );
    holdoutMerchants.forEach((merchant) => {
      assert.equal(
        devMerchants.has(merchant),
        false,
        `Overlapping custom merchant detected: "${merchant}"`
      );
    });

    const devDescriptions = new Set(
      CATEGORIZATION_DEV_FIXTURE.map((i) =>
        normalizeDescription(i.expense.description, CURATED_PHRASES).phraseKey
      )
    );
    for (const item of CATEGORIZATION_HOLDOUT_FIXTURE) {
      const key = normalizeDescription(
        item.expense.description,
        CURATED_PHRASES
      ).phraseKey;
      assert.equal(
        devDescriptions.has(key),
        false,
        `Overlapping normalized description detected: "${item.expense.description}" (${key})`
      );
    }
  });

  it("beats Prior-only Baseline A on personal merchants and beats Memory-only Baseline B on partial-overlap descriptions on frozen holdout", () => {
    const baselineA = evaluatePrequential(
      CATEGORIZATION_HOLDOUT_FIXTURE,
      "prior_only"
    );
    const baselineB = evaluatePrequential(
      CATEGORIZATION_HOLDOUT_FIXTURE,
      "memory_plus_prior"
    );
    const fullMvp = evaluatePrequential(
      CATEGORIZATION_HOLDOUT_FIXTURE,
      "full_mvp"
    );

    const personalAccA = baselineA.personalCorrect / baselineA.personalTotal;
    const personalAccFull = fullMvp.personalCorrect / fullMvp.personalTotal;
    const partialAccB =
      baselineB.personalPartialCorrect / baselineB.personalPartialTotal;
    const partialAccFull =
      fullMvp.personalPartialCorrect / fullMvp.personalPartialTotal;

    // Hard AC-6 gates: Full MVP beats Baseline A on personal merchants and beats/matches Baseline B on partial overlaps
    assert.ok(
      personalAccFull > personalAccA + 0.1,
      `Expected Full MVP personal accuracy (${personalAccFull.toFixed(3)}) to beat Baseline A (${personalAccA.toFixed(3)}) by >10pp`
    );
    assert.ok(
      partialAccFull > partialAccB,
      `Expected Full MVP partial-overlap accuracy (${partialAccFull.toFixed(3)}) to beat Memory-only Baseline B (${partialAccB.toFixed(3)})`
    );
    assert.equal(
      fullMvp.abstainSliceAbstained,
      fullMvp.abstainSliceTotal,
      "All conflicting ambiguous bare merchant probes should abstain"
    );
    assert.ok(fullMvp.brierScore !== null && Number.isFinite(fullMvp.brierScore));
    assert.ok(fullMvp.negLogLoss !== null && Number.isFinite(fullMvp.negLogLoss));
    // Equivalent full-population (186-item) Brier & log-loss must strictly beat both simpler baselines (IR-02)
    assert.equal(baselineA.nonAbstainTotal, fullMvp.nonAbstainTotal);
    assert.equal(baselineB.nonAbstainTotal, fullMvp.nonAbstainTotal);
    assert.ok(
      fullMvp.fullPopBrierScore < baselineB.fullPopBrierScore &&
        baselineB.fullPopBrierScore < baselineA.fullPopBrierScore,
      `Expected full-pop Brier Full (${fullMvp.fullPopBrierScore.toFixed(4)}) < B (${baselineB.fullPopBrierScore.toFixed(4)}) < A (${baselineA.fullPopBrierScore.toFixed(4)})`
    );
    assert.ok(
      fullMvp.fullPopNegLogLoss < baselineB.fullPopNegLogLoss &&
        baselineB.fullPopNegLogLoss < baselineA.fullPopNegLogLoss,
      `Expected full-pop LogLoss Full (${fullMvp.fullPopNegLogLoss.toFixed(4)}) < B (${baselineB.fullPopNegLogLoss.toFixed(4)}) < A (${baselineA.fullPopNegLogLoss.toFixed(4)})`
    );
  });

  it("rebuilds a 1,000-expense model within a generous non-flaky CI sanity ceiling (< 200 ms)", () => {
    const corpus: Expense[] = [];
    for (let i = 0; i < 1000; i += 1) {
      corpus.push(
        makeExpense({
          id: `perf-${i}`,
          date: "2026-10-01",
          category: EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length],
          description: `Merchant ${i % 120} item ${i % 40} coffee bill`,
        })
      );
    }

    const start = performance.now();
    const model = trainCategorizer(corpus, { referenceDate: "2026-10-15" });
    const elapsedMs = performance.now() - start;
    assert.equal(model.eligibleExpenseCount, 1000);
    assert.ok(
      elapsedMs < 200,
      `1,000-expense rebuild exceeded generous CI guard: ${elapsedMs.toFixed(2)}ms`
    );
  });
});

describe("Preference Storage Resilience & Cross-Tab Parsing (FR-12, AC-10)", () => {
  it("handles SSR, QuotaExceededError, and StorageEvent semantics safely", async () => {
    const {
      readSmartCategorizationPreference,
      writeSmartCategorizationPreference,
      resolvePreferenceFromStorageEvent,
      SMART_CATEGORIZATION_STORAGE_KEY,
    } = await import("@/hooks/useCategorizer");

    // SSR (window undefined in Node)
    assert.equal(readSmartCategorizationPreference(), true);
    assert.doesNotThrow(() => writeSmartCategorizationPreference(false));

    // Mock window.localStorage with throwing setItem (QuotaExceededError)
    const originalWindow = globalThis.window;
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            if (v === "throw") throw new Error("QuotaExceededError");
            store.set(k, v);
          },
        },
      },
    });

    try {
      assert.equal(readSmartCategorizationPreference(), true);
      writeSmartCategorizationPreference(false);
      assert.equal(store.get(SMART_CATEGORIZATION_STORAGE_KEY), "false");
      assert.equal(readSmartCategorizationPreference(), false);

      // Simulate QuotaExceededError on setItem
      (globalThis.window as unknown as { localStorage: { setItem: () => void } }).localStorage.setItem =
        () => {
          throw new Error("QuotaExceededError");
        };
      assert.doesNotThrow(() => writeSmartCategorizationPreference(true));

      // StorageEvent sync semantics (matching key, key === null clear, unrelated key)
      assert.equal(
        resolvePreferenceFromStorageEvent({
          key: SMART_CATEGORIZATION_STORAGE_KEY,
          newValue: "false",
        }),
        false
      );
      assert.equal(
        resolvePreferenceFromStorageEvent({
          key: SMART_CATEGORIZATION_STORAGE_KEY,
          newValue: "true",
        }),
        true
      );
      assert.equal(
        resolvePreferenceFromStorageEvent({
          key: null,
          newValue: null,
        }),
        true
      );
      assert.equal(
        resolvePreferenceFromStorageEvent({
          key: "unrelated-key",
          newValue: "false",
        }),
        null
      );
    } finally {
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: originalWindow,
      });
    }
  });

  it("skips model training lazily when inactive or disabled and builds only when active and enabled (IR-03)", async () => {
    const { computeLazyCategorizerModel } = await import(
      "@/hooks/useCategorizer"
    );
    const expenses = [
      makeExpense({ id: "lazy-1", category: "Food", description: "Joe's Bagels" }),
    ];

    let trainCalls = 0;
    const spyTrainer: typeof trainCategorizer = (list, opts) => {
      trainCalls += 1;
      return trainCategorizer(list, opts);
    };

    // Modal closed -> 0 training calls
    assert.equal(
      computeLazyCategorizerModel(expenses, false, true, "2026-10-15", spyTrainer),
      null
    );
    assert.equal(trainCalls, 0);

    // Feature disabled -> 0 training calls even when modal open
    assert.equal(
      computeLazyCategorizerModel(expenses, true, false, "2026-10-15", spyTrainer),
      null
    );
    assert.equal(trainCalls, 0);

    // Active and enabled -> trains exactly once
    const model = computeLazyCategorizerModel(
      expenses,
      true,
      true,
      "2026-10-15",
      spyTrainer
    );
    assert.equal(trainCalls, 1);
    assert.ok(model !== null);
    assert.equal(model.eligibleExpenseCount, 1);
  });

  it("enforces suggest-only visibility, dismiss/re-trigger rules, and stale-debounce suppression (IR-03, IR-04)", async () => {
    const { resolveVisibleSuggestion } = await import("@/hooks/useCategorizer");

    const billsSuggestion = {
      category: "Bills" as const,
      source: "prior" as const,
      reason: 'Based on "electricity", "bill"',
      matchedTokens: ["electricity", "bill"],
    };

    // Fresh suggestion shown in Add mode even before user selects category
    assert.deepEqual(
      resolveVisibleSuggestion({
        enabled: true,
        currentDescription: "Electricity bill",
        selectedCategory: "Food",
        userHasSelectedCategory: false,
        suggestionState: {
          forDescription: "Electricity bill",
          suggestion: billsSuggestion,
        },
        dismissedState: null,
      }),
      billsSuggestion
    );

    // IR-04: Stale suggestion from previous description suppressed during debounce window
    assert.equal(
      resolveVisibleSuggestion({
        enabled: true,
        currentDescription: "Uber airport ride",
        selectedCategory: "Food",
        userHasSelectedCategory: false,
        suggestionState: {
          forDescription: "Electricity bill",
          suggestion: billsSuggestion,
        },
        dismissedState: null,
      }),
      null
    );

    // Suppressed when user already selected the same category (or in Edit mode)
    assert.equal(
      resolveVisibleSuggestion({
        enabled: true,
        currentDescription: "Electricity bill",
        selectedCategory: "Bills",
        userHasSelectedCategory: true,
        suggestionState: {
          forDescription: "Electricity bill",
          suggestion: billsSuggestion,
        },
        dismissedState: null,
      }),
      null
    );

    // Suppressed when dismissed for the same category and normalized description
    assert.equal(
      resolveVisibleSuggestion({
        enabled: true,
        currentDescription: "  Electricity bill  ",
        selectedCategory: "Food",
        userHasSelectedCategory: false,
        suggestionState: {
          forDescription: "  Electricity bill  ",
          suggestion: billsSuggestion,
        },
        dismissedState: {
          category: "Bills",
          normalizedDesc: "electricity bill",
        },
      }),
      null
    );

    // Re-triggers once description is materially edited
    assert.deepEqual(
      resolveVisibleSuggestion({
        enabled: true,
        currentDescription: "Electricity bill March",
        selectedCategory: "Food",
        userHasSelectedCategory: false,
        suggestionState: {
          forDescription: "Electricity bill March",
          suggestion: billsSuggestion,
        },
        dismissedState: {
          category: "Bills",
          normalizedDesc: "electricity bill",
        },
      }),
      billsSuggestion
    );

    // Suppressed immediately when feature is disabled
    assert.equal(
      resolveVisibleSuggestion({
        enabled: false,
        currentDescription: "Electricity bill",
        selectedCategory: "Food",
        userHasSelectedCategory: false,
        suggestionState: {
          forDescription: "Electricity bill",
          suggestion: billsSuggestion,
        },
        dismissedState: null,
      }),
      null
    );
  });
});
