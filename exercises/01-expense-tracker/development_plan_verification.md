# Independent Verification Report: Revised Smart Expense Categorization Plan (Rev 2)

- **Target Plan**: `exercises/01-expense-tracker/development_plan.txt` (Rev 2)
- **Prior Review Basis**: `exercises/01-expense-tracker/development_plan_review.md` (F-01 through F-12)
- **Target Project**: `exercises/01-expense-tracker` (LedgerFlow Personal Expense Tracker)
- **Governance Inspected**: Root `AGENTS.md`, `docs/engineering-workflow-and-sdd.md`, project docs (`docs/dev/architecture.md`, `docs/dev/data-model-and-storage.md`, `docs/user/managing-expenses.md`), and live codebase
- **Baseline Verified**: `main` @ `767eda8` — 81/81 tests passing (26 core, 24 export, 24 analytics, 7 integration), `npx tsc --noEmit --incremental false` clean, `npm run lint` clean
- **Code / Existing Files Modified**: None (verification-only deliverable)
- **Final Verdict**: **GO** (implementation-ready on a dedicated feature branch; zero remaining blockers; 5 minor non-blocking implementation notes recorded below)

---

## 1. Executive Summary

The revised plan (`development_plan.txt`, Rev 2) cleanly resolves **all 8 blocking findings (`F-01` through `F-08`)** and **all 4 non-blocking findings (`F-09` through `F-12`)** from `development_plan_review.md`.

Specifically, Rev 2:
- Replaces the ill-posed 3-tier additive blender with a **coherent, deterministic 2-tier architecture** (Tier 1 exact normalized phrase short-circuit + Tier 2 unified Multinomial Naive Bayes with Dirichlet cold-start pseudo-counts, Zhai & Lafferty Dirichlet background smoothing, strict OOV skipping, explicit `referenceDate`, and clamped `ageDays >= 0`).
- Eliminates `ml-feedback` storage, the 6×6 confusion matrix, and FNV-1a demotions entirely, making `Expense[]` the single source of truth with **mathematically exact instant unlearning**.
- Separates development tuning (`tests/fixtures/categorization-dev.ts`) from a frozen, disjoint held-out corpus (`tests/fixtures/categorization-holdout.ts`), keeps all evaluation code outside `src/`, and mandates simpler-baseline prequential ablations.
- Eliminates default auto-selection, raw `%` confidence badges, dynamic layout shift above the Category grid, and nested modal stacking (`CategorizerSettingsModal`), leaving `useModalAccessibility.ts` untouched.
- Cuts the footprint to a KISS/YAGNI-compliant MVP (7 lean production files, 3 test/fixture files, 1 optional `< 10` byte boolean preference key) and protects pre-existing uncommitted files on `main`.

No blocking architectural, mathematical, evaluation, accessibility, or governance defects remain. Implementation may proceed directly into Phase 0 on a dedicated branch, applying the 5 minor non-blocking implementation guards in Section 4.

---

## 2. Finding-by-Finding Verification Matrix (`F-01` – `F-12`)

| ID | Prior Severity (Blocker) | Status | Verification Evidence in Revised Plan & Codebase |
| :--- | :---: | :---: | :--- |
| **F-01** | Critical (Yes) | **Resolved** | **§2.1–2.4** (`development_plan.txt:110-278`): Cascaded Tier 1 exact phrase short-circuit (no double-counting with Tier 2) + Tier 2 unified NB on a single log-probability scale with Dirichlet pseudo-counts, Zhai & Lafferty background smoothing, binary token deduplication (`Set<string>`), strict OOV skipping, explicit `referenceDate`, `isValidIsoCalendarDate()` fallback, and `ageDays = Math.max(0, rawAgeDays)` bounding `w(e) ∈ [0.35, 1.0]`. See §3.1 and Note 1–2 for two minor non-blocking edge-case notes. |
| **F-02** | Critical (Yes) | **Resolved** | **§5.1–5.3** (`development_plan.txt:374-412`), **AC-6** (`:540-543`): Strictly disjoint `tests/fixtures/categorization-dev.ts` and frozen `tests/fixtures/categorization-holdout.ts` with automated disjointness assertion; parameters locked before holdout run; mandatory prequential ablations against Prior-only (Baseline A) and Prior + Exact Memory (Baseline B); Brier score / negative log-loss replace noisy 5-bin ECE. |
| **F-03** | Critical (Yes) | **Resolved** | **§0, §3, §6.2, §9** (`development_plan.txt:24-50, 284-319, 430-469, 590-593`), **AC-3** (`:532-534`): Eliminated `expense-tracker:v1:ml-feedback`, 500-event ring buffer, 6×6 confusion matrix, and FNV-1a demotions. Model derives 100% from current eligible `Expense[]`. |
| **F-04** | High (Yes) | **Resolved** | **§2.4, §4.1, §9** (`development_plan.txt:217-277, 353-354, 601-603`), **AC-7** (`:546-548`): Removed `T = 1.8` single-temperature softmax and 12+ uncalibrated multi-tier weights; reduced to 3 dev-tuned scalars (`lambda_prior`, `mu`, `MIN_LOG_ODDS_MARGIN`) plus bounded structural defaults; prohibited raw `%` confidence badges in the UI. |
| **F-05** | High (Yes) | **Resolved** | **§4.1, §9** (`development_plan.txt:326-354, 586-589`), **AC-7, AC-8** (`:546-551`): Strict suggest-only 1-click Apply (never auto-mutates `values.category` in Add or Edit mode); fixed non-shifting reserved slot for `CategorySuggestionChip`; auto-select/Undo deferred behind an explicit opt-in + unselected `""` category gate. See Note 4 regarding mobile slot placement. |
| **F-06** | High (Yes) | **Resolved** | **§0, §2.3, §3, §9** (`development_plan.txt:29-33, 201-206, 586-593`): Deadlocking safety throttle, excluded-dismissal accuracy metric, and FNV-1a merchant demotions completely removed; multi-purpose merchants handled cleanly by Tier 1 dominance conflict guard (`dominance < 0.75` abstains on bare merchant). |
| **F-07** | High (Yes) | **Resolved** | **§4.1, §6.1, §9** (`development_plan.txt:355-367, 425, 598-600`), **AC-8, AC-9** (`:549-553`): Removed nested `CategorizerSettingsModal`; replaced with a single compact footer toggle (`Smart suggestions: On/Off`) alongside existing footer controls in `src/app/page.tsx:299-317`; `src/hooks/useModalAccessibility.ts` remains 100% untouched. |
| **F-08** | High (Yes) | **Resolved** | **§0, §6.2, §9** (`development_plan.txt:24-50, 429-469, 581-606`): Footprint trimmed to 7 lean production files, 3 test/fixture files, and 1 optional `< 10` byte boolean preference key; all non-MVP features explicitly deferred with evidence gates, satisfying `AGENTS.md` §2 KISS/YAGNI. |
| **F-09** | Medium (No) | **Resolved / Deferred** | **§1.2, §2.2, §9** (`development_plan.txt:92-103, 140-179, 594-606`): Char 3-grams, amount buckets, and temporal features deferred behind a `>= +2 pp` held-out Macro-F1 gate without false-positive regressions; apostrophe contraction, `#\d+` and `\p{L}`-guarded trailing numeric stripping (`"7-Eleven"`, `"24 Hour Fitness"`), and English plural rules explicitly defined; unspaced CJK phrase-level limitation honestly documented. |
| **F-10** | Medium (No) | **Resolved** | **§2.4, §3, §5.1, §6.2, §8.2** (`development_plan.txt:219-221, 289-293, 375-377, 460-465, 565-577`): Lazy model build gated on `isFormOpen && enabled`; eval kept strictly in `tests/`; exact user-only vocabulary pruning (`MAX_USER_VOCAB = 4,000`, never pruning `V_prior`, recomputing `totalUser(c)`); brittle millisecond CI gates moved to non-gating `bench:categorization` (with generous `< 200 ms` CI sanity guard). |
| **F-11** | Medium (No) | **Resolved** | **§2.1, §3** (`development_plan.txt:119-124, 297-319`), **AC-4** (`:535-536`): `isUneditedSampleExpense(e) = e.id.startsWith("sample-") && e.createdAt === e.updatedAt` matches `src/lib/constants.ts:107-113` and `src/hooks/useExpenses.ts:210-222` (edited sample rows graduate cleanly); dropping `ml-feedback` eliminates the disabled `Clear all data` trap (`src/app/page.tsx:311`) and multi-key feedback desync; single boolean preference handles `StorageEvent` including `key === null`. |
| **F-12** | Low (No) | **Resolved** | **§1.1, §7 (Phase 0 & Phase 4), AC-11** (`development_plan.txt:81-84, 475-480, 515-518, 562-563`): `docs/user/managing-expenses.md` (with screenshot update note) added to Phase 4 and AC-11; dirty workspace baseline (`AGENTS.md`, `.agents/skills/orchestrate-subagents/`, `development_plan.txt`, `development_plan_review.md`) explicitly acknowledged and protected per `AGENTS.md` §6 before branching. |

---

## 3. Core Technical & Governance Verification

### 3.1 Classification Mathematics & Determinism
- **Recency weighting (§2.1)**: `isValidIsoCalendarDate()` (`src/lib/dates.ts:23`) validates `1900..2100`, covering both `src/lib/validation.ts:39,75` (`2000..2100`) and `src/lib/storage.ts:29` (`1900..2100`). Clamping `ageDays = Math.max(0, rawAgeDays)` guarantees finite weights strictly in `[0.35, 1.0]` even for year-2100 future expenses or malformed dates (`ageDays = 0 -> w = 1.0`).
- **Zhai & Lafferty Dirichlet background smoothing (§2.4)**: For any token $t$ appearing uniquely in class $c$ with effective count $k > 0$ and $0$ in class $c'$, let $N_c = \text{totalEffective}(c)$, $N_{c'} = \text{totalEffective}(c') > 0$, and $G = \sum_j N_j \ge N_c + N_{c'}$. Since $P_{bg}(t) = k/G$:
  $$P(t \mid c) > P(t \mid c') \iff \frac{G + \mu}{N_c + \mu} > \frac{\mu}{N_{c'} + \mu} \iff G N_{c'} + \mu(G - N_c) + \mu N_{c'} > 0.$$
  Every term on the right is strictly positive for all $N_c, N_{c'}, \mu > 0$, proving **unconditional immunity to Laplace denominator inversion** for unique tokens even under 95/5 or 99/1 class skew (`AC-2`).
- **Habit drift & Tier 1 dominance (§2.3)**: Because `w(e) >= 0.35`, `W_p > 0` holds for every stored `phraseKey`, and `dominance >= 0.75` mathematically implies `w1 > w2`. Single-entry custom merchants achieve immediate 1-shot recall (`dominance = 1.0`); an old 1-year-old entry (`w = 0.35`) requires 2 recent reclassified entries (`2.0 / 2.35 = 0.851`) to flip cleanly after abstaining on the first conflict (`1.0 / 1.35 = 0.741`).
- **Determinism**: Explicit `referenceDate`, shallow-copied deterministic sort (`date DESC, updatedAt DESC, id ASC`) for the 2,000-expense cap, binary `Set<string>` token deduplication, ES6 `Map`/`Set` storage (prototype-pollution safe), and deterministic `EXPENSE_CATEGORIES` tie-break order. (See Note 3 for ensuring order-invariance on Tier 1 display snippets and vocabulary pruning ties.)

### 3.2 Edge-Case & Abstention Verification
- **Empty history (`N_user = 0`)**: `logPrior(c)` evaluates identically across all 6 categories (`0.35 * ln(2/12)`), `totalEffective(c) = totalPrior(c) > 0` for every class, Tier 1 is empty, and Tier 2 predicts purely from cold-start priors (`source: "prior"`).
- **Unknown (OOV) tokens**: Absent from $V = V_{\text{prior}} \cup V_{\text{user}}$, so strictly skipped (`0` contribution to every class). If $|T_{\text{known}}(x)| = 0$, returns `null`. Mixed known + unseen tokens score solely on known tokens.
- **Empty / `< 2` chars / numeric-only / punctuation-only**: `phraseKey` requires length `>= 2` and at least one `\p{L}`; word tokens discard length `< 2` and `/^\p{N}+$/u`. Both tiers abstain (`null`).
- **Ambiguous phrases & insufficient evidence**: Conflicting exact phrases (`dominance < 0.75`, `count >= 2`) abstain in Tier 1 Case B; Tier 2 exact ties (`margin = 0`) and low-margin inputs (`margin < MIN_LOG_ODDS_MARGIN`) abstain (`null`). (See Note 1 for guarding against class-prior-only wins under extreme skew.)

### 3.3 Model Rebuilding, Invalidation, & Exact Unlearning
Verified directly against `src/hooks/useExpenses.ts`:
- `tryAddExpense` (`:173`), `updateExpense` (`:211-223`), `deleteExpense` (`:230-231`), `clearAllExpenses` (`:237`), `loadSampleData` (`:241-242`), and cross-tab `storage` events (`:108-118`) all persist first and update `expenses` React state with a **new array reference**.
- Failed `tryAddExpense` / `updateExpense` calls leave `expenses` unchanged.
- Wiring `useCategorizer(expenses, isFormOpen)` with `useMemo` keyed on `(expenses, enabled, isFormOpen, referenceDate)` guarantees lazy builds (zero work while closed or on SSR) and immediate invalidation on every mutation. With zero persisted model weights or feedback logs, removed records cannot influence subsequent predictions.

### 3.4 Evaluation Isolation & Acceptance Criteria Readiness
- **Dataset isolation**: Both `tests/fixtures/categorization-dev.ts` and frozen `tests/fixtures/categorization-holdout.ts` live outside `src/`, guaranteeing zero bundle leakage. The disjointness protocol (zero shared custom merchant names or exact descriptions, locked parameters prior to holdout run, automated disjointness assertion) directly prevents tuning-on-the-test-set leakage.
- **Acceptance criteria (`§8.1` vs `§8.2`)**: `AC-1` through `AC-11` are concrete, objective, deterministic, and implementation-ready. Moving hardware-sensitive latency targets (`< 2 ms`, `< 15 ms`), bundle target (`< 8 kB`), and aspirational quality metrics (`>= 85%` selective precision, `>= 0.78` Macro-F1) into non-gating `§8.2` reporting (`bench:categorization` / `next build`) prevents flaky CI failures while preserving quantitative accountability.

### 3.5 Compatibility, Accessibility, Storage, & Workspace Governance
- **Existing behavior & storage compatibility**: `src/types/expense.ts`, `src/lib/storage.ts`, `src/lib/validation.ts`, `src/lib/analytics/*`, `src/lib/export/*`, `src/hooks/useExpenses.ts`, `src/hooks/useModalAccessibility.ts`, `src/components/Header.tsx`, and `"expense-tracker:v1:expenses"` remain 100% untouched. New `ExpenseFormModal` props are optional; the single optional boolean preference key (`"expense-tracker:v1:smart-categorization-enabled"`, `< 10` bytes) uses best-effort `try/catch` and cannot block Expense CRUD on `QuotaExceededError`.
- **Accessibility**: Zero nested modals (`useModalAccessibility.ts` global `Escape`/`Tab` listeners remain unconflicted); native `<button type="button">` controls; deduplicated `aria-live="polite"` announcements; zero vertical shift of Category buttons (`AC-8`, `AC-9`).
- **Pre-existing uncommitted workspace changes & governance**: Directly verified via `git status --short` on `main` (`767eda8`):
  - `M AGENTS.md` (12 insertions)
  - `?? .agents/skills/orchestrate-subagents/`
  - `?? exercises/01-expense-tracker/development_plan.txt`
  - `?? exercises/01-expense-tracker/development_plan_review.md`
  - (plus this newly written `exercises/01-expense-tracker/development_plan_verification.md`)
  - Rev 2 (`§1.1`, Phase 0) explicitly identifies these files and mandates preserving them per `AGENTS.md` §6 before creating `feature/ml-expense-categorization` from `767eda8`, while correctly retaining Standard Feature Development (no SDD initialized in `exercises/01-expense-tracker`, confirmed via `docs/engineering-workflow-and-sdd.md:50`).

---

## 4. Non-Blocking Implementation Notes (Apply During Phases 0–3)

None of the following block starting implementation, nor do they expand MVP scope; they are concise, high-value engineering guards to apply cleanly while coding:

1. **Require positive lexical advantage before emitting a Tier 2 suggestion (§2.4, AC-7)**:
   Under extreme class skew (e.g., 950 `Food` vs. 5 `Shopping`), `logPrior(Food) - logPrior(Shopping)` can exceed `MIN_LOG_ODDS_MARGIN = 0.70` by itself. If a description contains only known tokens that are neutral or slightly favor `Shopping` (`adv(t) <= 0`), `Food` can clear the margin threshold purely on class frequency—leaving zero tokens with `adv(t) > 0` for the explanation required by `AC-7`. In `model.ts`, require at least one token with `adv(t) > 0` (and net lexical support $\sum_{t \in T_{\text{known}}} \text{adv}(t) > 0$) before returning a Tier 2 suggestion; otherwise abstain (`null`).
2. **Exact scope of Guarantee #2 vs. `AC-2` (§2.4)**:
   As proven in §3.1, `P(t | c) > P(t | c')` holds unconditionally whenever `t` is unique to class `c` (matching `AC-2` exactly). If `t` also has very high frequency in a third class `c''`, a tiny zero-count class `c'` can legitimately shrink closer to `P_bg(t)` than a huge class `c` with count `1` (while `c''` still easily wins). Keep unit tests aligned to the exact `AC-2` unique-token invariant.
3. **Deterministic tie-breakers & normalized curated-phrase keys (§2.2–2.4)**:
   - Select Tier 1's "latest trimmed display snippet" by `(date DESC, updatedAt DESC, id ASC)` (not array order) and tie-break vocabulary pruning (`MAX_USER_VOCAB`) by token string order so `trainCategorizer` is 100% input-order-invariant.
   - Normalize curated 2-word phrases in `priors.ts` through the exact same per-word plural normalizer used at inference (e.g., `"trader joes"` -> `"trader_joe"`, `"whole foods"` -> `"whole_food"`). Also note that `len >= 5 && endsWith("ies") -> "y"` transforms `"movies"` into `"movy"` (distinct from `"movie"`); preserve clean human-readable display tokens (or handle `movie`/`cookie` stems cleanly) so the chip never displays `Based on "movy"`.
   - Pick one canonical type name (`TrainCategorizerOptions`, unifying line 112 `TrainOptions` and line 433 `TrainCategorizerOptions`), and export a pure scoring helper (or internal scores accessor for `tests/`) so `tests/categorization.test.ts` can compute Brier score / negative log-loss without exposing raw percentages to the UI.
4. **Zero-shift mobile layout & midnight `referenceDate` refresh (§3, §4.1)**:
   - For `AC-8`, implement the reserved fixed-height `CategorySuggestionChip` slot **directly below the Category button grid** (rather than inline on the Category header row), ensuring narrow mobile viewports (`320–375 px`) cannot wrap and shift the Category buttons vertically.
   - Ensure the footer action container in `src/app/page.tsx:299` wraps cleanly (`flex-wrap justify-center`) on mobile with the third control (`Smart suggestions: On/Off`).
   - Compute `referenceDate = getTodayLocalISO()` when `isFormOpen` opens so long-lived tabs crossing midnight never evaluate stale dates.
5. **Clean branch isolation for pre-existing uncommitted files (Phase 0)**:
   - Because `main` currently carries local edits to `AGENTS.md` and untracked files (`.agents/skills/orchestrate-subagents/` and the `development_plan*` artifacts), either create a clean sibling Git worktree at `767eda8` (`git worktree add ../expense-tracker-categorization -b feature/ml-expense-categorization 767eda8`) or explicitly stage only feature files by path on `feature/ml-expense-categorization` so none of the pre-existing uncommitted files are lost or accidentally committed to the feature branch.

---

## 5. Final Verdict

### Verdict: **GO**

The revised `development_plan.txt` (Rev 2) resolves all 12 findings (`F-01` through `F-12`) from `development_plan_review.md`, establishes mathematically sound and deterministic 2-tier categorization with exact unlearning, enforces leakage-free disjoint evaluation with ablations, preserves existing LedgerFlow behavior/accessibility/storage contracts, respects KISS/YAGNI scope discipline, and protects pre-existing uncommitted workspace changes under `AGENTS.md` governance. Implementation may proceed to Phase 0 with zero remaining blockers, incorporating the 5 minor non-blocking implementation guards noted in Section 4.
