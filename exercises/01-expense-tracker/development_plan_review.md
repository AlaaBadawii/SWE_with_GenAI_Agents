# Independent Engineering & ML Architecture Review: LedgerFlow Smart Categorization Plan

- **Target Plan**: `exercises/01-expense-tracker/development_plan.txt`
- **Target Project**: `exercises/01-expense-tracker` (LedgerFlow Personal Expense Tracker)
- **Governance Inspected**: Root `AGENTS.md`, `docs/engineering-workflow-and-sdd.md`, project docs (`docs/dev/architecture.md`, `docs/dev/data-model-and-storage.md`, `docs/user/managing-expenses.md`), and full relevant codebase
- **Review Roles**: Independent Senior Software Engineer & Senior Machine Learning Engineer
- **Code / Plan Modified**: None (review-only deliverable; `development_plan.txt` and application code untouched)
- **Final Verdict**: **NO-GO** (do not begin implementation until blocking mathematical, evaluation, privacy/unlearning, UX, and scope issues are resolved)

---

## 1. Executive Summary

The proposed plan makes several **genuinely strong foundational choices**:
1. Keeping ML 100% client-side with zero new runtime npm dependencies, zero backend infrastructure, and zero breaking changes to `Expense`, `src/lib/storage.ts`, `src/lib/analytics/`, or `src/lib/export/`.
2. Rejecting heavyweight client-side neural/WASM runtimes (Transformers.js/ONNX) and cloud LLM APIs as poor fits for a lightweight local-only 6-category ledger.
3. Identifying the real UX ordering problem in `ExpenseFormModal.tsx` (Category currently sits above Description) and recognizing the value of ES6 `Map` structures against prototype pollution, prequential (chronological) evaluation, and `sample-*` isolation.

However, **the plan should NOT be implemented as written**. Beneath its polished structure sit **three Critical blockers and five High blockers**:
- **Mathematical defects in the core classifier**: It linearly adds three scores living on incompatible, unnormalized scales (`S_prior`, `S_nb`, `S_mem`), leaves feature aggregation undefined (`mean_or_capped_sum`), introduces an OOV Laplace-smoothing bias that rewards empty categories at small `N`, double-counts expenses across Tier 2 and Tier 3, and contains an unclamped exponential recency formula (`0.5 ^ (ageDays / 180)`) that explodes on future-dated expenses (allowed up to year 2100).
- **Circular evaluation & data leakage**: It tunes cold-start priors, temperature `T`, and 12+ magic hyperparameters against the **same single ~200-item synthetic fixture** used as its CI release gate, with no held-out split and no ablation against simpler baselines.
- **Broken unlearning & privacy guarantees**: It promises exact, instant unlearning on expense deletion (`AC-10`, §4.2), yet leaves deleted expenses' events, lifetime 6x6 confusion-matrix counts, and unsalted 32-bit FNV-1a `merchantSignature` negative-demotion penalties inside `ml-feedback` (neither `handleConfirmDelete` nor `handleLoadSample` purges feedback).
- **Concrete codebase/UX breakages**: Opening `CategorizerSettingsModal` from inside `ExpenseFormModal` mounts two competing `useModalAccessibility` `window` listeners (`Escape` closes both modals, losing form edits; `Tab` traps collide). Default auto-selection creates confirmation-bias loops, makes `[Undo]` a no-op when `"Food"` (LedgerFlow's default category) is auto-selected, and inserts a variable-height banner above the Category grid that shifts click targets mid-typing.
- **Severe overengineering (violating `AGENTS.md` §2 KISS/YAGNI)**: Adding 13+ new files, 3 scoring tiers, 5 feature groups, 2 new `localStorage` keys, a 500-event telemetry ring buffer, a 6x6 confusion matrix, a self-healing safety throttle (which also contains a recovery deadlock), and a settings/health dashboard modal is disproportionate to a 6-class personal expense tracker.

A dramatically simpler **stateless-from-`Expense[]`, suggest-only MVP** delivers the vast majority of user value with exact unlearning, mathematically coherent scoring, zero modal-stacking bugs, and less than half the code surface.

---

## 2. Epistemic Audit: Verified Facts vs. Assumptions vs. Unvalidated Targets

| Category | Claim / Statement | Verification Status & Evidence |
| :--- | :--- | :--- |
| **Verified Fact** | Baseline is `main` at commit `767eda8`, Standard Feature Development (no `specs/` dir, no project-level `AGENTS.md`). | Confirmed via `git log -n 1`, directory inspection, and `docs/engineering-workflow-and-sdd.md:50`. |
| **Verified Fact** | Baseline health: 81/81 tests passing (26 core, 24 export, 24 analytics, 7 integration), `tsc --noEmit` clean, `next lint` clean. | Independently re-run in this review: `npm test` (81 pass, 0 fail), `npx tsc --noEmit --incremental false` (0 errors), `npm run lint` (0 warnings/errors). |
| **Verified Fact** | 4 runtime deps (`next`, `react`, `react-dom`, `lucide-react`), single `localStorage` key `"expense-tracker:v1:expenses"`, 6 closed categories (`EXPENSE_CATEGORIES`), `sample-*` ID prefix, `isValidIsoCalendarDate` in `src/lib/dates.ts`. | Confirmed in `package.json:17-22`, `src/lib/constants.ts:70,107`, `src/types/expense.ts:1-8`, `src/lib/dates.ts:23`. |
| **Verified Fact** | `ExpenseFormModal.tsx` places Category above Description and defaults `category: "Food"`; `useModalAccessibility.ts` binds global `window` `keydown` listeners for `Escape` and `Tab`. | Confirmed in `src/components/ExpenseFormModal.tsx:39,59,224-295` and `src/hooks/useModalAccessibility.ts:54-95`. |
| **Verified Fact** | `validation.ts` accepts expense dates through year `2100`; `page.tsx` disables `Clear all data` when `expenses.length === 0`. | Confirmed in `src/lib/validation.ts:39,75` and `src/app/page.tsx:311`. |
| **Verified Fact (Contradicts Plan)** | Phase 0 assumes a clean workspace (`development_plan.txt:12,850`). | `git status --short` currently shows unstaged modifications to `AGENTS.md` plus untracked `.agents/skills/orchestrate-subagents/` and `development_plan.txt`. |
| **Documented Historical Metric (Not Re-measured)** | Route size `~40.3 kB`, First Load JS `~127 kB`. | Cited from `docs/dev/architecture.md:194`; `next build` was not re-run during this read-only review. |
| **Unverified Assumption** | Single users enter 0–50 initially and up to ~2,000 expenses, with Food/Transportation making up 50–70%, and benefit from weekend/month-boundary temporal signals and log-bucketed USD amounts. | Plausible domain hypotheses, not backed by LedgerFlow telemetry (the app has zero analytics/telemetry by design). |
| **Unverified Assumption** | Whitespace-delimited `\p{L}\p{N}` tokenization supports CJK scripts like `"スーパー"` natively (`development_plan.txt:589`). | False for unspaced CJK text; whitespace splitting produces single-sentence tokens with no word boundaries or bigrams. |
| **Unverified Assumption** | Users reliably catch and override wrong high-confidence auto-selections, and an offline oracle-correction simulation reflects live user behavior. | High-risk behavioral assumption; real users frequently miss silent auto-selections and press Enter/Submit. |
| **Unvalidated Target** | Cold-start `>= 70%`, prequential overall `>= 80%`, mature Top-1 `>= 88%`, Top-2 `>= 94%`, Macro-F1 `>= 0.82`, high-confidence precision `>= 92%`, 1-shot adaptation `>= 95%`, ECE `<= 0.12`. | Arbitrary aspirational thresholds asserted without any prototype, baseline ablation, or held-out evaluation corpus. |
| **Unvalidated Target** | `p95 predictCategory() < 5 ms`, `trainCategorizer(1,000) < 15 ms` (`2–8 ms`), First Load JS delta `< 10 kB` gzipped, `ml-feedback` cap `55–75 KB`. | Back-of-the-envelope estimates unverified on target devices (especially mobile CPUs with char 3-gram vocabulary construction and UTF-16 `localStorage` accounting). |

---

## 3. Findings Register

### Summary Matrix

| ID | Title | Severity | Blocks Impl? | Primary Dimensions |
| :--- | :--- | :---: | :---: | :--- |
| **F-01** | Ill-defined 3-tier score math, OOV Laplace bias, double-counting & future-date weight explosion | **Critical** | **Yes** | ML Suitability & Math |
| **F-02** | Tuning-on-the-test-set leakage, missing ablations & noisy ECE sample size | **Critical** | **Yes** | Evaluation & Data Leakage |
| **F-03** | Broken unlearning on delete/sample-reload & misleading FNV-1a "PII-free" claim | **Critical** | **Yes** | Privacy, Persistence & Unlearning |
| **F-04** | Invalid single-temperature calibration, 12+ arbitrary hyperparameters & raw `%` UI | **High** | **Yes** | Calibration & Thresholds |
| **F-05** | Auto-select confirmation bias, `"Food"` Undo no-op bug & moving-target layout shift | **High** | **Yes** | Feedback Loops & UX Control |
| **F-06** | Safety-throttle recovery deadlock, dismissal bias & merchant-demotion collateral damage | **High** | **Yes** | Feedback Loops & Bias |
| **F-07** | Nested modal accessibility collision in `useModalAccessibility` (`Escape` & `Tab` traps) | **High** | **Yes** | Architecture & UX |
| **F-08** | Overengineering & scope bloat violating `AGENTS.md` KISS/YAGNI principles | **High** | **Yes** | Complexity & Maintainability |
| **F-09** | Feature-engineering hazards: char 3-gram collisions, noisy dense features & CJK failure | **Medium** | No (pre-Phase 2) | ML Suitability & Edge Cases |
| **F-10** | Eager top-level rebuilds, benchmark bundle leakage, pruning ambiguity & flaky CI timing gates | **Medium** | No (pre-Phase 3) | Performance & Regressions |
| **F-11** | Edited `sample-*` inconsistency, disabled `Clear all data` trap & multi-key cross-tab races | **Medium** | No (pre-Phase 3) | Architecture & Persistence |
| **F-12** | Missing `managing-expenses.md` doc updates & unacknowledged dirty workspace baseline | **Low** | No | Maintainability & Governance |

---

### Detailed Findings

#### F-01 — Ill-Defined 3-Tier Score Math, Small-N OOV Laplace Bias, Double-Counting & Future-Date Weight Explosion
- **Severity**: **Critical**
- **Blocks Implementation**: **Yes**
- **Supporting Evidence**:
  - `development_plan.txt:348-386` linearly combines three scores in incompatible units: `L(c) = beta(N_user) * S_prior(c | x) + (1 - beta(N_user)) * S_nb(c | x) + S_mem(c | x)`. `S_prior` is a raw sum of positive keyword weights (`1.0..3.0`, never normalized as a log-probability), `S_nb` is a sum of negative log-likelihoods across 5 feature groups, and `S_mem` is an unscaled `log(1 + count)` boost with no specified coefficient, cap, or decay. Because softmax depends on inter-class differences `L(c1) - L(c2)`, blending unaligned scales means `beta = 12 / (12 + N_user)` does **not** control the actual influence ratio between prior and learned tiers.
  - `development_plan.txt:368` leaves the core aggregation operator undefined: `mean_or_capped_sum_{f in F_g(x)}`. Mean pooling destroys multi-token evidence accumulation; uncapped sums grow linearly with description length.
  - **Small-N OOV Laplace smoothing bug**: In `log((count(f, c) + alpha_g) / (total_g(c) + alpha_g * |V_g|))` (`development_plan.txt:369`), no out-of-vocabulary (OOV) skipping is specified. At small `N` (e.g., 2 Food expenses with `total_uni(Food) = 10`, `|V_uni| = 10`, and 0 Bills expenses with `total_uni(Bills) = 0`), any unseen word scores `log(1/20) = -3.00` for Food vs. `log(1/10) = -2.30` for every **empty** category. Across multiple tokens and groups, empty categories artificially outscore populated categories.
  - **Double-counting**: Every user expense contributes to both Tier 2 (MNB unigrams/bigrams/char-3grams) and Tier 3 (exact `merchantKey` + 2-word prefix), inflating log-odds non-linearly on repeat merchants.
  - **Future-date weight explosion**: `w_recency(e) = max(0.35, 0.5 ^ (ageDays / 180))` (`development_plan.txt:340`) has no upper clamp and no explicit `referenceDate` argument (unlike `computeAnalyticsDashboard` in `src/lib/analytics/index.ts`). Because `src/lib/validation.ts:39,75` allows expense dates up to year `2100`, a single future-dated expense produces `ageDays < 0` and weights `>> 1` (e.g., 2 years ahead gives `16.6x`; 25 years ahead gives `> 1e15`, corrupting all sufficient statistics). Moreover, `development_plan.txt:159` ambiguously states `updatedAt / date -> recency decay weight`.
- **Recommended Remediation**:
  - Replace the 3-way raw score sum with a **2-tier cascaded or unified Bayesian formulation**:
    1. **Tier 1 (Exact Normalized Phrase Lookup)**: Handle unanimous/high-agreement exact user history matches directly without also stacking them onto MNB logits.
    2. **Tier 2 (Unified Regularized Naive Bayes)**: Fold cold-start lexicon entries in as **Dirichlet pseudo-counts** inside the same MNB word probability table (naturally fading as user token counts accumulate, on a single coherent log-probability scale). Skip OOV tokens unseen across both prior and user vocabularies, and consider Complement Naive Bayes (CNB) or class-length normalization to handle class imbalance cleanly.
  - Explicitly define every formula (no `mean_or_capped_sum` placeholders), accept an explicit `referenceDate: string` parameter, use `expense.date` consistently, and clamp `ageDays = Math.max(0, ageDays)` so `w_recency` is strictly bounded in `[0.35, 1.0]`.

#### F-02 — Tuning-on-the-Test-Set Data Leakage, Missing Ablations & Noisy Calibration Metrics
- **Severity**: **Critical**
- **Blocks Implementation**: **Yes**
- **Supporting Evidence**:
  - `development_plan.txt:624-651`, `386`, and `820-822` define a **single** hand-authored ~180–220-item fixture (`tests/fixtures/categorization-benchmark.ts`) created by the same author who writes `priors.ts` and tunes `T = 1.8`, feature weights, and thresholds—and then uses that exact same fixture as the CI release gate (`AC-1` through `AC-4`). This is direct train/validation/test leakage.
  - The "mature window" (`items 101..200`, `development_plan.txt:640`) contains only 100 expenses across 6 categories (~10–25 per class). Computing 5-bin Expected Calibration Error (`ECE <= 0.12`, line 650) on ~50–70 non-abstained predictions leaves ~10–14 samples per bin, where binomial sampling noise alone easily exceeds `±0.08`.
  - No ablation comparison is planned: the harness only compares the full 3-tier model at `N=150` against its own `N=0` prior (`development_plan.txt:644`), never testing whether simpler baselines (prior-only, prior + exact memory, prior + unigram MNB) perform equally well or better.
  - The prequential simulation (`development_plan.txt:632`) always reveals the true label when wrong, ignoring real-world confirmation bias where users accept erroneous auto-selections.
- **Recommended Remediation**:
  - Split offline evaluation into at least two disjoint fixtures: a **development corpus** (for lexicon/hyperparameter iteration) and a **frozen held-out test corpus** (including adversarial slices: out-of-lexicon local merchants, typos, multi-category merchants, extreme 90/10 class skew, and mid-stream habit drift).
  - Require **ablation benchmarks** (Lexicon-only vs. Lexicon + Exact Memory vs. MVP Unified NB) before accepting any extra feature group (bigrams, char n-grams, amount, time).
  - Track **Brier score / log-loss** alongside coverage-vs-accuracy curves instead of noisy 5-bin ECE on <100 samples, and add a simulation mode with non-zero user error-acceptance rate (e.g., 15–25% missed auto-selects) if auto-select is ever reintroduced.

#### F-03 — Broken Unlearning & Privacy Guarantees on Expense Deletion and Sample Reload
- **Severity**: **Critical**
- **Blocks Implementation**: **Yes**
- **Supporting Evidence**:
  - The plan repeatedly promises exact, instant unlearning when expenses are deleted (`development_plan.txt:64, 245, 417, 970 [AC-10]`).
  - However, Section 8.2 (`development_plan.txt:741-748`) only coordinates `handleConfirmClearAll` to clear `ml-feedback`. It **omits** `handleConfirmDelete` (`src/app/page.tsx:135-142`) and `handleLoadSample` (`src/app/page.tsx:155-161`, which replaces all expenses via `persist(sample)`).
  - Consequently, deleting an expense leaves its `CategorizationFeedbackEvent` (including `expenseId`, `timestamp`, `actualCategory`, and `merchantSignature`) inside `localStorage["expense-tracker:v1:ml-feedback"]`, permanently retains its counts in the aggregated lifetime 6x6 confusion matrix (`development_plan.txt:196-199`), and **continues applying its negative-feedback demotion penalty** (keyed by `merchantSignature`) to future predictions!
  - `development_plan.txt:190-193` characterizes an unsalted 32-bit FNV-1a hash (`merchantSignature`) as "non-reversible ... without storing raw PII text". Unsalted 32-bit FNV-1a over short merchant names is trivially reversible via dictionary lookup and has meaningful collision probability across strings—while `expense-tracker:v1:expenses` already stores plaintext descriptions in the exact same browser origin.
- **Recommended Remediation**:
  - **Best fix (MVP)**: Eliminate `expense-tracker:v1:ml-feedback` entirely and derive the classifier **purely from `Expense[]`**. That guarantees mathematically exact, zero-code unlearning on single delete, edit, Clear All, and Load Sample Data, eliminates orphaned hashes across version upgrades, and removes all privacy/storage-leak surface.
  - **If feedback storage is ever added post-MVP**: Explicitly purge matching `expenseId` records on delete and wipe feedback on `Load sample data`; derive aggregates strictly from the live ring buffer (no irrevocable lifetime matrix); and stop describing unsalted 32-bit FNV-1a as cryptographically non-reversible PII protection.

#### F-04 — Invalid Single-Temperature Calibration, 12+ Arbitrary Hyperparameters & Misleading Numeric Percentages
- **Severity**: **High**
- **Blocks Implementation**: **Yes**
- **Supporting Evidence**:
  - `development_plan.txt:311-397` specifies over a dozen unvalidated magic constants (`w_uni=1.0`, `w_bi=1.35`, `w_char=0.30`, `w_amt=0.45`, `w_time=0.15`, `half-life=180`, `floor=0.35`, `w_corr=2.0`, `K=12`, `gamma=0.5`, `dominance=0.75`, `T=1.8`, `p1>=0.78`, `margin>=0.25`, `p1>=0.52`, `margin>=0.12`, `prior>=2.5`).
  - A single global softmax temperature `T = 1.8` cannot calibrate logits whose magnitude varies wildly with description length, active tier (`prior` vs `nb` vs `memory`), and dataset size `N`.
  - `development_plan.txt:486, 495` surfaces raw percentages (`68%`, `91%`) directly to end users. Displaying uncalibrated pseudo-probabilities as precise percentages misleads users and rapidly erodes trust when a "91%" suggestion is wrong.
- **Recommended Remediation**:
  - Shrink the hyperparameter set to a small, interpretable set (smoothing `alpha`, prior pseudo-count weight, recency half-life, and one abstention threshold) justified on a dev split.
  - Do **not** display raw numeric `%` confidence scores in the MVP UI; show only a clean qualitative suggestion (e.g., `Suggested: Bills — based on "internet", "bill"`) once a conservative evidence + margin gate passes.

#### F-05 — Default Auto-Select Confirmation Bias, `"Food"` Undo No-Op Bug & Moving-Target Layout Shift
- **Severity**: **High**
- **Blocks Implementation**: **Yes**
- **Supporting Evidence**:
  - **Silent data corruption & confirmation-bias loop**: With `autoSelectHighConfidence: true` by default (`development_plan.txt:208, 490`), any missed wrong auto-selection both corrupts the user's financial ledger (`Expense[]`) and injects a false `"accepted_auto"` confirmation into `ml-feedback` and future training—compounding the error silently.
  - **`"Food"` default Undo bug**: `src/components/ExpenseFormModal.tsx:39,59` initializes `values.category = "Food"`. If the model auto-selects `"Food"` (`development_plan.txt:493`) and renders `[Undo]` (`line 496`), reverting to the prior value leaves `"Food"` selected—making `[Undo]` a broken no-op! Furthermore, when the model abstains (`NONE`), `values.category` silently stays `"Food"`, biasing careless/fast entries toward `"Food"`.
  - **Unspecified mid-typing state transitions**: Typing `"Coffee"` (150 ms pause -> `HIGH` auto-selects `Food`) followed by `" table"` (drops to `MEDIUM` or switches to `Shopping`) has no defined state transition for reverting or clearing an earlier auto-selection.
  - **Layout-shift misclick hazard**: `development_plan.txt:481, 485` hides the banner when `< 2` chars or abstaining, then injects a multi-line suggestion pill **above the Category button grid** after a 150 ms debounce. That dynamically pushes the Category buttons and Submit button downward mid-interaction, causing misclicks right as the user moves to select a category.
- **Recommended Remediation**:
  - Make the MVP **suggest-only (1-click Apply)**—never auto-mutate `values.category` in v1. This eliminates silent data corruption, confirmation bias, mid-typing flicker, and the `"Food"` Undo paradox in one stroke.
  - Reserve a fixed-height suggestion slot (e.g., inline in the Category section header row or directly below the Category grid) so Category buttons **never** shift vertically while typing.
  - If auto-select is ever introduced post-MVP, make it opt-in, require an explicit unselected initial category state (`category: ""`) for new expenses so `"Food"` is not silently favored and `[Undo]` always clears to unselected.

#### F-06 — Safety-Throttle Recovery Deadlock, Excluded Dismissals & Merchant-Demotion Collateral Damage
- **Severity**: **High**
- **Blocks Implementation**: **Yes**
- **Supporting Evidence**:
  - **Deadlock in self-healing throttle**: `development_plan.txt:577-579` downgrades auto-select to suggest-only if rolling high-confidence acceptance over the last 15 high-confidence suggestions drops below 70%, until recovery above 80%. Yet `development_plan.txt:658-659` defines `High-Confidence Precision = accepted_auto / (accepted_auto + overridden_when_high)`. Once auto-select is disabled by the throttle, **zero new `accepted_auto` events can be emitted** (accepted suggestions become `accepted_manual`), so the recovery condition either deadlocks permanently or silently relies on an unspecified alternative denominator.
  - **Dismissal survivorship bias**: `development_plan.txt:656-657` computes `Suggestion Acceptance Rate = (accepted_auto + accepted_manual) / (accepted_auto + accepted_manual + overridden)`, omitting `dismissed` (`line 175`). Users who click Dismiss on bad suggestions artificially inflate reported accuracy.
  - **Collateral damage on multi-purpose merchants & repeated edits**: Applying an explicit demotion penalty to `(merchantSignature, oldCategory)` (`development_plan.txt:230, 379`) penalizes legitimate future uses of multi-category merchants (`"Amazon"`, `"Target"`, `"Costco"`). Moreover, toggling an expense's category `Food -> Shopping -> Food` via Edit emits two `recategorized_edit` events and demotes **both** categories with no specified conflict-resolution or decay rule.
- **Recommended Remediation**:
  - Remove the safety throttle and negative-feedback demotion table in the MVP (both become unnecessary once auto-select and `ml-feedback` are removed).
  - If online feedback metrics are added post-MVP, define exact denominators including `dismissed`, decouple throttle evaluation from `accepted_auto` (evaluate on `confidenceTier === "high"` regardless of auto-select mode), and replace permanent demotion flags with time-decayed latest-state counts.

#### F-07 — Nested Modal Accessibility Collision in `useModalAccessibility`
- **Severity**: **High**
- **Blocks Implementation**: **Yes**
- **Supporting Evidence**:
  - `development_plan.txt:519-522` places a settings gear icon inside `ExpenseFormModal` that opens `CategorizerSettingsModal`, explicitly instructing both modals to reuse `useModalAccessibility`.
  - Inspecting `src/hooks/useModalAccessibility.ts:54-95` reveals that **every** open instance registers a global `window.addEventListener("keydown", handleKeyDown)` listener without modal-stack awareness:
    1. Pressing `Escape` while `CategorizerSettingsModal` is open over `ExpenseFormModal` fires **both** listeners, closing both modals and discarding the user's unsaved expense form!
    2. Pressing `Tab` fires **both** focus traps; each sees `!currentContainer.contains(activeElement)` and fights to steal focus back to its own first/last focusable element.
    3. Both modals share `z-50` (`src/components/ExpenseFormModal.tsx:113`, `src/components/DeleteConfirmModal.tsx:29`), creating stacking ambiguity.
- **Recommended Remediation**:
  - **MVP fix**: Do **not** build a nested `CategorizerSettingsModal`. Use a single inline enable/disable toggle (or footer toggle) with zero modal stacking.
  - **If a settings modal is built later**: Either trigger it exclusively from the footer (never nested inside `ExpenseFormModal`), or upgrade `useModalAccessibility` with a top-of-stack modal registry and dedicated z-index layering before stacking any dialogs.

#### F-08 — Severe Overengineering Relative to Scope & `AGENTS.md` KISS/YAGNI Principles
- **Severity**: **High**
- **Blocks Implementation**: **Yes**
- **Supporting Evidence**:
  - `AGENTS.md` Section 2 mandates KISS ("prefer the simplest correct solution") and YAGNI ("do not implement speculative requirements"), and Section 3 forbids unnecessary architectural complexity.
  - For suggesting 1 of 6 categories inside a single modal, `development_plan.txt:691-754` proposes **13+ new files**, 3 scoring tiers, 5 feature groups, 2 new `localStorage` keys with cross-tab sync, a 500-event ring buffer, a persistent 6x6 confusion matrix, rolling trend comparisons, a self-healing hysteresis throttle, and a new `CategorizerSettingsModal` with a "Local Model Health Card".
  - That equals or exceeds the architectural footprint of the entire Analytics tab (`src/lib/analytics/` + 8 UI components) or Data Export engine (`src/lib/export/`), for a secondary convenience feature inside `ExpenseFormModal`.
- **Recommended Remediation**:
  - Cut MVP scope to **4–5 small pure modules + 1 thin hook + 1 lightweight inline banner**, zero feedback persistence, zero settings modal, and zero on-device telemetry dashboards (see Section 5).

#### F-09 — Feature-Engineering Hazards: Char 3-Gram Collisions, Noisy Dense Features & Unverified Non-Latin Support
- **Severity**: **Medium**
- **Blocks Implementation**: No (must be resolved before Phase 2)
- **Supporting Evidence**:
  - **Char 3-gram false positives**: `development_plan.txt:317-320, 390` treats `>= 3 matched char 3-grams` as sufficient evidence. Unrelated words easily share 3+ trigrams (e.g., `"office"` and `"coffee"` share `off`, `ffe`, `fee`; `"station"` and `"stationery"` share 6+ trigrams), causing confident misclassifications on unseen words.
  - **Noisy dense features**: `time:weekend` / `time:month_boundary` (`development_plan.txt:330-334`) and `amt:*` (`line 322`) fire on **every** expense even when text signal is sparse. Worse, inside `ExpenseFormModal`, `date` defaults to `getTodayISO()` (`ExpenseFormModal.tsx:37,57`), so `time:*` reflects **today's date** while the user is typing—before they edit the date field for a past receipt!
  - **Unspaced CJK scripts**: `development_plan.txt:589` claims `"スーパー"` works via `\p{L}\p{N}` word tokenization, but Japanese/Chinese descriptions lack whitespace delimiters, collapsing full phrases into single unigrams.
  - **Normalization edge cases**: Stripping trailing numbers (`"Trader Joe's #412" -> "trader joes"`, line 308) and punctuation must explicitly handle apostrophe contraction (`"Joe's"` -> `"joes"` vs `"joe s"`) and numeric brand names (`"7-Eleven"`, `"Route 66"`, `"24 Hour Fitness"`).
- **Recommended Remediation**:
  - Start MVP with **normalized word unigrams** (plus lightweight suffix/plural stemming and optional bigrams if ablation-justified). Explicitly define apostrophe handling (strip `'`/`’` inside words before splitting on non-`\p{L}\p{N}`) and preserve numeric brand prefixes while stripping `#\d+` / trailing standalone reference numbers.
  - Defer char 3-grams, amount buckets, and temporal features unless held-out ablations demonstrate statistically meaningful Macro-F1 gains without false-positive regressions. Document CJK phrase-level limitation honestly instead of claiming native word-level tokenization.

#### F-10 — Eager Top-Level Model Rebuilds, Benchmark Bundle Leakage, Pruning Ambiguity & Flaky CI Timing Gates
- **Severity**: **Medium**
- **Blocks Implementation**: No (must be resolved before Phase 3/5)
- **Supporting Evidence**:
  - **Eager rebuild on every dashboard mount/mutation**: `development_plan.txt:742, 715` calls `useCategorizer(expenses)` at the top of `HomePage`, rebuilding the classifier inside `useMemo` on initial hydration and every expense edit/delete even when the user never opens `ExpenseFormModal`.
  - **Offline evaluator inside `src/lib/`**: `development_plan.txt:707-711` places offline prequential evaluation, Macro-F1, and ECE inside `src/lib/categorization/evaluation.ts` and re-exports via `index.ts`. Shipping test/benchmark utilities in `src/lib/` risks bloating the client bundle and blurring production vs. test boundaries.
  - **Unspecified token pruning**: `development_plan.txt:604` caps vocabulary to `top 4,000 tokens`, without specifying whether pruning is per feature group (without per-group caps, char 3-grams will crowd out word unigrams/bigrams) or how `total_g(c)` and `|V_g|` are adjusted post-pruning.
  - **Flaky wall-clock CI assertions**: `development_plan.txt:812, 977 [AC-12]` hard-gates `npm test` on `p95 < 5 ms` and `1,000-item rebuild < 15 ms`. On shared CI runners or cold JIT under `tests/register-paths.mjs` on-the-fly TS transpilation, tight millisecond assertions cause spurious test failures.
- **Recommended Remediation**:
  - Instantiate/train the categorizer lazily (only while `isFormOpen` is `true`, memoized by `expenses` reference) so initial dashboard load pays zero ML CPU cost.
  - Keep offline benchmark harnesses strictly under `tests/` (never `src/lib/`).
  - Run latency benchmarks in a dedicated non-gating script (`npm run bench:categorization`) or use generous sanity caps (e.g., `< 100 ms`) in CI while logging exact p50/p95 timings. Verify actual gzipped First Load JS delta with `next build` rather than assuming `< 10 kB`.

#### F-11 — Edited `sample-*` Inconsistency, Disabled `Clear all data` Trap & Multi-Key Cross-Tab Races
- **Severity**: **Medium**
- **Blocks Implementation**: No (must be resolved before Phase 3)
- **Supporting Evidence**:
  - **Edited sample records**: `src/lib/constants.ts:107` generates IDs prefixed `"sample-"`. `src/hooks/useExpenses.ts:211-222` (`updateExpense`) preserves the existing `id` on edit. If a user edits a seeded sample expense into a real transaction, `id.startsWith("sample-")` remains `true`—silently excluding their real edit from training while still emitting `recategorized_edit` feedback.
  - **Disabled `Clear all data` button**: `src/app/page.tsx:311` disables `Clear all data` when `expenses.length === 0`. If a user deletes expenses one-by-one, orphaned `ml-feedback` cannot be cleared via `Clear all data`.
  - **Multi-key cross-tab races**: Adding two extra `localStorage` keys (`ml-feedback`, `ml-settings`) requires coordinated cross-tab `storage` listeners (including `event.key === null` and `event.newValue === null` handling as in `useExpenses.ts:104-119`) and introduces partial-write states between `expenses` and `ml-feedback`.
- **Recommended Remediation**:
  - Dropping `ml-feedback` (F-03) eliminates both the disabled `Clear all data` trap and feedback cross-tab races automatically.
  - For `sample-*` isolation: either check `expense.id.startsWith("sample-") && expense.createdAt === expense.updatedAt` (so any sample expense explicitly edited by the user counts as real user behavior!), or explicitly document that `sample-*` records remain excluded even after editing.

#### F-12 — Documentation Scope Omission & Dirty Workspace Governance Gap
- **Severity**: **Low**
- **Blocks Implementation**: No
- **Supporting Evidence**:
  - Reordering `Description` above `Category` in `ExpenseFormModal.tsx` invalidates the field order documented in `docs/user/managing-expenses.md:10-17` and the screenshot `docs/assets/add-expense-modal.png`, yet neither `development_plan.txt:828` nor Phase 5 (`line 912`) lists `docs/user/managing-expenses.md` for update (violating `AGENTS.md` §8).
  - Phase 0 (`development_plan.txt:850`) assumes a clean working tree on `main`, whereas `git status --short` currently shows unstaged edits to `AGENTS.md` plus untracked `.agents/skills/orchestrate-subagents/` and `exercises/01-expense-tracker/development_plan.txt`.
- **Recommended Remediation**:
  - Add `docs/user/managing-expenses.md` (and note screenshot refresh) to Phase 5 documentation deliverables.
  - In Phase 0, explicitly preserve existing uncommitted local changes per `AGENTS.md` §6 before creating `feature/ml-expense-categorization` from verified `main`.

---

## 4. Dimension-by-Dimension Independent Assessment

| Assessment Dimension | Rating | Independent Assessment |
| :--- | :---: | :--- |
| **1. Architectural Compatibility & Maintainability** | **Mixed** | Strong adherence to LedgerFlow's pure-`src/lib/` + zero-dep + unchanged-`Expense` pattern, but breaks `useModalAccessibility` via nested modals (F-07), leaks eval code into `src/lib/` (F-10), and balloons module count (F-08). |
| **2. Unnecessary Complexity & Overengineering** | **Poor** | 3-tier hybrid blender, 5 feature groups, 2 new storage keys, 500-event ring buffer, 6x6 matrix, hysteresis throttle, and settings/health modal violate `AGENTS.md` §2 KISS/YAGNI (F-08). |
| **3. ML Algorithm Suitability & Mathematical Correctness** | **Poor** | Choosing on-device Naive Bayes + domain prior + exact memory is directionally smart for small-N personal finance, but the mathematical specification is broken: incompatible score scales, undefined aggregation, small-N OOV Laplace bias, double-counting, and unclamped future-date recency weights (F-01, F-09). |
| **4. Confidence Calibration & Threshold Justification** | **Poor** | 12+ arbitrary magic constants, single scalar `T=1.8` over non-stationary multi-tier logits, and misleading raw `%` badges in the UI (F-04). |
| **5. Evaluation Methodology & Data Leakage** | **Poor** | Prequential test-then-train is the right paradigm, but tuning priors and hyperparameters on the single ~200-item CI fixture without a held-out split or ablations is classic data leakage (F-02). |
| **6. Feedback Loops & Prediction Bias** | **Poor** | Default auto-select causes silent corruption + false `accepted_auto` reinforcement (F-05); throttle recovery deadlocks on `accepted_auto` (F-06); excluding `dismissed` inflates accuracy; unsophisticated demotions harm multi-purpose merchants (F-06). |
| **7. Privacy, Persistence & Unlearning Guarantees** | **Poor** | Zero-network design is strong, but unlearning guarantees fail on single delete and `Load sample data` due to orphaned `ml-feedback`, lifetime confusion counts, and lingering FNV-1a demotions; FNV-1a is misdescribed as non-reversible PII protection (F-03, F-11). |
| **8. Performance Assumptions & Regression Risks** | **Fair** | Zero-dep TS is fast in principle, but eager top-level rebuilds on `HomePage`, char 3-gram overhead on mobile, unspecified pruning, unverified bundle delta, and tight wall-clock CI gates create regression and flakiness risks (F-10). |
| **9. User Experience & Preservation of User Control** | **Fair** | Moving Description above Category is a great UX improvement, but default auto-select, `"Food"` Undo no-op, dynamic layout shift above Category buttons, and nested modal `Escape`/`Tab` collisions harm usability and control (F-05, F-07). |
| **10. Opportunities to Simplify the MVP** | **High Opportunity** | Removing `ml-feedback`, auto-select, char 3-grams, temporal/amount features, safety throttle, and settings modal eliminates nearly all Critical/High blockers while retaining >90% of real user value. |

---

## 5. Recommended MVP Architecture

### Design Philosophy
Build the **simplest mathematically sound, strictly stateless-from-`Expense[]`, suggest-only categorization assistant** that delivers immediate Day-1 utility, 1-shot personal merchant recall, smooth personalization, and guaranteed exact unlearning—with zero new `localStorage` telemetry keys and zero modal-stacking bugs.

### Core Technical Design

1. **Zero Feedback Persistence -> Mathematically Exact Unlearning**:
   - The classifier is a pure function `trainCategorizer(expenses, options)` rebuilt lazily from `Expense[]` alone.
   - No `ml-feedback` storage key, no ring buffer, no 6x6 confusion matrix, no FNV-1a demotion table.
   - Deleting, editing, clearing all expenses, or loading sample data **automatically and instantaneously** updates the model with zero orphan state.
   - Sample-data isolation rule: exclude `e.id.startsWith("sample-") && e.createdAt === e.updatedAt` (unedited demo rows stay out; user-edited rows count as real user behavior).
   - Optional single boolean preference (`expense-tracker:v1:smart-categorization-enabled`, default `"true"`, `< 10` bytes, best-effort `try/catch`).

2. **Coherent 2-Tier Single-Scale Classifier**:
   - **Preprocessing (`tokenizer.ts`)**:
     - Length cap (`<= 500` chars), Unicode NFKD normalization + diacritic stripping, lowercase, internal apostrophe contraction (`"Trader Joe's"` -> `"trader joes"`), `\p{L}\p{N}` tokenization, tiny English stoplist, lightweight plural normalization (`ies` -> `y`, trailing `s` on length `>= 4`), and ES6 `Map` everywhere (prototype-pollution safe).
     - `phraseKey`: normalized text with trailing `#\d+` / standalone trailing store reference numbers stripped.
   - **Tier 1 — Exact Personal Phrase Memory (Short-Circuit, No Double-Counting)**:
     - Built from eligible user `Expense[]` keyed by `phraseKey` with recency weights `w_recency(e) = Math.max(0.35, Math.pow(0.5, Math.max(0, ageDays) / 180))` computed against an explicit `referenceDate: string`.
     - If `phraseKey` exists in user history with weighted dominance `>= 0.75` (and for `count === 1`, exact full phrase match), return that category directly with reason: `Matches past "<snippet>" expenses`.
   - **Tier 2 — Unified Regularized Naive Bayes (Prior as Pseudo-Counts)**:
     - Fold the curated 6-category cold-start lexicon (`Record<ExpenseCategory, readonly PriorTerm[]>`, compile-checked) directly into the word-unigram count table as **Dirichlet pseudo-counts** (e.g., each curated keyword adds `lambda_prior * termWeight` to its category).
     - Add recency-weighted user word unigrams (and optional word bigrams **only if** dev-split ablation proves a gain) into the **same** count table.
     - **Skip OOV tokens** absent from both prior lexicon and user vocabulary (eliminating small-N empty-class Laplace bias).
     - Use sublinear damped class priors (`gamma = 0.5`, applied over real user counts with uniform cold-start baseline) or Complement Naive Bayes so majority categories (`Food`) do not drown out `Bills`/`Other`.
     - **Evidence & Margin Gate**: Require `>= 1` matched known token (prior or user) and a clean log-odds margin `L(c1) - L(c2) >= marginThreshold` (calibrated on dev split, verified on held-out test split). Otherwise abstain (`null`).
     - Return top-1 suggestion + concise matched-token explanation (`Based on "internet", "bill"`), with **no raw `%` confidence number** shown in the UI.

3. **Non-Intrusive, Zero-Shift, Suggest-Only UX**:
   - Reorder `ExpenseFormModal.tsx` to `[Amount & Date] -> [Description] -> [Category]`.
   - **Suggest-only in MVP (1-click Apply)**: Never silently overwrite `values.category`.
   - Render a **single compact inline suggestion chip inside the Category label header row** (or a reserved fixed-height row below the Category grid) so the 6 Category buttons **never shift vertically** while typing:
     ```text
     Category *    [Sparkles Suggested: Bills ("internet", "bill") · Apply] [×]
     ```
   - Add a subtle, non-modal enable/disable toggle (e.g., an inline switch in the footer or inside the suggestion chip's subtle "Off" action) — **zero `CategorizerSettingsModal`**, zero nested dialogs, zero `useModalAccessibility` conflicts.
   - **Lazy Model Build**: Only run `trainCategorizer(expenses, referenceDate)` when `isFormOpen && enabled` is true (memoized by `expenses` + `todayISO`).

4. **Lean Module Footprint (5 New Production Files, 2 Test Files)**:
   ```text
   src/types/categorization.ts          # Clean public types & contracts
   src/lib/categorization/
     ├── tokenizer.ts                   # Normalization, unigrams, phraseKey (ES6 Map)
     ├── priors.ts                      # Compile-checked 6-category cold-start lexicon
     ├── model.ts                       # Unified NB + Exact Phrase Memory + explanations
     └── index.ts                       # Production barrel exports ONLY
   src/hooks/useCategorizer.ts          # Lazy memoized model + optional on/off toggle
   src/components/CategorySuggestionChip.tsx # Compact, non-shifting inline chip + aria-live

   tests/
     ├── fixtures/categorization-dev.ts       # Tuning/ablation fixture (never in src/)
     ├── fixtures/categorization-holdout.ts   # Frozen held-out + adversarial eval corpus
     └── categorization.test.ts               # Unit, security, ablation, prequential & unlearning tests
   ```

---

## 6. Features Worth Deferring (Post-MVP)

| Deferred Feature | Why Defer From MVP | Re-Introduction Trigger (Evidence Gate) |
| :--- | :--- | :--- |
| **Auto-select on high confidence + Undo + Safety throttle** | Creates confirmation-bias data corruption, `"Food"` Undo no-op bug, mid-typing flicker, and recovery-deadlock complexity. | Only after suggest-only MVP proves reliable, paired with an explicit unselected initial category state (`""`) and opt-in toggle. |
| **Persistent `ml-feedback` ring buffer, 6x6 matrix & FNV-1a demotions** | Breaks exact unlearning on delete/sample-reload, adds storage/sync failure modes, and harms multi-purpose merchants. | Only if user-facing accuracy analytics is explicitly requested, with strict `expenseId` deletion cascades and no irrevocable aggregates. |
| **Character 3-grams, USD amount buckets & temporal features (`weekend`, `month_boundary`)** | High risk of false substring matches (`office`/`coffee`), dense-feature noise on default `today` date, and mobile CPU/memory cost. | Only if controlled ablation on a frozen held-out benchmark demonstrates `>= +2 pp` Macro-F1 gain without increasing false positives. |
| **`CategorizerSettingsModal` & Model Health Dashboard** | Triggers nested `useModalAccessibility` focus/Escape bugs and adds UI bloat for a simple form helper. | Only after `useModalAccessibility` supports modal stacking (or mounted exclusively from top-level settings) and multiple real settings exist. |
| **Raw numeric `%` confidence badges** | Uncalibrated softmax outputs mislead users and damage trust faster than qualitative labels. | Only after empirical calibration curves on real/diverse held-out datasets prove reliable probability calibration across all regimes (`N=0..500`). |
| **On-device CJK word segmentation / neural embeddings** | Out of scope for a zero-dependency lightweight personal ledger. | Revisit only if multilingual/CJK support or bulk bank-statement import becomes a prioritized product requirement. |

---

## 7. Final Verdict & Conditions to Reach GO

### Verdict: **NO-GO**

Do **not** begin implementation from `exercises/01-expense-tracker/development_plan.txt` in its current form. While the plan's zero-dependency, client-only direction and form-reordering insight are sound, its mathematical formulation, evaluation protocol, unlearning architecture, modal accessibility wiring, and scope contain **8 blocking defects (`F-01` through `F-08`)**.

### Concrete Conditions to Flip to `GO`
1. **Fix the math (`F-01`, `F-04`)**: Replace the unscaled 3-tier additive formula with a single-scale unified Naive Bayes (cold-start prior as Dirichlet pseudo-counts + OOV skipping + explicit `referenceDate` + clamped `ageDays >= 0`) cascaded after Exact Phrase Memory, and drop raw `%` UI badges.
2. **Fix the evaluation (`F-02`, `F-10`)**: Move all benchmark code out of `src/lib/` into `tests/`, separate dev/tuning fixtures from a frozen held-out test + adversarial corpus, require simpler-baseline ablations, and remove brittle tight wall-clock CI assertions.
3. **Guarantee exact unlearning (`F-03`, `F-11`)**: Remove `ml-feedback` (or fully wire delete + `Load sample data` purges with no irrevocable lifetime aggregates) and clarify edited `sample-*` record handling.
4. **Protect UX & accessibility (`F-05`, `F-06`, `F-07`)**: Switch MVP to **suggest-only** in a **non-shifting** slot, remove default auto-select and the deadlocking safety throttle, and remove the nested `CategorizerSettingsModal` (or fix `useModalAccessibility` stacking).
5. **Right-size scope & docs (`F-08`, `F-12`)**: Trim the module footprint to the recommended MVP architecture, include `docs/user/managing-expenses.md` in doc updates, and handle the existing uncommitted workspace state cleanly per `AGENTS.md` §6 before branching.
