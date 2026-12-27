# LedgerFlow Spec-Driven Development (SDD) Protocol

- **Status**: `Approved` (2026-12-27)
- **Applies To**: `exercises/01-expense-tracker` only (per [`../AGENTS.md`](../AGENTS.md))

---

## 1. Directory Structure & Naming Conventions

```text
exercises/01-expense-tracker/specs/
├── README.md                  # Index, status overview, and navigation
├── vision.md                  # Project vision, scope, non-goals, constraints
├── architecture.md            # System boundaries, layers, architectural invariants
├── contracts.md               # Shared TypeScript, storage, and UI contracts
├── roadmap.md                 # Feature sequence, dependencies, and status
├── sdd-protocol.md            # This document
├── review-gates.md            # Measurable readiness and completion gates
└── NN-<feature-slug>/         # Individual feature specification directory
    ├── README.md              # Feature metadata, status, approval record, index
    ├── spec.md                # Requirements (FR-*, NFR-*), scope, edge cases, risks
    ├── contracts.md           # Feature interfaces, storage keys, integration seams (CTR-*)
    ├── tasks.md               # Phased implementation tasks & file plan (TASK-*)
    └── verification.md        # Acceptance criteria (AC-*), eval protocol, traceability matrix
```

- **Feature Numbering**: Two-digit zero-padded sequence prefix matching `specs/roadmap.md` (`04-ml-expense-categorization`, `05-...`), lowercase hyphen-separated slugs.
- **Scaling Rule**: Smaller features may combine `contracts.md` or `tasks.md` into `spec.md` if appropriate, provided all required sections and stable IDs remain present.

---

## 2. Stable Identifier Conventions

Every feature specification assigns unique, stable IDs within its feature scope:
- **Functional Requirements**: `FR-01`, `FR-02`, ...
- **Non-Functional Requirements**: `NFR-01`, `NFR-02`, ...
- **Technical Contracts**: `CTR-01`, `CTR-02`, ...
- **Acceptance Criteria**: `AC-1`, `AC-2`, ... (or `AC-01` matching approved feature plan numbering)
- **Implementation Tasks**: `TASK-01`, `TASK-02`, ...

Every `FR-*`, `NFR-*`, and `CTR-*` MUST map to at least one measurable `AC-*` and verification test/check in `verification.md`.

---

## 3. Specification Status Lifecycle

| Status | Meaning | Entry Evidence / Authorization |
| :--- | :--- | :--- |
| `Not specified` | Listed in `roadmap.md`; no spec directory exists. | Roadmap entry only. |
| `Draft` | Specification authoring in progress; incomplete. | Authoring via `specify-feature`. |
| `Pending review` | Specification complete, self-validated, and awaiting human approval. | `specify-feature` validation complete; zero code modified. |
| `Approved` | Explicitly approved by human reviewer for a specific revision/commit. | Human approval recorded in feature `README.md` with revision ID & date. |
| `In implementation` | Active coding underway on dedicated feature branch/worktree. | Requires `Approved` status + Implementation Readiness gate. |
| `Implemented` | Code, tests, and docs completed on feature branch; pending final verification/merge. | All `TASK-*` complete. |
| `Verified` | All acceptance criteria, tests, lint, typecheck, build, and conformance checks pass. | Recorded verification evidence & GO report via `implement-feature`. |

---

## 4. Governance, Approval, & Change-Control Rules

1. **Specification Before Implementation**: Feature specifications MUST exist and be explicitly approved before application code is written.
2. **Existence Is Not Approval**: Creating files in `specs/` never implies approval; agents MUST NOT approve their own specifications.
3. **Revision-Bound Approval**: Human approval is bound to an identifiable revision (e.g., `Revision 1.0` + commit/date). Any material change to requirements, contracts, or acceptance criteria invalidates prior approval and resets status to `Pending review` until re-approved.
4. **Authoritative Specifications**: Approved specifications are authoritative during implementation. Implementation agents MUST NOT silently modify specifications, weaken acceptance criteria, or alter shared contracts (`specs/contracts.md`).
5. **Defect Escalation**: If an implementation agent discovers an ambiguity, contradiction, or defect in an approved specification, it MUST stop affected work, report the defect, and wait for specification revision and re-approval via `specify-feature`.
6. **Conformance & Traceability**: Feature completion requires full requirements-to-test traceability and verified conformance to every `FR-*`, `NFR-*`, `CTR-*`, and `AC-*`.
7. **History Preservation**: Retain superseded revisions via Git history and record material revision summaries in the feature's `README.md` Revision History table.
