---
name: initialize-sdd
description: Establish Spec-Driven Development infrastructure for a new or existing software project. Use when initializing an SDD workflow, defining project-level specifications, establishing a feature roadmap, or introducing specification governance into an existing project.
---

# Initialize Spec-Driven Development

## Objective

Establish a consistent, maintainable specification
infrastructure that governs future feature specification,
implementation, integration, and verification.

## Input

Extract the project vision, objectives, requirements,
constraints, and development expectations from the user's
invocation and relevant conversation context.

Use existing project documentation and implementation
as supporting evidence when available.

Resolve material ambiguities before establishing
authoritative project specifications.

## Instructions

### 1. Inspect

- Read all applicable AGENTS.md instructions.
- Identify the repository root and target project.
- Inspect Git status, branches, and worktrees.
- Inspect existing documentation and specifications.
- Inspect the current architecture and technology stack.
- Identify existing functionality and public contracts.
- Determine whether the project is new or existing.
- Determine whether SDD infrastructure already exists.

If SDD infrastructure already exists:

- Report its location, structure, and current state.
- Do not overwrite or reinitialize it.
- Modify existing infrastructure only when explicitly
  requested.

### 2. Prepare

- Identify the appropriate baseline branch and commit.
- Follow the repository's branching policy.
- Reuse an assigned task branch when appropriate.
- Otherwise, create a dedicated SDD initialization branch
  (`chore/initialize-sdd`, unless existing repository
  conventions specify another name).
- Verify the active branch before modifying files.
- Preserve all existing local changes.

### 3. Establish Project Vision

Define:

- Project purpose and problem statement.
- Target users and stakeholders.
- Expected outcomes.
- Project scope and explicit non-goals.
- Functional objectives.
- Non-functional objectives.
- Technical and business constraints.
- Success criteria.

Distinguish confirmed requirements from proposed
decisions and unresolved assumptions.

For existing projects, distinguish current implemented
behavior from future intended behavior.

### 4. Define Architecture and Contracts

Identify or propose:

- System boundaries.
- Major components and responsibilities.
- Architectural constraints.
- Shared interfaces and data contracts.
- External dependencies.
- Security and reliability requirements.
- Compatibility requirements.
- Important architectural decisions and trade-offs.

Preserve existing architectural decisions unless changes
are explicitly authorized.

Do not introduce speculative abstractions or unnecessary
technical complexity.

### 5. Establish Feature Roadmap

- Decompose project objectives into logical features.
- Define feature identifiers and descriptive names.
- Define the scope and expected outcome of each feature.
- Identify dependencies between features.
- Establish the recommended implementation order.
- Identify independently developable features.
- Identify features suitable for parallel development.
- Record existing implementation status when applicable.

Keep the roadmap focused on confirmed project objectives.

Do not generate individual feature specifications.
Delegate that responsibility to the specify-feature skill.

### 6. Define SDD Protocol

Establish the project's specification workflow.

Define:

- Specification directory structure.
- Feature naming and numbering conventions.
- Required specification files and sections.
- Requirement and acceptance criterion identifiers.
- Specification status definitions.
- Specification review and approval process.
- Specification change-control process.
- Implementation readiness requirements.
- Requirements-to-test traceability.
- Implementation conformance requirements.
- Integration and verification gates.
- Rules for maintaining specification history.

The protocol must enforce the following:

- Feature specifications exist before implementation.
- Specifications are reviewed before implementation.
- Approved specifications are authoritative.
- Implementation agents cannot silently modify specifications.
- Specification defects are reported before affected
  implementation continues.
- Material specification changes require renewed review.
- Feature completion requires specification conformance.

Scale documentation requirements according to project
complexity and risk.

### 7. Define Review Gates

Establish explicit gates for:

#### Specification Readiness

- Requirements are complete and consistent.
- Scope and non-goals are defined.
- Dependencies and contracts are identified.
- Acceptance criteria are measurable.
- Material ambiguities are resolved.
- Required approval has been recorded.

#### Implementation Readiness

- The feature specification directory exists.
- The specification is approved.
- Required dependencies are satisfied.
- The implementation baseline contains the approved
  specification and applicable shared contracts.

#### Feature Completion

- Acceptance criteria are satisfied.
- Required tests and quality checks pass.
- Implementation conforms to the approved specification.
- Material deviations are resolved.
- Documentation reflects actual behavior.

#### Integration Readiness

- Participating features satisfy their specifications.
- Shared contracts remain compatible.
- Cross-feature integration tests pass.
- Required regression checks pass.
- Remaining risks are explicitly reported.

### 8. Create Specification Infrastructure

Create a specs directory within the target project.

Unless existing repository conventions require a
different structure, use:

specs/
  README.md
  vision.md
  architecture.md
  roadmap.md
  contracts.md
  sdd-protocol.md
  review-gates.md

Responsibilities:

- README.md:
  Specification index, navigation, and usage instructions.

- vision.md:
  Project objectives, scope, constraints, and success criteria.

- architecture.md:
  Architectural boundaries, decisions, and constraints.

- roadmap.md:
  Feature sequence, dependencies, and implementation status.

- contracts.md:
  Shared interfaces, data contracts, and compatibility rules.

- sdd-protocol.md:
  Specification lifecycle, conventions, and change control.

- review-gates.md:
  Specification, implementation, completion, and
  integration readiness requirements.

Define the expected structure of future feature
specification directories.

Do not create individual feature specification directories.

Avoid unnecessary files and duplication. Combine documents
when appropriate for smaller projects.

### 9. Establish Specification Lifecycle

Define explicit specification statuses.

Recommended statuses:

- Not specified
- Draft
- Pending review
- Approved
- In implementation
- Implemented
- Verified

Define how status transitions are recorded and authorized.

A specification directory's existence alone does not
constitute approval.

Bind approval to an identifiable specification revision.

Material changes to an approved specification invalidate
its previous approval until reviewed again.

Implementation and verification status must be supported
by actual evidence.

### 10. Connect Engineering Governance

Create or update the target project's AGENTS.md to
explicitly declare its adoption of SDD.

Scope this declaration to the target project.
Do not enforce SDD on unrelated projects.

Preserve existing engineering instructions and add
a Development Workflow section identifying:

- That the project follows SDD.
- The location of the specs directory.
- The authoritative SDD protocol.
- The mandatory specification review gate.
- The prohibition against implementing unspecified features.
- The responsibilities of the specify-feature and
  implement-feature skills.

Preserve existing engineering guidelines.

Do not duplicate the complete SDD protocol in AGENTS.md.
Reference the authoritative specification documents instead.

### 11. Validate

Review the specification infrastructure for:

- Completeness and internal consistency.
- Alignment with project objectives.
- Architectural feasibility.
- Roadmap dependency correctness.
- Clear specification conventions.
- Measurable review gates.
- Compatibility with existing repository instructions.
- Compatibility with specify-feature and implement-feature.
- Valid documentation links and references.
- Unnecessary duplication.

For existing projects:

- Verify claims against the actual implementation.
- Distinguish implemented functionality from planned work.
- Report discrepancies between documentation and code.

Confirm that no application source code or tests were
modified during initialization.

### 12. Prepare for Review

- Mark newly generated project specifications as draft
  or pending review.
- Identify unresolved assumptions and decisions.
- Review the complete specification diff.
- Present the infrastructure for user review.

Do not approve the project specifications on behalf
of the user.

After explicit approval, record the approved baseline
according to the established SDD protocol.

Recommend specify-feature as the next step.

### 13. Report

Provide:

- Target project and objectives.
- Development workflow: new or existing project.
- Specification directory structure.
- Files created or updated.
- Branch and baseline commit.
- Proposed architecture and shared contracts.
- Feature roadmap and dependencies.
- Specification conventions.
- Review and approval gates.
- Engineering governance changes.
- Validation results.
- Assumptions and unresolved decisions.
- Risks and limitations.
- SDD infrastructure review readiness: GO or NO-GO.

A GO verdict means the infrastructure is ready for
review, not that it is approved for use.

## Constraints

- Follow all applicable AGENTS.md instructions.
- Do not implement application functionality.
- Do not modify application source code or tests.
- Do not generate individual feature specifications.
- Do not overwrite existing SDD infrastructure.
- Do not invent project requirements.
- Do not misrepresent existing implementation status.
- Do not introduce speculative architectural complexity.
- Do not approve your own specifications.
- Do not bypass review gates.
- Do not perform unauthorized destructive Git operations.
- Do not merge or push without authorization.
- Stop and report material blockers.
