# Independent Senior Engineering & ML Implementation Review: `04-ml-expense-categorization`

- **Feature**: `04-ml-expense-categorization` — Smart Expense Categorization (Client-Side 2-Tier MVP)
- **Reviewed Range**: `767eda8` (baseline `main`) → `150d774` (`HEAD` on `feature/ml-expense-categorization`)
- **Worktree Audited**: `/home/alaabadawii/learning-labs/SWE_with_GenAI_Agents-ml-expense-categorization`
- **Target Project**: `exercises/01-expense-tracker` (LedgerFlow Personal Expense Tracker)
- **Authoritative Basis Inspected**: Root `AGENTS.md`, project `AGENTS.md`, `specs/*.md`, `specs/04-ml-expense-categorization/{README,spec,contracts,tasks,verification}.md`, `development_plan.txt`, `development_plan_review.md`, `development_plan_verification.md`, and complete implementation/test diff
- **Reviewer Role**: Independent Senior Software Engineer & Senior Machine Learning Engineer
- **Application Code Modified / Branches Merged / Remote Pushed**: None
- **Final Integration Verdict**: **GO** (0 Critical, 0 High, 3 Medium non-blocking hardening findings, 5 Low polish/hygiene findings)

---

## 1. Executive Summary

An independent, line-by-line audit and full local reproduction of `feature/ml-expense-categorization` (`767eda8..150d774`) confirms that the implementation faithfully delivers the approved MVP specification (`specs/04-ml-expense-categorization/`, Revision `1.0`) with **zero Critical or High defects**, **zero breaking changes to shared contracts**, and **clean reproduction of all automated checks**.

Key verified strengths:
1. **Mathematically Sound, Numerically Stable, Deterministic Engine**: The 2-tier architecture (`src/lib/categorization/{tokenizer,priors,model}.ts`) avoids incompatible score scales, eliminates Tier 1/Tier 2 double-counting, skips OOV tokens cleanly, clamps future recency dates up to year `2100`, enforces deterministic sorting/pruning/tie-breaking, and guarantees strictly finite log-likelihoods and softmax probabilities.
2. **Exact Instant Unlearning & Privacy**: Zero persisted ML weights, zero feedback ring buffers, zero FNV-1a demotions, and zero network calls. `Expense[]` is the sole model source of truth; only one optional `< 10` byte boolean preference key (`expense-tracker:v1:smart-categorization-enabled`) is stored with best-effort `try/catch`.
3. **Preserved Contracts & Lean Footprint**: All untouched modules in `CTR-06` (`src/types/expense.ts`, `src/lib/storage.ts`, `src/lib/validation.ts`, `src/lib/analytics/*`, `src/lib/export/*`, `src/hooks/useExpenses.ts`, `src/hooks/useModalAccessibility.ts`, `src/components/Header.tsx`, `tsconfig.json`) show an empty diff. Zero new runtime npm dependencies were added, and production First Load JS increased by `+6.0 kB` (`127 kB → 133 kB`, within the `< 8 kB` target).
4. **Suggest-Only, Zero-Shift UX**: `ExpenseFormModal.tsx` never auto-mutates `values.category`, reserves a fixed `36 px` (`h-9`) suggestion slot directly below the Category grid, avoids nested modals, and exposes a responsive footer `Smart suggestions: On/Off` toggle.

Three **Medium (non-blocking)** findings and five **Low** findings were identified during forensic inspection—most notably:
- The unit test meant to exercise the `VN-1` lexical-support guard (`tests/categorization.test.ts:417-449`) does not actually trigger `model.ts:528` (though independent probing confirmed `model.ts:516-535` itself works as specified).
- `tier2Brier` and `tier2LogLoss` in `tests/bench-categorization.ts:127-156` average over non-identical item subsets across ablation modes (`probCount = 78` vs `60` vs `115` on holdout), making cross-mode calibration comparisons non-equivalent.
- The frozen holdout corpus is clean and strictly disjoint from dev, but synthetic and low-noise (6 personal merchant names also contain prior keywords despite the comment at `categorization-holdout.ts:39`), so its `99.4%` selective precision / `0.977` Macro-F1 should not be interpreted as live-user accuracy.

None of these findings compromise runtime correctness, privacy, unlearning, accessibility compliance, or contract stability; the branch is **GO** for integration.

---

## 2. Independently Reproduced Verification Matrix & Epistemic Audit

### 2.1 Directly Reproduced Checks on `150d774` (Executed During This Review)

| Check | Command | Observed Result | Status |
| :--- | :--- | :--- | :---: |
| Core & storage tests | `npm run test:core` | `26 / 26` pass (`0` fail) | **Pass** |
| Export tests | `npm run test:export` | `24 / 24` pass (`0` fail) | **Pass** |
| Analytics tests (+ `tsc`) | `npm run test:analytics` | `24 / 24` pass (`0` fail) | **Pass** |
| Categorization tests | `npm run test:categorization` | `18 / 18` pass (`0` fail) | **Pass** |
| Integration tests | `npm run test:integration` | `9 / 9` pass (`0` fail) | **Pass** |
| **Total `npm test`** | `npm test` | **`101 / 101` pass** (vs `81 / 81` baseline `767eda8`, `+20` tests) | **Pass** |
| Strict TypeScript | `npx tsc --noEmit --incremental false` | `0` errors | **Pass** |
| ESLint | `npm run lint` | `✔ No ESLint warnings or errors` | **Pass** |
| Production Build | `npm run build` | Route `/` `45.9 kB` (`+5.6 kB` vs `40.3 kB`), First Load JS `133 kB` (`+6.0 kB` vs `127 kB`), shared `87.1 kB` (unchanged) | **Pass** |
| ML Benchmark | `npm run bench:categorization` | Holdout Full MVP: Coverage `90.3%` (`95.8%` mature), Selective Precision `99.4%` (`100.0%` mature), Overall Top-1 `89.8%`, Mature Macro-F1 `0.977`, Personal Acc `87.4%` (`+68.1 pp` vs Baseline A `19.3%`), Partial-Overlap Acc `93.0%` (`+89.5 pp` vs Baseline B `3.5%`); Latency (1,000 expenses): `rebuild` p50 `10.268 ms` / p95 `15.633 ms`, `predict` p50 `0.005 ms` / p95 `0.019 ms` | **Pass** |
| Original Workspace Isolation | `git status --short` on main repo | `main` @ `767eda8`, pre-existing uncommitted files untouched (`M AGENTS.md`, `?? .agents/skills/orchestrate-subagents/`, `?? exercises/01-expense-tracker/development_plan*.txt/md`) | **Pass** |

### 2.2 Verified Facts vs. Assumptions & Unverified Claims

| Category | Statement | Evidence / Audit Status |
| :--- | :--- | :--- |
| **Verified Fact** | Zero untouched contracts (`CTR-06`) were modified between `767eda8` and `150d774`. | Confirmed via `git diff --name-status 767eda8..150d774`. |
| **Verified Fact** | `model.ts:516-535` (`VN-1` lexical-support guard) correctly abstains when `logPrior` alone clears `MIN_LOG_ODDS_MARGIN = 0.70` with negative lexical advantage. | Independently verified via read-only probe (`600 Food` / `12` `"neuttok"` vs `10 Shopping` / `1` `"neuttok"` → `margin = +0.957`, `foodPrior = -0.012`, `shopPrior = -1.379`, `suggestion = null`). |
| **Verified Fact (Contradicts Test Intent)** | `tests/categorization.test.ts:417-449` does NOT trigger `VN-1`. | Independently verified via read-only probe: test input yields `margin = 1.361` and `suggestion = { category: "Food", source: "learned", reason: 'Based on "sharedtoken"' }`; assertions sit behind `if (breakdown.suggestion !== null)`. |
| **Verified Fact (Contradicts Benchmark Comparison)** | `tier2Brier` and `tier2LogLoss` average over different item counts across modes (`probCount = 78` for `prior_only`, `60` for `memory_plus_prior`, `115` for `full_mvp` on holdout). | Independently measured via read-only probe over `CATEGORIZATION_HOLDOUT_FIXTURE`. |
| **Verified Fact (Contradicts Comment)** | `tests/fixtures/categorization-holdout.ts:39` comments `"strictly unseen in dev & priors"`, yet 6 `personal_repeat` merchant names contain prior keywords (`"Crestline Ferries"`, `"Oakridge Notary"`, `"Harborview Dental"`, `"Juniper Bakery"`, `"Ironbridge Transit"`, `"Silverline Cinemas"`). | Confirmed against `src/lib/categorization/priors.ts:21,46,61,72,167,179`. |
| **Verified Fact** | All 32 markdown links across `AGENTS.md` and `specs/` are valid; `npm run build` delta is `+6.0 kB` First Load JS; latency on warm run is `10.27 ms` p50 / `15.63 ms` p95 rebuild and `0.005 ms` p50 / `0.019 ms` p95 predict. | Independently reproduced in this review (`task-230`). |
| **Unverified / Synthetic Assumption** | Holdout metrics (`99.4%` selective precision, `0.977` Mature Macro-F1) reflect real-world production user streams. | **Assumption / synthetic upper bound**: Holdout is a single-author, clean synthetic corpus lacking noisy bank-statement abbreviations, typos, or dense multi-category merchant overlap in the main stream. |
| **Prior-Session Evidence (Not Re-Run in This Read-Only Review)** | Desktop (`1280×800`) and mobile (`375×812`) live browser runtime QA (`0 px` vertical shift, `Escape`/`Tab` focus trap, reload persistence, mobile chip truncation). | Recorded in `specs/04-ml-expense-categorization/verification.md` §4 from the preceding implementation session; source implementation (`ExpenseFormModal.tsx`, `CategorySuggestionChip.tsx`, `page.tsx`, `useModalAccessibility.ts`) was independently code-audited here and matches all claims. |

---

## 3. Findings Register

### Summary Matrix

| ID | Title | Severity | Blocks Integration? | Dimension |
| :--- | :--- | :---: | :---: | :--- |
| **IR-01** | Weak `VN-1` unit test does not trigger the lexical-support guard (`model.ts:528`) | **Medium** | No | Test Quality & Coverage |
| **IR-02** | Non-comparable Brier/log-loss denominators across ablation modes & optimistic synthetic holdout caveat | **Medium** | No | Evaluation Integrity & Metrics |
| **IR-03** | No automated unit tests for `useCategorizer` lazy-build skip or `ExpenseFormModal` suggestion state machine | **Medium** | No | Test Quality & Coverage |
| **IR-04** | Brief `150 ms` stale-suggestion window during debounce when rapidly replacing a description | **Low** | No | UX & Race Conditions |
| **IR-05** | Keyboard `Apply`/`Dismiss` unmounts focused button, resetting focus to `document.body` (next `Tab` jumps to modal top) | **Low** | No | Accessibility Polish |
| **IR-06** | Redundant double `trainCategorizer` build once per midnight rollover in `useCategorizer` | **Low** | No | Model Lifecycle & Performance |
| **IR-07** | NFKD + `\p{M}+` strips Japanese kana voicing marks (per `FR-02`) & missing runtime `typeof expense.id` guard | **Low** | No | Math / Tokenizer Edge Cases |
| **IR-08** | Planning artifacts (`development_plan*.txt/md`) committed at project root & outdated `add-expense-modal.png` screenshot | **Low** | No | Repository Governance & Docs |

---

### Detailed Findings

#### IR-01 — Weak `VN-1` Unit Test Does Not Trigger the Lexical-Support Guard
- **Severity**: **Medium** (Non-blocking — production code verified correct)
- **Location**: `tests/categorization.test.ts:417-449` vs. `src/lib/categorization/model.ts:515-535`
- **Evidence**:
  - The test `"enforces Tier 2 lexical-support guard under 95/5 skew so class prior alone cannot emit predictions (VN-1, AC-5)"` seeds `190 Food` expenses (`10` containing `"sharedtoken"`) and `10 Shopping` expenses (`1` containing `"sharedtoken"`).
  - Independent execution shows `scoreCategories` returns `margin = 1.361` and **`suggestion = { category: "Food", source: "learned", reason: 'Based on "sharedtoken"' }`** because `"sharedtoken"` actually has higher smoothed likelihood in `Food` (`~10/645`) than in `Shopping` (`~1/105`), so `adv("sharedtoken") > 0` and line `528` (`if (positiveTokens.length === 0 || lexicalAdv <= 0)`) is never executed.
  - Because lines `444-448` guard assertions inside `if (breakdown.suggestion !== null)`, the test would still pass even if the `VN-1` guard were deleted from `model.ts`.
  - Independent read-only probing with a true trigger (`600 Food` / `12` `"neuttok"` vs `10 Shopping` / `1` `"neuttok"`) confirmed `model.ts:516-535` **does** work correctly (`margin = 0.957 >= 0.70`, `foodScore = -5.051 > shopScore = -6.008`, `suggestion = null`).
- **Recommendation**: In a follow-up test-hardening commit, replace the test setup with a genuine negative-`adv` / positive-`margin` case and assert `assert.ok((breakdown.margin ?? 0) >= MIN_LOG_ODDS_MARGIN)` AND `assert.equal(breakdown.suggestion, null)`.

#### IR-02 — Non-Comparable Brier/Log-Loss Denominators Across Ablation Modes & Synthetic Holdout Optimism
- **Severity**: **Medium** (Non-blocking)
- **Location**: `tests/bench-categorization.ts:127-156`, `tests/categorization.test.ts:220-251`, `tests/fixtures/categorization-holdout.ts:39,42,46,80,106-108`, `docs/dev/smart-categorization.md:57-61`
- **Evidence**:
  - `scoreCategories` (`model.ts:434-444, 466-473`) returns `probabilities: null` for Tier 1 short-circuits and zero-known-token inputs (per `CTR-01`). Consequently, `brierSum / probCount` and `logLossSum / probCount` average over **different subsets of holdout items** in each ablation mode: `probCount = 78` (`prior_only`), `60` (`memory_plus_prior`), and `115` (`full_mvp`). Comparing `0.0573` vs `0.0594` vs `0.0566` across non-identical item sets introduces selection bias.
  - By contrast, Coverage, Selective Precision, Overall Top-1, Mature Macro-F1, Personal Acc, and Partial-Overlap Acc all share the identical `186`-item denominator and accurately demonstrate Full MVP's real gains over Baselines A and B.
  - Additionally, `categorization-holdout.ts:39` states `"strictly unseen in dev & priors"`, whereas 6 `personal_repeat` merchant names contain built-in prior tokens (`"Crestline Ferries"` → `"ferry"`, `"Oakridge Notary"` → `"notary"`, `"Harborview Dental"` → `"dental"`, `"Juniper Bakery"` → `"bakery"`, `"Ironbridge Transit"` → `"transit"`, `"Silverline Cinemas"` → `"cinema"`). Combined with zero typos or noisy bank strings in the main prequential stream, holdout `99.4%` selective precision / `0.977` Macro-F1 represents a clean synthetic benchmark rather than a real-world accuracy guarantee.
- **Recommendation**: For future benchmarking, compute Brier/log-loss over the **full fixed `186`-item denominator** (using uniform `1/6` on abstentions and Tier 1 empirical/smoothed probabilities on Tier 1 hits) or explicitly report `probCount` alongside `tier2Brier`/`tier2LogLoss`, and clarify the comment at `categorization-holdout.ts:39`.

#### IR-03 — Missing Automated Unit Tests for `useCategorizer` Lazy Skip & `ExpenseFormModal` State Machine
- **Severity**: **Medium** (Non-blocking)
- **Location**: `src/hooks/useCategorizer.ts:115-120`, `src/components/ExpenseFormModal.tsx:88-136`, `tests/categorization.test.ts:712-790`
- **Evidence**:
  - `tests/categorization.test.ts:712-790` thoroughly covers `readSmartCategorizationPreference`, `writeSmartCategorizationPreference`, and `resolvePreferenceFromStorageEvent`, but no automated unit test asserts that `useCategorizer` skips `trainCategorizer` when `isActive === false` or verifies the `ExpenseFormModal` suggest-only/dismiss/manual-selection state transitions (which were verified manually via browser runtime QA).
  - Note: LedgerFlow intentionally has zero React/DOM test-framework dependencies (`package.json:23-33`), so testing hooks/UI transitions without adding dependencies requires extracting pure state-transition helpers.
- **Recommendation**: Optional post-merge polish—extract a tiny pure `resolveVisibleSuggestion(...)` helper if `ExpenseFormModal` suggestion logic grows further.

#### IR-04 — `150 ms` Stale-Suggestion Window During Debounce
- **Severity**: **Low**
- **Location**: `src/components/ExpenseFormModal.tsx:88-107`
- **Evidence**:
  - When `values.description` changes from `"Electricity utility bill"` (`rawSuggestion = Bills`) to `"Uber airport ride"` (`trimmed.length >= 2`), `rawSuggestion` remains `"Bills"` for `150 ms` until the new `setTimeout` callback executes. A fast click on `Apply` during that `150 ms` window would apply the previous description's suggestion.
- **Recommendation**: Pair `rawSuggestion` with the exact description string it was computed for (`rawSuggestion.forDescription === values.description`) or clear `rawSuggestion` when description changes before setting the timer.

#### IR-05 — Keyboard Focus Reset When Activating `Apply` or `Dismiss`
- **Severity**: **Low**
- **Location**: `src/components/CategorySuggestionChip.tsx:66-82`, `src/components/ExpenseFormModal.tsx:368-383`, `src/hooks/useModalAccessibility.ts:87-92`
- **Evidence**:
  - Clicking `Apply` or `Dismiss` via keyboard (`Enter`/`Space`) causes `visibleSuggestion` to become `null`, unmounting the focused button. Focus falls back to `document.body`; the next `Tab` press hits `!currentContainer.contains(activeElement)` in `useModalAccessibility.ts:88` and jumps focus back to `Close modal` at the top of the dialog instead of staying near the Category grid or Submit button.
- **Recommendation**: Move focus deterministically (e.g., to the selected Category button after `Apply`, or to the Description textarea after `Dismiss`) in a future polish pass.

#### IR-06 — Double `trainCategorizer` Build Once Per Midnight Rollover
- **Severity**: **Low**
- **Location**: `src/hooks/useCategorizer.ts:68-82, 115-120`
- **Evidence**:
  - If a tab stays open across midnight and the user opens `ExpenseFormModal`, Render 1 executes `useMemo` (`trainCategorizer`) with yesterday's `referenceDate`, then `useEffect` (`:78-82`) updates `referenceDate` to today, triggering Render 2 and a second `trainCategorizer` build.
- **Recommendation**: Negligible impact (once per overnight session, `~10 ms`); can be eliminated later by updating `referenceDate` inside `handleOpenAdd`/`handleOpenEdit` or computing lazily inside a ref when `isActive` flips `false → true`.

#### IR-07 — Japanese Kana Voicing-Mark Collapse Under NFKD & Defensive `expense.id` Check
- **Severity**: **Low**
- **Location**: `src/lib/categorization/tokenizer.ts:7,114-115`, `src/lib/categorization/model.ts:49-53`
- **Evidence**:
  - `NFKD` + `.replace(/\p{M}+/gu, "")` strictly follows approved `FR-02`, but strips Japanese dakuten/handakuten (`U+3099`/`U+309A`), collapsing e.g. `"スーパー"` → `"スーハー"` and colliding distinct kana pairs like `"バス"` (bus) vs `"パス"` (pass) into `"ハス"`.
  - `isUneditedSampleExpense(expense)` calls `expense.id.startsWith("sample-")` without a `typeof expense.id === "string"` guard (safe for all TypeScript/storage-validated `Expense` records; only relevant for unvalidated runtime JS objects).
- **Recommendation**: Documented as a known MVP CJK limitation (`docs/dev/smart-categorization.md:64`); if CJK support is later prioritized, restrict combining-mark removal to Latin diacritics (`\u0300-\u036f`).

#### IR-08 — Root-Level Planning Artifacts & Pre-Reorder Screenshot
- **Severity**: **Low**
- **Location**: `exercises/01-expense-tracker/development_plan*.txt/md` (commit `da1ae82`), `docs/assets/add-expense-modal.png`
- **Evidence**:
  - Commit `da1ae82` committed `development_plan.txt`, `development_plan_review.md`, and `development_plan_verification.md` alongside `specs/` (explicitly authorized by the user's pre-implementation checklist). Confirm before merging to `main` whether those three planning files should remain at the project root or be archived/excluded.
  - `docs/assets/add-expense-modal.png` still depicts Category above Description (accurately disclosed via the Screenshot Note in `docs/user/managing-expenses.md:20`).

---

## 4. 8-Dimension Assessment Summary

| Review Dimension | Assessment | Evidence Summary |
| :--- | :---: | :--- |
| **1. Mathematical Correctness, Determinism & Stability** | **Strong** | Exact Zhai & Lafferty smoothing proven unconditionally safe for unique tokens under skew; finite `Math.log`/`Math.exp` guaranteed everywhere (`prob ∈ (0, 1]`, max-shifted softmax); clamped recency `[0.35, 1.0]`; deterministic `date DESC / updatedAt DESC / id ASC` & code-unit tie-breakers; ES6 `Map`/`Set` only; `VN-1` guard independently verified. |
| **2. Evaluation Integrity, Leakage & Baselines** | **Good (with IR-02 caveats)** | Strict dev/holdout separation outside `src/`; automated disjointness assertion; zero tuning against holdout; clear ablation superiority over Baselines A & B. Caveats: cross-mode `tier2Brier`/`tier2LogLoss` `probCount` mismatch (`78`/`60`/`115`) and synthetic clean-corpus optimism (IR-02). |
| **3. Model Lifecycle, Invalidation & Exact Unlearning** | **Strong** | Zero persisted model/feedback state; lazy `useMemo` keyed on `(expenses, isActive, enabled, referenceDate)`; `useExpenses` produces fresh array references on every CRUD/sync mutation; cross-tab `StorageEvent` (including `key === null`) handled cleanly. Minor midnight double-build (IR-06). |
| **4. Suggest-Only UX, Accessibility & Race Conditions** | **Good** | Strict suggest-only (zero auto-mutation in Add/Edit); `0 px` vertical shift via `h-9` slot below Category grid; zero nested modals (`useModalAccessibility.ts` untouched); deduplicated `aria-live="polite"` announcer; responsive wrapped footer. Minor `150 ms` stale-chip window (IR-04) and post-Apply/Dismiss keyboard focus reset (IR-05). |
| **5. Privacy, Storage Reliability & Regression Safety** | **Strong** | Zero network calls, zero new runtime deps, `"expense-tracker:v1:expenses"` untouched, best-effort `< 10` byte preference with `QuotaExceededError`/SSR resilience, prototype-pollution & 500-char ReDoS protections verified. |
| **6. Test Quality & Acceptance Criteria Coverage** | **Good (with IR-01, IR-03)** | `101 / 101` tests passing (`+20` new tests); `AC-1`–`AC-11` all verified via unit, integration, build, or runtime QA checks. `VN-1` unit test assertion should be tightened to genuinely trigger `model.ts:528` (IR-01). |
| **7. Performance & Production Bundle Impact** | **Strong** | `predictCategory` `0.005 ms` p50 / `0.019 ms` p95; `trainCategorizer(1,000)` `10.27 ms` p50 / `15.63 ms` p95 (lazy on modal open); First Load JS delta `+6.0 kB` (`127 kB → 133 kB`, within `< 8 kB` target). |
| **8. SDD Compliance & Repository Governance** | **Strong** | Project SDD baseline and `04-ml-expense-categorization` Rev `1.0` approved prior to coding; zero unauthorized changes to requirements or shared contracts; isolated worktree on `feature/ml-expense-categorization`; original `main` workspace untouched; clean focused commits (`da1ae82`, `70b0480`, `150d774`); no merge or push performed. |

---

## 5. Final Integration Verdict

### Verdict: **GO**

`feature/ml-expense-categorization` (`150d774`) in `/home/alaabadawii/learning-labs/SWE_with_GenAI_Agents-ml-expense-categorization` is **ready for integration** into `main` (pending explicit human merge authorization).

- **Blocking Issues**: **None** (0 Critical, 0 High).
- **Recommended Optional Follow-Up Polish (Non-Blocking)**:
  1. Tighten `tests/categorization.test.ts:417-449` so the `VN-1` unit test genuinely triggers `model.ts:528` and asserts `suggestion === null` (IR-01).
  2. Report `probCount` (or evaluate Brier/log-loss over the full fixed `186`-item set) in `tests/bench-categorization.ts` and fix the comment at `tests/fixtures/categorization-holdout.ts:39` (IR-02).
  3. Optionally guard `rawSuggestion` against the `150 ms` debounce transition (IR-04) and restore keyboard focus smoothly after `Apply`/`Dismiss` (IR-05), and decide whether to retain or prune root-level `development_plan*.txt/md` prior to merging (IR-08).

---

## 6. Post-Review Remediation Status (2026-12-27)

| ID | Disposition | Verification Evidence |
| :--- | :---: | :--- |
| **IR-01** | **Resolved** | `tests/categorization.test.ts` updated with genuine `600 Food / 10 Shopping` negative-`adv` skew trigger asserting `margin >= 0.70` and `suggestion === null` unconditionally (`20/20` pass). |
| **IR-02** | **Resolved** | `tests/bench-categorization.ts` and `tests/categorization.test.ts` now compute equivalent full-population Brier (`0.2064` vs `0.4370` vs `0.5079`) and Log-Loss (`0.4769` vs `0.9637` vs `1.1226`) across all `186` holdout items alongside `tier2N`; frozen holdout items and hyperparameters untouched; comment at `categorization-holdout.ts:39` and benchmark caveat in `docs/dev/smart-categorization.md` updated. |
| **IR-03** | **Resolved** | Exported pure `computeLazyCategorizerModel` and `resolveVisibleSuggestion` helpers in `src/hooks/useCategorizer.ts` and added dedicated unit tests in `tests/categorization.test.ts` (`+2` tests, `103/103` total). |
| **IR-04** | **Resolved** | `ExpenseFormModal.tsx` keys `suggestionState` by `forDescription` so stale chips clear immediately (`< 50 ms`, `0 px` shift) during the `150 ms` debounce interval; verified by unit test and live browser regression check. |
| **IR-05** | **Resolved** | `ExpenseFormModal.tsx` moves keyboard focus to the applied/selected Category button after `Apply` and `Dismiss`; verified live (`Enter` on `Apply` → `Transportation` button → `Tab` → `Entertainment`; `Enter` on `Dismiss` → `Transportation` button). |
| **IR-06** | **Deferred (Documented)** | Documented as a benign deferred limitation in `docs/dev/smart-categorization.md` (`~9 ms` redundant build once per overnight midnight rollover). |
| **IR-07** | **Deferred (Documented)** | Documented as a deferred limitation in `docs/dev/smart-categorization.md` (Japanese kana voicing-mark NFKD behavior per `FR-02`, and typed `Expense` ID contract). |
| **IR-08** | **Resolved** | Retained approved `development_plan*.txt/md` artifacts for traceability; refreshed `docs/assets/add-expense-modal.png` from a clean `1280×800` capture and removed the outdated screenshot caveat in `docs/user/managing-expenses.md`. |
