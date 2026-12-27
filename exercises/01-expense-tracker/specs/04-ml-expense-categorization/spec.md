# Feature Specification: Smart Expense Categorization (MVP)

- **Feature ID**: `04-ml-expense-categorization`
- **Revision**: `1.0`
- **Status**: `Approved` (2026-12-27)
- **Governing Contracts**: [`../contracts.md`](../contracts.md), [`./contracts.md`](./contracts.md)

---

## 1. Objectives & Problem Statement

Recording daily expenses in LedgerFlow currently requires users to select a category (`ExpenseFormModal.tsx`) **above** entering a description, with `values.category` defaulting to `"Food"` and no assistance from prior transaction history or common spending vocabulary.

This feature introduces a **zero-dependency, 100% client-side, suggest-only categorization assistant** derived exclusively from current eligible `Expense[]` records. It reorders the form naturally (`[Amount & Date] -> [Description] -> [Category]`) and provides deterministic, explainable, 1-click category suggestions with immediate cold-start utility, 1-shot personal merchant recall, smooth personalization, and mathematically exact unlearning on deletion or reset.

---

## 2. Scope & Explicit Non-Goals

### In Scope (Approved MVP)
1. Pure TypeScript 2-tier categorization engine under `src/lib/categorization/`:
   - **Tier 1**: Exact normalized personal phrase memory (short-circuit when `dominance >= 0.75`, conflict-guarded abstention on ambiguous history).
   - **Tier 2**: Unified Multinomial Naive Bayes folding a compile-checked 6-category cold-start lexicon as Dirichlet pseudo-counts, using Zhai & Lafferty Dirichlet background smoothing, strict OOV token skipping, and damped class priors.
2. Lazy React hook (`src/hooks/useCategorizer.ts`) active only when `ExpenseFormModal` is open and enabled, plus one optional `< 10` byte boolean `localStorage` preference (`expense-tracker:v1:smart-categorization-enabled`).
3. Reordered `ExpenseFormModal.tsx` (`[Amount & Date] -> [Description] -> [Category]`) with a compact, zero-shift, suggest-only `CategorySuggestionChip.tsx` (1-click Apply, Dismiss, qualitative plain-language token reason, deduplicated `aria-live="polite"`).
4. Single compact footer toggle (`Smart suggestions: On/Off`) in `src/app/page.tsx`.
5. Disjoint development (`tests/fixtures/categorization-dev.ts`) and frozen held-out (`tests/fixtures/categorization-holdout.ts`) evaluation datasets under `tests/`, prequential ablation tests, unit/security/unlearning tests, and cross-module integration tests.
6. Updates to affected user and developer documentation (`README.md`, `docs/dev/architecture.md`, `docs/dev/data-model-and-storage.md`, `docs/user/managing-expenses.md`, and concise smart categorization docs).

### Explicit Non-Goals (Deferred Post-MVP — Do NOT Implement)
| Deferred Item | Evidence Gate Required for Future Re-Introduction |
| :--- | :--- |
| Auto-select on high confidence + Undo + safety throttle | Only after suggest-only MVP proves reliable, paired with an opt-in setting and an unselected initial category (`""`) so `"Food"` Undo is never a no-op. |
| Persistent `ml-feedback` ring buffer, 6×6 confusion matrix, & FNV-1a demotions | Only if user-facing accuracy analytics is explicitly requested, with strict `expenseId` deletion/sample-reload cascades and zero irrevocable aggregates. |
| Character 3-grams, USD amount buckets, & temporal features (`weekend`/`month_boundary`) | Only if controlled ablation on a frozen held-out benchmark shows `>= +2 pp` Macro-F1 gain without false-positive regressions (e.g., `"office"`/`"coffee"`). |
| `CategorizerSettingsModal` & Local Model Health Card | Only after `useModalAccessibility` implements modal-stack management (or top-level-only mount) and `>= 3` real settings exist. |
| Raw numeric `%` confidence badges in UI | Only after empirical calibration curves on diverse held-out datasets verify probability calibration across `N`. |
| Unspaced CJK word segmentation / WASM neural embeddings / cloud LLM calls | Only if multilingual CJK support or bulk bank-statement import becomes a prioritized product requirement. |

---

## 3. Functional Requirements (`FR-01` – `FR-12`)

### FR-01 — Training Eligibility, Window Cap, & Bounded Recency Weighting
- `trainCategorizer(expenses, options)` MUST accept `expenses: readonly Expense[]` and `options: TrainCategorizerOptions` (`{ referenceDate: string; maxTrainingExpenses?: number }`, default `maxTrainingExpenses = 2000`) and MUST NEVER mutate `expenses`.
- Exclude an expense `e` from training if ANY of the following hold:
  1. `!EXPENSE_CATEGORIES.includes(e.category)`
  2. `e.description.trim().length === 0`
  3. `isUneditedSampleExpense(e) === true`, defined as `e.id.startsWith("sample-") && e.createdAt === e.updatedAt`.
     - Unedited demo seed data (`createSampleExpenses()`) MUST NOT contaminate personal learning.
     - Sample rows explicitly edited by the user (`updatedAt !== createdAt` via `useExpenses.updateExpense`) graduate to real user history and MUST be included.
- **Deterministic Window Cap**: If `eligible.length > maxTrainingExpenses` (and `maxTrainingExpenses > 0`), sort a shallow copy by `date DESC, updatedAt DESC, id ASC` and retain only the first `maxTrainingExpenses` records. (If `maxTrainingExpenses <= 0`, retain 0 user records and operate on cold-start priors.)
- **Bounded Deterministic Recency Weight**:
  - Validate both `options.referenceDate` and `e.date` via `isValidIsoCalendarDate()` (`src/lib/dates.ts`, covering `1900..2100`). If either is invalid, set `ageDays = 0` (never throw).
  - Compute UTC whole-day difference:
    `rawAgeDays = (utcMidnightMs(referenceDate) - utcMidnightMs(e.date)) / 86_400_000`
  - Clamp negative ages (future-dated expenses up to year `2100`):
    `ageDays = Math.max(0, rawAgeDays)`
  - Compute recency weight (180-day half-life, 0.35 floor for annual bills):
    `w(e) = Math.max(0.35, Math.pow(0.5, ageDays / 180))`
  - `w(e)` MUST be finite and strictly bounded in `[0.35, 1.0]`.

### FR-02 — Text Normalization, Phrase Key, & Tokenization (`tokenizer.ts`)
Given a raw description string:
1. **Length Cap**: Slice to the first `500` characters before normalization or regex processing.
2. **Unicode & Apostrophe Normalization**:
   ```ts
   s = raw.slice(0, 500)
          .normalize("NFKD")
          .replace(/\p{M}+/gu, "")
          .toLowerCase()
          .replace(/([\p{L}\p{N}])['’]([\p{L}\p{N}])/gu, "$1$2")
   ```
3. **Reference Tag Stripping**: Strip explicit trailing reference tags matching `#\d+` (e.g., `"#412"`).
4. **Raw Token Extraction**: Replace characters outside `[\p{L}\p{N}]` with spaces and split on whitespace into raw alphanumeric tokens.
5. **Phrase Key (`phraseKey`, for Tier 1)**:
   - Repeatedly drop trailing pure-digit tokens (`/^\p{N}+$/u`) ONLY while at least one earlier token contains a Unicode letter (`/\p{L}/u`). This normalizes `"Trader Joe's #412"` -> `"trader joes"` and `"Starbucks 0492"` -> `"starbucks"` while preserving numeric-leading brands (`"7-Eleven"` -> `"7 eleven"`, `"24 Hour Fitness"` -> `"24 hour fitness"`).
   - Join remaining tokens with a single space.
   - `phraseKey` is valid iff `phraseKey.length >= 2` AND `/\p{L}/u.test(phraseKey)`; otherwise `phraseKey = ""`.
6. **Word Tokens (`tokens`, for Tier 2)**:
   - Discard tokens with `length < 2`, pure-digit tokens (`/^\p{N}+$/u`), and the English function-word stoplist:
     `{"the", "and", "for", "at", "to", "with", "from", "of", "in", "on", "my", "an", "by", "or", "as", "is", "it", "be", "this", "that"}`.
   - Apply deterministic English plural normalization (ASCII `a-z` tokens only):
     - `len >= 5 && endsWith("ies")` -> replace trailing `"ies"` with `"y"` (e.g., `"groceries"` -> `"grocery"`, `"utilities"` -> `"utility"`), preserving readable display forms for UI reasons (`VN-3`: avoid displaying awkward stems such as `"movy"`/`"cooky"` by tracking a clean display label per emitted token or handling common `-ie` nouns cleanly).
     - `len >= 5 && endsWith("ches" | "shes" | "xes" | "zes")` -> drop `"es"`.
     - `len >= 4 && endsWith("s") && !endsWith("ss" | "us" | "is")` -> drop `"s"` (preserves `"gas"`, `"bus"`, `"gym"`, `"class"`).
   - **Curated Multi-Word Lexicon Phrases**: Check adjacent normalized word pairs against the compiled `Set<string>` of curated 2-word phrases from `priors.ts` (whose component words MUST be normalized through this exact same per-word pipeline, e.g. `"trader joes"` -> `"trader_joe"`, `"whole foods"` -> `"whole_food"`, `"gas station"` -> `"gas_station"`, `"phone bill"` -> `"phone_bill"`, `"coffee shop"` -> `"coffee_shop"` — `VN-3`), emitting matched phrase tokens alongside unigrams. Do NOT generate open-ended user bigrams or character n-grams.
   - **Binary Deduplication**: Deduplicate emitted tokens per description into a `Set<string>` (preserving deterministic first-seen clean display text per token for explanations).

### FR-03 — Tier 1: Exact Normalized Phrase Memory (Short-Circuit)
- **Training**: For each eligible expense `e` with non-empty `phraseKey`:
  - Accumulate `phraseWeights.get(phraseKey)[e.category] += w(e)`.
  - Accumulate `phraseCounts.get(phraseKey)[e.category] += 1` and `phraseTotalCount.get(phraseKey) += 1`.
  - Select the latest display snippet deterministically by comparing `(e.date DESC, e.updatedAt DESC, e.id ASC)` (`VN-3`, never relying on input array order), trimmed, control characters stripped, capped to `<= 32` characters.
- **Inference (evaluated FIRST in `predictCategory`)**:
  - If `phraseKey` is non-empty and exists in `phraseWeights`:
    - Compute `W_p = sum_c phraseWeights[phraseKey][c]`, top-1 category `c1` (`w1`), and runner-up `c2` (`w2`), tie-breaking deterministically by `EXPENSE_CATEGORIES` index.
    - Compute `dominance = W_p > 0 ? w1 / W_p : 0`.
    - **Case A (Clear Personal Match)**: If `dominance >= 0.75 && w1 > w2`:
      - Short-circuit immediately and return `{ category: c1, source: "memory", reason }` WITHOUT scoring Tier 2 (zero double-counting).
      - Reason format:
        - `phraseCounts[phraseKey][c1] === 1`: ``Matches past "${snippet}"``
        - `phraseCounts[phraseKey][c1] >= 2`: ``Matches past "${snippet}" expenses``
    - **Case B (Conflicting Personal History)**: If `dominance < 0.75 && phraseTotalCount[phraseKey] >= 2`:
      - Immediately abstain (return `null`) for this exact conflicting phrase (e.g., bare `"Venmo"` or `"Target"` logged across multiple categories). Richer inputs such as `"Target groceries"` produce a distinct `phraseKey` (`"target groceries"`) and naturally proceed to Tier 2 without any Tier 1 memory boost.

### FR-04 — Tier 2: Cold-Start Priors & Unified Parameter Table (`priors.ts`, `model.ts`)
- **Compile-Checked Cold-Start Lexicon (`priors.ts`)**:
  - Export `COLD_START_PRIORS: Record<ExpenseCategory, readonly PriorTerm[]>` where `PriorTerm = { term: string; weight: number }` with `weight ∈ [1.0, 2.5]`.
  - Every `term` (single-word or curated 2-word phrase) MUST pass through the exact same normalization pipeline in `FR-02` (`VN-3`).
  - Every category in `EXPENSE_CATEGORIES` MUST have balanced, non-zero baseline prior mass (`totalPrior(c) > 0`).
- **Unified Dirichlet Pseudo-Count Table**:
  - Let `lambda_prior = 1.0` (tunable on dev split only, locked before holdout).
  - Vocabulary `V = V_prior ∪ V_user`, stored exclusively in ES6 `Map`/`Set`.
  - **User Vocabulary Cap & Deterministic Pruning**: If `|V_user| > MAX_USER_VOCAB` (`4,000`), prune ONLY user-only tokens (`t ∈ V_user \ V_prior`; NEVER prune `V_prior`) by lowest total weighted frequency across categories, tie-breaking equal totals deterministically by token code-unit order (`a < b ? -1 : a > b ? 1 : 0` — `VN-3`), and recompute `totalUser(c)` from retained tokens so totals remain exact.
  - For each `c ∈ EXPENSE_CATEGORIES` and `t ∈ V`:
    - `effectiveCount(t, c) = lambda_prior * priorWeight(t, c) + userWeight(t, c)`
    - `totalEffective(c) = sum_{t ∈ V} effectiveCount(t, c)`
  - `totalGlobal = sum_{c ∈ EXPENSE_CATEGORIES} totalEffective(c)`
  - `P_bg(t) = (sum_{c ∈ EXPENSE_CATEGORIES} effectiveCount(t, c)) / totalGlobal`

### FR-05 — Tier 2: Zhai & Lafferty Smoothing, Damped Prior, Abstention, & Lexical Support Guard
- **Dirichlet Background Smoothing (Zhai & Lafferty)**:
  - Let `mu = 20.0` (tunable on dev split only, locked before holdout).
  - For every known token `t ∈ V` and category `c`:
    ```text
    P(t | c) = (effectiveCount(t, c) + mu * P_bg(t)) / (totalEffective(c) + mu)
    ll(t, c) = Math.log(P(t | c))
    ```
  - **OOV Skipping**: Any input token `t ∉ V` MUST be skipped (contributes `0` to all categories).
  - **Class-Imbalance Invariant (`VN-2`)**: For any token `t` unique to class `c` (`effectiveCount(t, c) = k > 0` and `0` in all other classes `c' ≠ c`), `P(t | c) > P(t | c')` holds unconditionally for all `totalEffective(c), totalEffective(c'), mu > 0`, including 95/5 class skew.
- **Sublinear Damped Class Prior**:
  - Let `C = EXPENSE_CATEGORIES.length` (no hardcoded `6`), `gamma = 0.35`, `alpha_c = 2.0`.
  - Let `W_user(c) = sum_{eligible e with e.category === c} w(e)` and `W_total = sum_c W_user(c)`.
  - `logPrior(c) = gamma * Math.log((W_user(c) + alpha_c) / (W_total + C * alpha_c))`
  - At `N_user = 0`, `logPrior(c)` is strictly uniform across all categories.
- **Scoring, Margin Gate, & Lexical Support Guard (`VN-1`)**:
  1. Compute `T_known(x) = { t ∈ T(x) | t ∈ V }`.
  2. If `T_known(x).size === 0` -> **ABSTAIN** (`return null`).
  3. For each `c ∈ EXPENSE_CATEGORIES`:
     `S(c | x) = logPrior(c) + sum_{t ∈ T_known(x)} ll(t, c)`
  4. Rank categories by `S(c | x)` descending, tie-breaking deterministically by `EXPENSE_CATEGORIES` index. Let `c1` be top-1 and `c2` be top-2.
  5. Compute `margin = S(c1 | x) - S(c2 | x)` (in nats).
  6. **Margin Abstention Gate**: If `!Number.isFinite(margin) || margin < MIN_LOG_ODDS_MARGIN` (initial default `0.70` nats, tuned on dev split only and locked before holdout) -> **ABSTAIN** (`return null`). Exact ties (`margin === 0`) always abstain.
  7. **Lexical Support Guard (`VN-1`)**: Compute `adv(t) = ll(t, c1) - ll(t, c2)` for each `t ∈ T_known(x)` and `lexicalAdv = sum_{t ∈ T_known(x)} adv(t)`. If NO token has `adv(t) > 0` OR `lexicalAdv <= 0` -> **ABSTAIN** (`return null`). This prevents extreme class-prior skew from emitting a prediction unsupported by the text and guarantees every suggestion has a valid token-based reason (`AC-7`).
  8. **Source & Plain-Language Explanation**:
     - Select top 1–2 tokens with `adv(t) > 0`, ordered by `adv(t)` descending (tie-broken by token string ascending).
     - `source`: `"prior"` if no token in `T_known(x)` appears in `V_user`; `"learned"` if all supporting tokens (`adv(t) > 0`) appear in `V_user`; otherwise `"hybrid"`.
     - Format display labels cleanly (strip control characters, replace `_` with space, cap `<= 24` chars, prefer readable display form over raw stem per `VN-3`): e.g., ``Based on "internet", "bill"``.
     - NEVER expose raw numeric `%` confidence percentages in the UI.

### FR-06 — Model Lifecycle, Lazy Rebuild, & Exact Unlearning
- Because ZERO model weights and ZERO feedback logs are persisted, `Expense[]` is the sole source of truth:
  - **Initial page mount / SSR**: Model is NOT built (lazy).
  - **Modal open (`isFormOpen && enabled`)**: Refresh `referenceDate = getTodayLocalISO()` upon opening (`VN-4`) and build/memoize `CategorizerModel` from current `expenses`, reusing it while the modal stays open.
  - **Create / Edit / Delete / Clear All / Load Sample / Cross-tab sync**: `useExpenses` replaces `expenses` with a new array reference (failed mutations do not), invalidating memoization automatically.
  - **Exact Unlearning**: Deleting a single expense, clearing all expenses, or loading sample data immediately removes all influence of removed records on the next prediction, with zero residual feedback keys.
  - **Disabled (`enabled === false`)**: Skip model build and inference completely; return `null` for all predictions; leave existing expenses untouched.

### FR-07 — Natural Form Field Order (`ExpenseFormModal.tsx`)
- Reorder fields in `src/components/ExpenseFormModal.tsx` from `[Amount & Date] -> [Category] -> [Description]` to `[Amount & Date] -> [Description] -> [Category]`.
- Preserve 100% of existing field IDs (`expense-amount`, `expense-date`, `expense-description`), labels, validation rules, error messages, default category (`"Food"` in Add mode), and `onSubmit` payload.

### FR-08 — Strict Suggest-Only Interaction & Debounced Inference
- Typing or editing Description MUST NEVER auto-mutate `values.category` in Add or Edit mode.
- When `categorizationEnabled` is truthy and `suggestCategory` is provided, debounce calls to `suggestCategory(values.description)` by `150 ms` whenever `values.description.trim().length >= 2`; clear suggestion immediately when trimmed length `< 2` or categorization is disabled.
- Track `userHasSelectedCategory`:
  - Initialize `false` in Add mode and `true` in Edit mode (reset whenever `isOpen` or `editingExpense` changes).
  - Set `true` when the user manually clicks any Category button or clicks `Apply`.
  - If `suggestion.category === values.category && userHasSelectedCategory`, suppress the chip to avoid noise.
  - Clicking **Apply** updates `values.category` to `suggestion.category`, sets `userHasSelectedCategory = true`, and hides the chip.
  - Clicking **Dismiss** hides the chip until either the suggested category changes or the description is materially edited (normalized description changes).

### FR-09 — Zero Layout Shift Inline Suggestion Chip (`CategorySuggestionChip.tsx`)
- Render `CategorySuggestionChip` inside a **reserved fixed-height row directly below the Category button grid** (`VN-4`) so the 6 Category buttons NEVER shift vertically when suggestions appear, update, or disappear on either desktop or narrow mobile viewports (`320–375 px`).
- Single compact qualitative layout (no `%` numbers), reusing `CATEGORY_STYLES` and Lucide icons:
  - `[Sparkles] Suggested: <Category> — <Reason>  [Apply] [×]`

### FR-10 — Uncluttered Global Toggle Without Nested Modals (`page.tsx`)
- Do NOT create `CategorizerSettingsModal` or mount any nested dialog inside `ExpenseFormModal`.
- Add a single compact, accessible toggle button (`Smart suggestions: On` / `Smart suggestions: Off`, with `aria-pressed={enabled}`) in the footer bar of `src/app/page.tsx` alongside `Load sample data` and `Clear all data`.
- Apply `flex-wrap justify-center` to the footer button group (`VN-4`) so all three footer actions fit cleanly on narrow mobile screens.

### FR-11 — Accessibility (`CategorySuggestionChip.tsx`, `ExpenseFormModal.tsx`, `page.tsx`)
- Use native `<button type="button">` elements with explicit `aria-label`s (e.g., `Apply suggested category <Category>`, `Dismiss category suggestion`) and visible Tailwind focus rings.
- Render a polite screen-reader live region (`aria-live="polite"`, `sr-only`) that announces ONLY when the suggested category transitions to a new non-null category (never per keystroke).
- Leave `src/hooks/useModalAccessibility.ts` 100% untouched; `Escape` closes `ExpenseFormModal` cleanly and `Tab`/`Shift+Tab` focus trapping remains intact.

### FR-12 — Optional Preference Persistence & Cross-Tab Sync (`useCategorizer.ts`)
- Persist the `enabled` boolean under optional `localStorage` key `"expense-tracker:v1:smart-categorization-enabled"` storing literal `"true"` or `"false"` (default `true` when absent/unreadable).
- Guard SSR (`typeof window === "undefined"`), wrap reads/writes in best-effort `try/catch` (never throwing or blocking Expense CRUD on `QuotaExceededError` or disabled storage), and listen to `window` `"storage"` events targeting that key or `event.key === null` (resetting to default `true` when `event.newValue === null`).

---

## 4. Non-Functional Requirements (`NFR-01` – `NFR-07`)

- **NFR-01 (Zero Network & Zero New Dependencies)**: 100% client-side execution; zero `fetch`/XHR calls; zero additions to `package.json` runtime `dependencies`.
- **NFR-02 (Security & Prototype-Pollution Safety)**: All token/phrase/count maps MUST use ES6 `Map` and `Set` exclusively (never plain objects keyed by user tokens, preventing `__proto__`, `constructor`, `toString` pollution). Input normalization MUST slice at `500` chars before regex execution (ReDoS protection). Displayed snippets/tokens MUST strip control characters and be length-capped (`<= 32` / `<= 24` chars).
- **NFR-03 (Determinism)**: Pure `trainCategorizer` and `predictCategory` MUST produce identical results for identical inputs regardless of system clock, timezone, or input array ordering.
- **NFR-04 (Lazy Performance & Bundle Discipline)**: Zero ML training cost on initial dashboard mount or while `ExpenseFormModal` is closed. All evaluation fixtures and benchmark runners MUST reside strictly under `tests/` (never `src/`). CI unit tests use only a generous non-flaky sanity guard (`< 200 ms` for 1,000-item rebuild); detailed latency (`< 2 ms` predict p95, `< 15 ms` rebuild) and bundle delta (`< 8 kB` gzipped) are measured and reported separately.
- **NFR-05 (Storage & Contract Compatibility)**: Zero changes to `"expense-tracker:v1:expenses"` schema, `Expense` type, `src/lib/storage.ts`, `src/lib/validation.ts`, `src/lib/analytics/*`, `src/lib/export/*`, `src/hooks/useExpenses.ts`, `src/hooks/useModalAccessibility.ts`, or `src/components/Header.tsx`.
- **NFR-06 (Evaluation Rigor & Anti-Leakage)**: Development tuning fixture (`tests/fixtures/categorization-dev.ts`) and frozen holdout fixture (`tests/fixtures/categorization-holdout.ts`) MUST be strictly disjoint (verified by automated test assertion) with mandatory Baseline A (prior-only) and Baseline B (prior + exact memory) prequential ablations.
- **NFR-07 (Governance & Workspace Hygiene)**: All changes developed strictly in the isolated `feature/ml-expense-categorization` worktree without modifying `main` or losing pre-existing uncommitted files in the main workspace (`VN-5`).

---

## 5. Error Handling & Edge Cases

| Scenario | Required Behavior |
| :--- | :--- |
| Empty `expenses` (`[]`) | Uniform `logPrior`, empty Tier 1, Tier 2 predicts via cold-start priors (`source: "prior"`). |
| Only unedited `sample-*` expenses | All excluded from user training -> identical to empty user history (pure cold-start). |
| Edited `sample-*` expense (`updatedAt !== createdAt`) | Included in user training (Tier 1 & Tier 2). |
| Invalid `referenceDate` or invalid `e.date` | Fallback `ageDays = 0` (`w = 1.0`); never throws or produces `NaN`. |
| Future-dated expense (e.g., `2100-12-31`) | `ageDays` clamped to `0` -> `w = 1.0` (never explodes `> 1.0`). |
| Empty, `< 2` char, numeric-only (`"12345"`), punctuation-only (`"!!!"`) | Empty `phraseKey` and empty tokens -> returns `null`. |
| Unseen gibberish (`"xqzv blorpt"`) | `T_known` empty -> returns `null`. |
| Prototype-pollution keys (`"__proto__ constructor toString"`) | Safely handled in ES6 `Map`/`Set` without error or prototype mutation. |
| Adversarial 10,000-char string | Sliced to 500 chars before regex -> bounded execution time. |
| Conflicting exact merchant (`"Venmo"` in Food & Other) | Tier 1 `dominance < 0.75 && totalCount >= 2` -> abstains (`null`). |
| Conflicting merchant + clarifying word (`"Target groceries"`) | Distinct `phraseKey`, falls through to Tier 2 -> suggests `Food`. |
| Exact Tier 2 tie or margin `< MIN_LOG_ODDS_MARGIN` | Abstains (`null`). |
| Extreme 95/5 skew with neutral/weak text (`adv(t) <= 0`) | Lexical support guard (`VN-1`) abstains (`null`). |
| `localStorage` throws `QuotaExceededError` or disabled | Preference read defaults to `true`; write fails silently without affecting Expense CRUD. |
| Unspaced CJK text (e.g., `"スーパー"`) | Known MVP limitation: operates at exact phrase / full-string token level (no word segmentation). |

---

## 6. Assumptions, Risks, & Known Limitations

- **Confirmed vs. Assumed**:
  - *Confirmed*: All codebase facts in `development_plan.txt` §1.1 (verified at `767eda8`, 81/81 tests passing).
  - *Assumed*: Users accumulate roughly `0–2,000` local expenses and repeat a meaningful share of merchants/terms; moving Description above Category improves entry flow.
- **Known Limitations**:
  - Unspaced CJK languages operate at phrase level rather than segmented word level.
  - Severe typos on unseen words (`"sturbucks"`) abstain until entered previously by the user (char n-grams deferred).
  - Bare multi-purpose merchants with mixed user history (`"Amazon"`, `"Target"`) intentionally abstain without clarifying words.
- **Remaining Risks**:
  - **Cold-start lexicon quality**: Over-broad or imbalanced prior keywords could lower holdout precision; mitigated by disjoint dev/holdout evaluation and balanced per-category prior mass.
  - **Fixed-height chip truncation on narrow viewports**: Very long merchant snippets could overflow a single line on 320px screens; mitigated by `<= 32` / `<= 24` char caps, CSS `truncate`, and responsive layout verification in runtime QA.
