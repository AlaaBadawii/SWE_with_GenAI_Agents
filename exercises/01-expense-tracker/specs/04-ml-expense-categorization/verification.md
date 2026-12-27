# Verification Strategy & Traceability: `04-ml-expense-categorization`

- **Feature ID**: `04-ml-expense-categorization`
- **Revision**: `1.0`
- **Status**: `Approved` (2026-12-27)
- **Governing Gates**: [`../review-gates.md`](../review-gates.md)

---

## 1. Measurable Acceptance Criteria (`AC-1` – `AC-11`, Hard CI / Definition-of-Done Gates)

### Correctness & Mathematical Guarantees
- **AC-1 (Determinism & Bounded Recency)**: `trainCategorizer` and `predictCategory` are pure, input-order-invariant (`VN-3`), and deterministic for an explicit `referenceDate`. Future dates up to year `2100` and invalid calendar dates never throw, never produce `NaN`, and always yield recency weights strictly in `[0.35, 1.0]`.
- **AC-2 (OOV Skipping & Class-Imbalance Invariance)**: Unseen (OOV) tokens are skipped (`0` score contribution). Under 95/5 class imbalance, a single-occurrence token unique to the majority class strictly outscores empty/minority classes (`P(t | c) > P(t | c')` unconditionally — `VN-2`).
- **AC-3 (Exact Unlearning & Zero Feedback Storage)**: Deleting an expense, editing an expense, clearing all expenses, or loading sample data immediately removes all influence of removed records on the next prediction. Zero `ml-feedback`, confusion-matrix, or FNV-1a demotion keys exist in code or `localStorage`.
- **AC-4 (Sample Data Isolation & Edited Graduation)**: Unedited `sample-*` records (`id.startsWith("sample-") && createdAt === updatedAt`) are excluded from personal training; user-edited `sample-*` records (`updatedAt !== createdAt`) are included.
- **AC-5 (Abstention Safety & Lexical Support Guard)**: Empty strings, `< 2`-char strings, numeric/punctuation-only strings, unseen gibberish, exact Tier 2 ties, low-margin predictions (`margin < MIN_LOG_ODDS_MARGIN`), conflicting bare personal merchants (`dominance < 0.75 && totalCount >= 2`), and class-prior-only wins with no positive-advantage token (`adv(t) <= 0` or `lexicalAdv <= 0` — `VN-1`) all return `null`.
- **AC-6 (Disjoint Evaluation & Ablation Rigor)**: `tests/fixtures/categorization-dev.ts` and frozen `tests/fixtures/categorization-holdout.ts` live strictly under `tests/` and pass an automated disjointness assertion (zero shared custom merchant names or exact descriptions). In chronological prequential evaluation, Full MVP beats Prior-only Baseline A on personal merchants, matches or beats Prior + Exact Memory Baseline B on unseen/partial-overlap descriptions, and achieves 1-shot recall on unanimous repeated custom merchants.

### UX, Control, & Accessibility
- **AC-7 (Suggest-Only & Plain-Language Explanations)**: Typing or editing Description NEVER auto-mutates `values.category` in Add or Edit mode. Zero raw `%` confidence numbers appear in the UI. Every displayed suggestion includes a clean, human-readable plain-language reason (`VN-1`, `VN-3`).
- **AC-8 (Zero Layout Shift & Zero Nested Modals)**: `CategorySuggestionChip` renders inside a reserved fixed-height row directly below the Category button grid (`VN-4`), causing zero vertical movement of Category buttons on desktop and mobile (`320–375 px`) when suggestions appear or clear. Zero nested modals exist (`src/hooks/useModalAccessibility.ts` diff is empty).
- **AC-9 (User Control & Keyboard / Screen-Reader Accessibility)**: Footer toggle (`Smart suggestions: On/Off`) cleanly disables/enables model builds and suggestions (wrapping cleanly on mobile — `VN-4`). Native `<button type="button">` Apply/Dismiss/Toggle controls, `Tab`/`Shift+Tab` focus trap, `Enter`, `Escape`, and deduplicated `aria-live="polite"` announcements work cleanly.

### Security, Privacy, & Regression Safety
- **AC-10 (Privacy, Security, & Storage Resilience)**: Zero network requests, zero new runtime npm dependencies, ES6 `Map`/`Set` prototype-pollution safety (`"__proto__"`, `"constructor"`, `"toString"`), 500-char ReDoS normalization cap, deterministic user-only `MAX_USER_VOCAB` pruning (`VN-3`), and non-blocking best-effort preference storage (`QuotaExceededError` & SSR safe, cross-tab `StorageEvent` aware).
- **AC-11 (Full Regression, Build, Contract, & Documentation Parity)**: All 81 existing baseline tests plus all new categorization and integration tests pass via `npm test`; `npm run typecheck`, `npm run lint`, and `npm run build` pass with 0 errors; untouched shared contracts (`CTR-06`) have zero breaking changes; affected documentation (including `docs/user/managing-expenses.md` field order & screenshot note) is updated accurately.

---

## 2. Non-Gating Experimental Quality & Performance Targets (Measured & Reported)

Tracked via `npm run bench:categorization` and `npm run build` output—never flaky CI hard failures (CI unit test uses only a generous `< 200 ms` 1,000-expense rebuild sanity check):
- Holdout Selective Precision (non-null predictions): target `>= 85%` (with `>= 65%` coverage on mature stream).
- Holdout Mature Macro-F1 (second half of prequential stream): target `>= 0.78`.
- Holdout Learning Gain vs. Prior-only Baseline A: target `>= +10 pp` on personal/out-of-lexicon merchants.
- Brier score and negative log-loss (via `scoreCategories`, `VN-3`): logged for Baseline A, Baseline B, and Full MVP.
- Runtime latency (`bench:categorization`): target p95 `predictCategory` `< 2 ms`, `trainCategorizer(1,000)` `< 15 ms`.
- Production bundle impact (`next build`): target First Load JS delta `< 8 kB` gzipped (measured & reported against verified build baseline).

---

## 3. Disjoint Evaluation & Ablation Protocol

1. **Fixtures (`tests/fixtures/`)**:
   - `categorization-dev.ts` (`~120–150` expenses): used solely to refine `priors.ts` and tune `(lambda_prior, mu, MIN_LOG_ODDS_MARGIN)`.
   - `categorization-holdout.ts` (`~180–220` expenses, **FROZEN**): strictly disjoint custom merchant names and exact descriptions (enforced by automated test assertion); covers all 6 categories, out-of-lexicon personal merchants, ambiguous/conflicting merchants (`"Venmo"`, `"Target"`) and gibberish, extreme ~85% Food class imbalance slice, and mid-stream habit drift.
2. **Prequential Test-Then-Train Loop**:
   - For `t = 1..M`: train strictly on `expenses[0..t-1]` with `referenceDate = expenses[t].date`, evaluate prediction/abstention and `scoreCategories` on `expenses[t]`, then advance.
3. **Mandatory Ablation Comparisons (Reported on Dev & Frozen Holdout)**:
   - **Baseline A**: Tier 2 Cold-Start Prior Only (`N_user = 0` fixed).
   - **Baseline B**: Cold-Start Prior + Tier 1 Exact Phrase Memory Only (no NB learning).
   - **Candidate**: Full MVP (Tier 1 Exact Phrase Memory + Tier 2 Unified NB).

---

## 4. Runtime Browser QA Checklist (Phase 4)

- [ ] Cold start (empty or unedited sample dataset): typing `"Electricity bill"` suggests `Bills` with plain-language token reason, no `%` number, and zero auto-selection of Category.
- [ ] 1-shot personal merchant recall: add `"Joe's Bagels"` as `Food`, reopen Add modal, type `"Joe's Bagels #12"` -> suggests `Food` (`Matches past "Joe's Bagels"`).
- [ ] Zero layout shift: Category buttons stay completely stationary vertically on desktop and 375px mobile viewport as chip appears/updates/dismisses.
- [ ] Suggest-only & Edit mode safety: typing in Add or Edit mode never silently changes `values.category`; clicking `Apply` selects suggested category; clicking `×` dismisses until category/description materially changes.
- [ ] Exact unlearning: delete `"Joe's Bagels"`, reopen Add modal -> prior personal recall is gone immediately; verify `localStorage` contains zero `ml-feedback` keys.
- [ ] Clear All & Load Sample Data: resets classifier to pure cold-start; editing one sample item graduates only that edited item into personal history.
- [ ] Footer toggle & cross-tab sync: clicking `Smart suggestions: Off` immediately hides suggestions and persists `"false"`; toggling in another tab syncs via `StorageEvent`.
- [ ] Modal accessibility: `Escape` closes `ExpenseFormModal` cleanly; `Tab`/`Shift+Tab` focus trap cycles properly across Amount, Date, Description, Category buttons, Apply/Dismiss chip buttons, Cancel, and Submit.

---

## 5. End-to-End Traceability Matrix

| Requirement / Contract | Review Finding(s) | Verification Note(s) | Acceptance Criterion | Verification Test / Check |
| :--- | :--- | :--- | :--- | :--- |
| `FR-01` (Eligibility, window cap, recency clamp) | `F-01`, `F-11` | `VN-3` | `AC-1`, `AC-4` | `tests/categorization.test.ts`: year-2100 clamp, invalid date fallback, 2000-row cap, input-order invariance, unedited vs. edited `sample-*` |
| `FR-02` (Tokenizer, phraseKey, plurals, curated phrases) | `F-01`, `F-09` | `VN-3` | `AC-5`, `AC-10` | `tests/categorization.test.ts`: `"Trader Joe's #412"`, `"7-Eleven"`, `"24 Hour Fitness"`, `"office"`/`"coffee"`, plurals/readable display, CJK phrase-level, `__proto__`, 500-char cap |
| `FR-03` (Tier 1 exact memory short-circuit & conflict guard) | `F-01`, `F-06` | `VN-3` | `AC-1`, `AC-5`, `AC-6` | `tests/categorization.test.ts`: 1-shot recall, no double-counting, deterministic snippet, conflicting `"Venmo"`/`"Target"` abstention, `"Target groceries"` fallthrough, drift flip |
| `FR-04` (Compile-checked priors, Dirichlet pseudo-counts, vocab cap) | `F-01`, `F-04`, `F-10` | `VN-3` | `AC-1`, `AC-2`, `AC-10` | `tests/categorization.test.ts`: 6-category coverage, normalized curated phrases, `MAX_USER_VOCAB` user-only deterministic pruning & exact total recomputation |
| `FR-05` (Zhai-Lafferty smoothing, OOV skip, damped prior, margin & lexical guard) | `F-01`, `F-04` | `VN-1`, `VN-2`, `VN-3` | `AC-2`, `AC-5`, `AC-7` | `tests/categorization.test.ts`: OOV skipping, 95/5 unique-token invariance, exact tie abstention, margin gate, 95/5 weak-text lexical-support abstention (`adv > 0`), clean reasons |
| `FR-06` (Lazy rebuild & exact unlearning) | `F-03`, `F-10`, `F-11` | `VN-4` | `AC-3`, `AC-9` | `tests/categorization.test.ts` & `tests/integration.test.ts`: lazy skip when inactive, delete/edit/clear/sample-reload unlearning, zero feedback storage keys, midnight `referenceDate` refresh |
| `FR-07`, `FR-08` (Field reorder, suggest-only 150 ms debounce, manual-select tracking) | `F-05`, `F-12` | — | `AC-7`, `AC-11` | Component/logic checks + Runtime QA + `docs/user/managing-expenses.md` update audit |
| `FR-09`, `FR-10`, `FR-11` (Zero-shift chip below grid, footer toggle, accessibility) | `F-04`, `F-05`, `F-07` | `VN-4` | `AC-7`, `AC-8`, `AC-9` | Runtime QA (desktop + 375px mobile zero shift, footer wrap, `Escape`/`Tab`, `aria-live`, no `%` rendered) + empty diff on `useModalAccessibility.ts` |
| `FR-12`, `CTR-03` (Optional preference key & cross-tab sync) | `F-03`, `F-11` | — | `AC-10`, `AC-11` | `tests/categorization.test.ts`: SSR guard, `QuotaExceededError` non-blocking fallback, `StorageEvent` (`key === STORAGE_KEY` & `key === null`) |
| `NFR-01`–`NFR-05`, `CTR-01`–`CTR-06` (Lean MVP footprint, zero deps/network, untouched contracts) | `F-08`, `F-10` | `VN-3` | `AC-10`, `AC-11` | File/diff audit (7 prod + 3 test files, 0 new runtime deps, untouched `CTR-06` modules), `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` |
| `NFR-06` (Disjoint dev/holdout fixtures, ablations, Brier/log-loss) | `F-02`, `F-10` | `VN-3` | `AC-6` | `tests/categorization.test.ts`: automated dev/holdout disjointness assertion, prequential Baseline A / B / Full MVP ablations, `scoreCategories` Brier/log-loss |
| `NFR-07` (Worktree & dirty-workspace governance) | `F-12` | `VN-5` | `AC-11` | Git branch/worktree audit (`feature/ml-expense-categorization` from `767eda8`, main workspace uncommitted files preserved) |
