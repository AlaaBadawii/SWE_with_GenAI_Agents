# Feature Specification: `07-monthly-insights` — Monthly Insights Dashboard (`MonthlyInsights`)

| Field | Value |
| :--- | :--- |
| **Feature ID** | `07-monthly-insights` |
| **Feature Name** | Monthly Insights Dashboard (`MonthlyInsights`) |
| **Specification Revision** | `1.1` |
| **Status** | `Verified` (Rev `1.1`, Gate 3 accepted & authorized for integration into `main` on 2026-12-29) |
| **Target Project** | `expense-tracker-ai` (LedgerFlow) |
| **Development Branch** | `exercise/multimodal-prompting` (originally isolated experiment; prior non-merge constraint superseded by explicit human Gate 3 approval on 2026-12-29 authorizing fast-forward integration into `main`) |
| **Application Baseline** | `e54342bd0f3af0f7697abb33634bc8f17d95fb9e` |
| **Experiment Preparation Baseline** | `60f80eef95501ff4ba6618c930285b08480562ea` |
| **Design Basis** | [`docs/multimodal-prompting/napkin-insights-mockup.png`](../../docs/multimodal-prompting/napkin-insights-mockup.png) (SHA-256: `45664fd1fe0da0a5975a16df58838b54d5c0a76aa5efc885f4cb636d4d4ec9ab`) + confirmed user product decisions (2026-12-29) |
| **Dependencies** | `01-core-expense-tracker`, `05-category-budgets` (both `Verified`) |

---

## Specification Contents

| File | Purpose |
| :--- | :--- |
| [`spec.md`](./spec.md) | Problem statement, scope, explicit non-goals, functional requirements (`FR-01`–`FR-08`), non-functional requirements (`NFR-01`–`NFR-06`), edge cases, assumptions, and risks |
| [`contracts.md`](./contracts.md) | Authoritative TypeScript types, pure domain engine signatures, `MonthlyInsights` React component contract, navigation integration seams, and untouched-module guarantees (`CTR-01`–`CTR-05`) |
| [`tasks.md`](./tasks.md) | Phased implementation task breakdown (`TASK-01`–`TASK-08`), exact file footprint, and documentation updates |
| [`verification.md`](./verification.md) | Measurable acceptance criteria (`AC-1`–`AC-9`), unit/integration verification strategy, runtime QA checklist, and end-to-end traceability matrix |

---

## Revision History & Approval Record

> Per [`../sdd-protocol.md`](../sdd-protocol.md), file existence does not imply approval. Implementation via `implement-feature` may begin **only** after explicit human approval is recorded below.

| Revision | Date | Reviewer | Status | Notes |
| :---: | :--- | :--- | :---: | :--- |
| `1.0` | 2026-12-29 | Gate 1 review (`Conditional GO`) | `Superseded` | Initial specification authored from napkin mockup (`docs/multimodal-prompting/napkin-insights-mockup.png`) and confirmed product choices; Gate 1 identified findings `F-01`–`F-04` |
| `1.1` | 2026-12-29 | Human reviewer (Gate 1) | `Approved` | Explicitly approved Revision 1.1 after resolving Gate 1 findings `F-01`–`F-04`; authorized for implementation on `exercise/multimodal-prompting` |
| `1.1` | 2026-12-29 | Human reviewer (Gate 3) | `Verified` | Explicitly accepted visual appearance, functionality, and verification evidence (147/147 tests, typecheck, lint, build, multi-viewport browser QA); superseded prior isolation decision and authorized fast-forward integration into `main` |
