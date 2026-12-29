# Smart Expense Categorization Reference

LedgerFlow's Smart Expense Categorization (`04-ml-expense-categorization`) is a zero-dependency, 100% client-side, suggest-only categorization assistant derived lazily from current eligible `Expense[]` records.

---

## Architecture & Module Layout

| Module | Role |
| :--- | :--- |
| [`src/types/categorization.ts`](../../src/types/categorization.ts) | Public contracts (`CategorizationInput`, `CategorySuggestion`, `TrainCategorizerOptions`, `CategorizerModel`, `CategoryScoreBreakdown`) |
| [`src/lib/categorization/tokenizer.ts`](../../src/lib/categorization/tokenizer.ts) | 500-char cap, NFKD diacritic stripping, apostrophe contraction, `#\d+` / trailing-digit stripping, `phraseKey`, ASCII plural normalization, curated 2-word phrases, ES6 `Map`/`Set` safety |
| [`src/lib/categorization/priors.ts`](../../src/lib/categorization/priors.ts) | Compile-checked `Record<ExpenseCategory, readonly PriorTerm[]>` cold-start lexical priors balanced across all 6 categories |
| [`src/lib/categorization/model.ts`](../../src/lib/categorization/model.ts) | Pure deterministic `trainCategorizer`, `predictCategory`, `scoreCategories`, `isUneditedSampleExpense`, and `computeRecencyWeight` |
| [`src/lib/categorization/index.ts`](../../src/lib/categorization/index.ts) | Production-only barrel exports (no evaluation fixtures or benchmarks) |
| [`src/hooks/useCategorizer.ts`](../../src/hooks/useCategorizer.ts) | Lazy memoized model (built only when `isFormOpen && enabled`), midnight `referenceDate` refresh, and optional `< 10` byte `localStorage` toggle with cross-tab `StorageEvent` sync |
| [`src/components/CategorySuggestionChip.tsx`](../../src/components/CategorySuggestionChip.tsx) | Reserved `36 px` fixed-height suggest-only chip with qualitative reasons (no `%` numbers), Apply/Dismiss controls, and deduplicated `aria-live="polite"` announcer |

---

## 2-Tier Classification Model

1. **Eligibility & Recency**:
   - Excludes invalid categories, blank descriptions, and unedited sample data (`id.startsWith("sample-") && createdAt === updatedAt`). Sample rows edited by the user (`updatedAt !== createdAt`) graduate into personal history.
   - Retains up to `2,000` most recent expenses sorted deterministically (`date DESC, updatedAt DESC, id ASC`).
   - Recency weight: $w(e) = \max(0.35, 0.5^{\max(0, \text{ageDays}) / 180}) \in [0.35, 1.0]$ against an explicit `referenceDate` validated via `isValidIsoCalendarDate()`.
2. **Tier 1 — Exact Normalized Phrase Memory (Short-Circuit)**:
   - When `phraseKey` matches user history with `dominance >= 0.75` and `w1 > w2`, returns `source: "memory"` immediately without double-counting into Tier 2.
   - When `dominance < 0.75` and `totalCount >= 2` (conflicting bare merchant such as `"Venmo"` or `"Target"`), abstains (`null`). Richer phrases like `"Target groceries"` have distinct `phraseKey`s and fall through to Tier 2.
3. **Tier 2 — Unified Multinomial Naive Bayes with Dirichlet Background Smoothing**:
   - Folds cold-start lexicon terms into the token count table as Dirichlet pseudo-counts ($\lambda_{\text{prior}} = 1.0$).
   - User-only vocabulary capped at `4,000` tokens (priors never pruned), recomputing exact totals after pruning.
   - Zhai & Lafferty smoothing ($\mu = 20.0$): $P(t \mid c) = (\text{effectiveCount}(t, c) + \mu P_{bg}(t)) / (\text{totalEffective}(c) + \mu)$ with strict OOV token skipping, preventing Laplace denominator inversion for unique tokens under extreme class skew.
   - Damped class prior ($\gamma = 0.35$, $\alpha_c = 2.0$), margin gate (`MIN_LOG_ODDS_MARGIN = 0.70` nats), and lexical-support guard (requires at least one token with $\text{adv}(t) > 0$ and $\sum \text{adv}(t) > 0$).

---

## Exact Unlearning & Privacy

- Zero model weights and zero ML feedback logs are persisted to `localStorage`.
- Deleting, editing, clearing all expenses, or loading sample data replaces `expenses` in `useExpenses`, invalidating the lazy memo in `useCategorizer` and immediately removing all influence of deleted records.
- Only one optional `< 10` byte preference (`expense-tracker:v1:smart-categorization-enabled`) is written using best-effort `try/catch`.

---

## Verified Disjoint Evaluation & Latency (`npm run bench:categorization`)

Evaluated chronologically (prequential test-then-train) across strictly disjoint `tests/fixtures/categorization-dev.ts` (`132` items) and frozen `tests/fixtures/categorization-holdout.ts` (`192` items, `186` non-abstain + conflicting bare merchant probes). Full-population Brier score (`fullBrier`, range `[0, 2]`) and negative log-loss (`fullLogLoss`) are evaluated over all `186` identical holdout items across every mode (using Tier 2 softmax probabilities when present, smoothed Tier 1 phrase-memory probabilities on Tier 1 hits, and uniform `1/6` on zero-evidence abstentions); Tier-2-only subset counts (`tier2N`) are also reported separately for transparency.

| Split | Mode | Coverage (Mature) | Selective Precision (Mature) | Mature Macro-F1 | Personal Acc | Partial-Overlap Acc | Full-Pop Brier (`N=186`) | Full-Pop Log-Loss (`N=186`) | Tier-2 Only (`tier2N`: Brier / Log-Loss) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Frozen Holdout | Prior Only (Baseline A) | 41.4% (33.3%) | 98.7% (96.9%) | 0.482 | 19.3% | 3.5% | 0.5079 | 1.1226 | `78`: 0.0573 / 0.1962 |
| Frozen Holdout | Prior + Memory (Baseline B) | 63.4% (62.5%) | 99.2% (98.3%) | 0.755 | 49.6% | 3.5% | 0.4370 | 0.9637 | `60`: 0.0594 / 0.1864 |
| Frozen Holdout | **Full MVP (Tier 1 + Tier 2)** | **90.3% (95.8%)** | **99.4% (100.0%)** | **0.977** | **87.4%** | **93.0%** | **0.2064** | **0.4769** | `115`: 0.0566 / 0.1669 |

> **Benchmark Caveat**: The frozen holdout corpus is a clean, single-author synthetic benchmark (and several realistic custom business names naturally include generic domain words such as `"Bakery"` or `"Transit"`). Reported metrics verify clear learning gains over simpler baselines rather than live production accuracy guarantees.

- **Latency (`1,000` expenses)**: `predictCategory` p50 `0.004 ms` / p95 `0.016 ms`; `trainCategorizer(1,000)` p50 `8.915 ms` / p95 `14.396 ms` (lazy on modal open only).

---

## Known & Deferred MVP Limitations

- **Unspaced CJK & Kana Voicing Marks (`IR-07`, deferred)**: Unspaced CJK operates at phrase level rather than segmented word level. Per `FR-02`, `.normalize("NFKD")` followed by `\p{M}+` stripping removes Japanese Katakana/Hiragana voicing marks (`U+3099`/`U+309A`), which matches consistently across train and predict for the same phrase but can collapse distinct kana words differing only by dakuten/handakuten (e.g., `"バス"` vs. `"パス"`). Deferred until CJK language support is prioritized.
- **Typed `Expense` ID Contract (`IR-07`, deferred)**: `isUneditedSampleExpense` assumes validated string `expense.id` values as guaranteed by TypeScript and `src/lib/storage.ts` normalization (no defensive runtime guard for untyped JS callers).
- **Overnight Midnight Rollover Double-Rebuild (`IR-06`, deferred)**: If a browser tab remains open past midnight, opening `ExpenseFormModal` for the first time on the new day builds once with yesterday's `referenceDate` and immediately rebuilds once in `useEffect` with today's date (`~9 ms` once per overnight session; zero correctness impact).
- **Typos & Conflicting Bare Merchants**: Unseen misspellings abstain until entered once (character n-grams deferred); bare conflicting merchants (`"Venmo"`, `"Target"`) intentionally abstain without clarifying words.
