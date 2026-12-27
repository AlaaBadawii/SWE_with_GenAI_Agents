# Implementation Plan & Tasks: `04-ml-expense-categorization`

- **Feature ID**: `04-ml-expense-categorization`
- **Revision**: `1.0`
- **Status**: `Verified` (2026-12-27)
- **Approved Scope Reference**: [`../../development_plan.txt`](../../development_plan.txt) §6–§7

> Implementation MUST NOT begin until this specification is explicitly marked `Approved` per [`../sdd-protocol.md`](../sdd-protocol.md).

---

## 1. Exact MVP File Footprint

### New Production Files (7)
1. `src/types/categorization.ts`
2. `src/lib/categorization/tokenizer.ts`
3. `src/lib/categorization/priors.ts`
4. `src/lib/categorization/model.ts`
5. `src/lib/categorization/index.ts`
6. `src/hooks/useCategorizer.ts`
7. `src/components/CategorySuggestionChip.tsx`

### New Test & Evaluation Files (3 — Strictly Outside `src/`)
1. `tests/fixtures/categorization-dev.ts`
2. `tests/fixtures/categorization-holdout.ts`
3. `tests/categorization.test.ts` *(plus optional non-gating benchmark entry script `tests/bench-categorization.ts` if invoked by `bench:categorization`)*

### Minimally Modified Existing Files (4)
1. `src/components/ExpenseFormModal.tsx`
2. `src/app/page.tsx`
3. `package.json`
4. `tests/integration.test.ts`

### Documentation Files to Update in Phase 4
1. `README.md`
2. `docs/dev/architecture.md`
3. `docs/dev/data-model-and-storage.md`
4. `docs/user/managing-expenses.md` *(new field order `[Amount & Date] -> [Description] -> [Category]` + screenshot refresh note)*
5. Concise developer & user smart categorization guide(s) matching verified implementation behavior

---

## 2. Phased Implementation Task Breakdown (`TASK-01` – `TASK-12`)

### Phase 0 — Governance & Approved Spec Gate
- **TASK-01 — Confirm Approved Spec & Clean Baseline**:
  - Confirm `specs/04-ml-expense-categorization/README.md` status is `Approved` on `feature/ml-expense-categorization` in the isolated worktree (`/home/alaabadawii/learning-labs/SWE_with_GenAI_Agents-ml-expense-categorization`, branched from `767eda8`, preserving all pre-existing uncommitted files in the main workspace — `VN-5`).
  - Re-confirm baseline checks pass (`npm test`, `npm run typecheck`, `npm run lint`).

### Phase 1 — Domain Types, Tokenizer, & Cold-Start Priors
- **TASK-02 — Define Types (`src/types/categorization.ts`)**:
  - Implement `CTR-01` using canonical `TrainCategorizerOptions`, `CategorySuggestion`, `SuggestionSource`, `CategorizerModel`, `PriorTerm`, and `CategoryScoreBreakdown` (`VN-3`).
- **TASK-03 — Implement Tokenizer (`src/lib/categorization/tokenizer.ts`)**:
  - Implement `FR-02`: 500-char length cap, NFKD diacritic stripping, lowercase, internal apostrophe contraction, `#\d+` stripping, `\p{L}`-guarded trailing pure-digit stripping, `phraseKey` validation, stoplist, ASCII plural normalization with clean readable display labels (`VN-3`), curated 2-word phrase emission, `Set<string>` deduplication, ES6 `Map`/`Set` only.
- **TASK-04 — Author Compile-Checked Cold-Start Priors (`src/lib/categorization/priors.ts`)**:
  - Implement `FR-04` (`COLD_START_PRIORS: Record<ExpenseCategory, readonly PriorTerm[]>`), balanced baseline mass across all 6 categories, normalized through `normalizePriorTerm` (`VN-3`), plus compiled `CURATED_PHRASES` set.

### Phase 2 — 2-Tier Classifier, Disjoint Fixtures, & Ablation Harness
- **TASK-05 — Implement 2-Tier Model & Barrel (`src/lib/categorization/model.ts`, `index.ts`)**:
  - Implement `FR-01`, `FR-03`, `FR-04`, `FR-05`, `CTR-02`: eligibility filter (`isUneditedSampleExpense`), deterministic window cap (`2,000`), clamped UTC recency weight (`[0.35, 1.0]`), deterministic Tier 1 snippet selection (`date DESC, updatedAt DESC, id ASC` — `VN-3`), Tier 1 short-circuit & conflict guard, deterministic `MAX_USER_VOCAB` (`4,000`) user-only pruning with exact `totalUser(c)` recomputation (`VN-3`), Zhai & Lafferty Dirichlet background smoothing, OOV skipping, damped class prior (`gamma = 0.35`, `alpha_c = 2.0`), margin gate (`0.70`), lexical-support guard (`adv(t) > 0` & `lexicalAdv > 0` — `VN-1`), qualitative explanations, and `scoreCategories` helper (`VN-3`).
- **TASK-06 — Author Disjoint Dev & Frozen Holdout Fixtures (`tests/fixtures/`)**:
  - Author `tests/fixtures/categorization-dev.ts` (`~120–150` expenses) and refine `priors.ts` + tune `(lambda_prior, mu, MIN_LOG_ODDS_MARGIN)` strictly on dev.
  - Lock hyperparameters and author strictly disjoint `tests/fixtures/categorization-holdout.ts` (`~180–220` expenses, zero overlapping custom merchant names or exact descriptions, covering all 6 categories, out-of-lexicon personal merchants, ambiguous/conflicting merchants & gibberish, ~85% Food class skew, and mid-stream habit drift). Do NOT inspect holdout to cherry-pick keywords into `priors.ts`.
- **TASK-07 — Build Comprehensive Unit, Security, Unlearning, & Evaluation Suite (`tests/categorization.test.ts`)**:
  - Cover tokenizer edge cases (`"office"` vs `"coffee"`, `"Trader Joe's #412"`, `"7-Eleven"`, `"24 Hour Fitness"`, plurals/readable reasons, CJK phrase-level behavior, `__proto__`/`constructor`/`toString`, 10,000-char ReDoS cap).
  - Cover mathematical & unlearning invariants (`AC-1`–`AC-6`, `VN-1`–`VN-3`): deterministic order-invariance, year-2100 date clamping, invalid date fallback, OOV skipping, 95/5 unique-token imbalance safety, lexical-support guard under 95/5 skew, exact unlearning on delete/edit/clear/sample-reload, unedited vs. edited `sample-*` handling, conflicting merchant abstention, vocab cap pruning invariance, automated dev/holdout disjointness assertion, prequential Baseline A / Baseline B / Full MVP ablations, Brier/log-loss reporting, and preference storage SSR/`QuotaExceededError`/cross-tab `StorageEvent` behavior.

### Phase 3 — Lazy Hook & Non-Shifting Suggest-Only UI
- **TASK-08 — Implement Lazy Hook (`src/hooks/useCategorizer.ts`)**:
  - Implement `FR-06`, `FR-12`, `CTR-03`: lazy `useMemo` model build only when `isActive && enabled`, refresh `referenceDate = getTodayLocalISO()` on modal open (`VN-4`), best-effort single boolean preference persistence + cross-tab `StorageEvent` sync (including `event.key === null`).
- **TASK-09 — Implement Non-Shifting Chip (`src/components/CategorySuggestionChip.tsx`)**:
  - Implement `FR-09`, `FR-11`, `CTR-04`: reserved fixed-height slot, qualitative-only chip (zero `%` strings), native `<button type="button">` Apply/Dismiss with `aria-label`s and focus rings, deduplicated `aria-live="polite"` `sr-only` announcer.
- **TASK-10 — Integrate Into `ExpenseFormModal.tsx` & `page.tsx`**:
  - Update `src/components/ExpenseFormModal.tsx` (`FR-07`, `FR-08`, `FR-09`, `CTR-04`): reorder Description above Category, add optional props, 150 ms debounced suggest-only state, manual-selection tracking, dismiss reset logic, and mount `CategorySuggestionChip` in the reserved fixed-height row **directly below the Category button grid** (`VN-4`).
  - Update `src/app/page.tsx` (`FR-10`, `CTR-05`): wire `useCategorizer(expenses, isFormOpen)`, pass optional props to `ExpenseFormModal`, add compact footer `Smart suggestions: On/Off` toggle with `flex-wrap justify-center` (`VN-4`).

### Phase 4 — Integration, Verification Gates, Runtime QA, & Documentation
- **TASK-11 — Wire Integration Tests, Scripts, & Quality Gates**:
  - Update `tests/integration.test.ts` to verify categorizer never mutates `Expense[]`, preserves Analytics + Export parity, and isolates unedited `sample-*` rows.
  - Update `package.json` (`test:categorization`, `test`, optional non-gating `bench:categorization`).
  - Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` (record actual gzipped First Load JS delta), and optional `bench:categorization` (log p50/p95 timings & holdout metrics).
  - Execute full runtime browser QA checklist (`verification.md` §4).
- **TASK-12 — Update Documentation & Final Conformance Audit**:
  - Update `README.md`, `docs/dev/architecture.md`, `docs/dev/data-model-and-storage.md`, `docs/user/managing-expenses.md` (new field order + screenshot refresh note), and concise smart categorization docs grounded in verified implementation.
  - Review full `git diff` confirming untouched modules (`CTR-06`), zero unrelated changes, and complete Gate 3 conformance before issuing final report (no unauthorized merge/push).

---

## 3. Task Completion Record (2026-12-27)

| Task ID | Status | Delivered Artifact(s) / Evidence |
| :--- | :---: | :--- |
| `TASK-01` | Done | Human approval recorded; scoped spec commit `da1ae82`; baseline build captured (`40.3 kB` / `127 kB` First Load JS) |
| `TASK-02` | Done | `src/types/categorization.ts` (`CTR-01`, canonical `TrainCategorizerOptions`) |
| `TASK-03` | Done | `src/lib/categorization/tokenizer.ts` (`FR-02`, `NFR-02`, `VN-3`, ES5-target-compatible `RegExp`) |
| `TASK-04` | Done | `src/lib/categorization/priors.ts` (`FR-04`, balanced 6-category compile-checked priors + `CURATED_PHRASES`) |
| `TASK-05` | Done | `src/lib/categorization/model.ts`, `src/lib/categorization/index.ts` (`FR-01`, `FR-03`–`FR-05`, `VN-1`–`VN-3`) |
| `TASK-06` | Done | `tests/fixtures/categorization-dev.ts` (`132` items, tuned & locked) and frozen disjoint `tests/fixtures/categorization-holdout.ts` (`192` items + adversarial slices) |
| `TASK-07` | Done | `tests/categorization.test.ts` (`18/18` passing) and `tests/bench-categorization.ts` |
| `TASK-08` | Done | `src/hooks/useCategorizer.ts` (`FR-06`, `FR-12`, `CTR-03`, `VN-4`) |
| `TASK-09` | Done | `src/components/CategorySuggestionChip.tsx` (`FR-09`, `FR-11`, `CTR-04`, fixed `36 px` slot) |
| `TASK-10` | Done | `src/components/ExpenseFormModal.tsx` (reordered, suggest-only, fixed slot below Category grid) and `src/app/page.tsx` (lazy wiring + wrapped footer toggle) |
| `TASK-11` | Done | `tests/integration.test.ts` (`9/9` passing), `package.json`, `npm test` (`101/101`), `typecheck`, `lint`, `next build` (`+6.0 kB` First Load JS), `bench:categorization`, and desktop/mobile runtime QA |
| `TASK-12` | Done | Updated `README.md`, `docs/dev/architecture.md`, `docs/dev/data-model-and-storage.md`, `docs/user/managing-expenses.md`, added `docs/dev/smart-categorization.md`, and audited full diff |
