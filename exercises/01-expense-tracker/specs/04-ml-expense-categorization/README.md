# Feature Specification: `04-ml-expense-categorization` — Smart Expense Categorization (MVP)

| Field | Value |
| :--- | :--- |
| **Feature ID** | `04-ml-expense-categorization` |
| **Feature Name** | Smart Expense Categorization (Client-Side 2-Tier MVP) |
| **Specification Revision** | `1.0` |
| **Status** | `Verified` (2026-12-27) |
| **Target Project** | `exercises/01-expense-tracker` (LedgerFlow) |
| **Baseline Commit** | `767eda8` (`main`) |
| **Feature Branch** | `feature/ml-expense-categorization` |
| **Approved Technical Basis** | [`development_plan.txt`](../../development_plan.txt) (Rev 2), [`development_plan_review.md`](../../development_plan_review.md), [`development_plan_verification.md`](../../development_plan_verification.md) (GO) |
| **Dependencies** | `01-core-expense-tracker` (satisfied at `767eda8`) |

---

## Specification Contents

| File | Purpose |
| :--- | :--- |
| [`spec.md`](./spec.md) | Problem statement, scope, explicit non-goals, mathematical & UX functional requirements (`FR-01`–`FR-12`), non-functional requirements (`NFR-01`–`NFR-07`), edge cases, assumptions, and risks |
| [`contracts.md`](./contracts.md) | Authoritative TypeScript types, pure engine signatures, hook/storage preference contract, backward-compatible UI props, and untouched-module guarantees (`CTR-01`–`CTR-06`) |
| [`tasks.md`](./tasks.md) | Phased implementation task breakdown (`TASK-01`–`TASK-12`), exact MVP file footprint, and required documentation updates |
| [`verification.md`](./verification.md) | Hard acceptance criteria (`AC-1`–`AC-11`), non-gating experimental targets, disjoint dev/holdout ablation protocol, runtime QA checklist, and end-to-end traceability matrix |

---

## Approval Record

> Per [`../sdd-protocol.md`](../sdd-protocol.md), file existence does not imply approval. Implementation via `implement-feature` may begin only after explicit human approval is recorded below.

| Revision | Date | Reviewer | Status | Notes |
| :---: | :--- | :--- | :---: | :--- |
| `1.0` | 2026-12-27 | User (explicit human approval) | `Approved` | Project-level SDD baseline and `04-ml-expense-categorization` Revision 1.0 explicitly approved for implementation on `feature/ml-expense-categorization` |
| `1.0` | 2026-12-27 | Implementation & Verification Gate | `Verified` | All 12 tasks (`TASK-01`–`TASK-12`), `AC-1`–`AC-11`, 101/101 tests, `typecheck`, `lint`, `next build`, holdout ablations, and desktop/mobile runtime QA passed |
