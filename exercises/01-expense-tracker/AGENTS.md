# LedgerFlow (`exercises/01-expense-tracker`) Engineering Guidelines

This project inherits all repository-wide engineering, testing, branching, security, and verification rules defined in the root [`AGENTS.md`](../../AGENTS.md). The rules below scope Spec-Driven Development (SDD) strictly to `exercises/01-expense-tracker` and do not affect other exercises in this repository.

## Development Workflow (Spec-Driven Development)

- **Methodology**: `exercises/01-expense-tracker` adopts **Spec-Driven Development (SDD)** for new features and material behavioral changes.
- **Specification Directory**: [`specs/`](./specs/README.md) contains all project-level and feature-level specifications.
- **Authoritative Protocol & Gates**:
  - Lifecycle, conventions, traceability, and change control: [`specs/sdd-protocol.md`](./specs/sdd-protocol.md)
  - Readiness and completion review gates: [`specs/review-gates.md`](./specs/review-gates.md)
  - Shared interfaces and compatibility contracts: [`specs/contracts.md`](./specs/contracts.md)
  - Feature roadmap and status: [`specs/roadmap.md`](./specs/roadmap.md)
- **Mandatory Specification Review Gate**: No feature may enter implementation until its feature specification directory exists in `specs/`, satisfies the Specification Readiness gate, and carries explicit human approval bound to an identifiable revision.
- **No Unspecified Features**: Do not implement unspecified or unapproved features, and do not silently deviate from approved specifications or shared contracts. Report specification defects before continuing affected work.
- **Skill Responsibilities**:
  - Use [`specify-feature`](../../.agents/skills/specify-feature/SKILL.md) to create or revise feature specifications before coding.
  - Use [`implement-feature`](../../.agents/skills/implement-feature/SKILL.md) to implement, verify, and report conformance strictly against an approved feature specification.
