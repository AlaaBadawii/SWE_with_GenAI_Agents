# LedgerFlow SDD Review Gates

- **Status**: `Approved` (2026-12-27)
- **Applies To**: `exercises/01-expense-tracker`

All four gates below are mandatory checkpoints in the LedgerFlow SDD lifecycle.

---

## Gate 1 — Specification Readiness (Before Approval -> Implementation)

A feature specification may move from `Pending review` to `Approved` only when:
- [ ] Objectives, scope, and explicit non-goals are clearly documented without scope creep.
- [ ] Functional (`FR-*`), non-functional (`NFR-*`), and contract (`CTR-*`) requirements are complete, unambiguous, and internally consistent.
- [ ] Dependencies and affected shared contracts (`specs/contracts.md`) are identified with zero unauthorized breaking changes.
- [ ] Acceptance criteria (`AC-*`) are objective, measurable, deterministic, and separated from non-gating experimental benchmarks.
- [ ] Full traceability maps requirements, prior review findings (if any), acceptance criteria, and verification methods.
- [ ] Material ambiguities are resolved or explicitly surfaced for human decision.
- [ ] Zero application source code or tests were modified during specification authoring.
- [ ] Explicit human approval is recorded in the feature's `README.md` bound to an identifiable revision.

---

## Gate 2 — Implementation Readiness (Before Writing Application Code)

Implementation via `implement-feature` may begin only when:
- [ ] Feature specification directory exists in `specs/NN-<feature-slug>/` with `Status: Approved`.
- [ ] All roadmap dependencies (`specs/roadmap.md`) are satisfied in the baseline commit.
- [ ] The dedicated feature branch / isolated Git worktree contains the approved specification and `specs/contracts.md`, preserves unrelated local changes, and is not `main`.
- [ ] Baseline automated tests (`npm test`), strict type checking (`npm run typecheck`), and linting (`npm run lint`) pass on the starting worktree.

---

## Gate 3 — Feature Completion (Before Merge Review)

A feature may transition to `Verified` with a `GO` readiness verdict only when:
- [ ] Every `AC-*` in the feature's `verification.md` is satisfied with concrete evidence (no fabricated or skipped checks).
- [ ] Implementation conforms to every `FR-*`, `NFR-*`, and `CTR-*` with zero unresolved material deviations.
- [ ] All existing regression tests (81 baseline tests) plus all new unit, integration, and evaluation tests pass via `npm test`.
- [ ] `npm run typecheck`, `npm run lint`, and `npm run build` pass with 0 errors.
- [ ] Runtime verification confirms user-facing behavior, accessibility (`Escape`, `Tab`, `aria-live`), zero layout shift, and storage edge cases.
- [ ] Affected developer and user documentation (`README.md`, `docs/dev/`, `docs/user/`) matches actual verified behavior.
- [ ] Final `git diff` is reviewed: no unrelated edits, temporary artifacts, or secrets remain.

---

## Gate 4 — Integration Readiness (Multi-Feature / Main Merge Gate)

Before integrating parallel features or merging into `main` (which always requires explicit human authorization):
- [ ] Every participating feature satisfies Gate 3 (`Verified`).
- [ ] Shared contracts in `specs/contracts.md` remain mutually compatible across features.
- [ ] Cross-feature integration tests (`tests/integration.test.ts`) and full regression checks pass after merge resolution.
- [ ] Production build (`npm run build`) succeeds and bundle/performance impacts are reported.
- [ ] Remaining risks, deferred items, and limitations are explicitly documented.
