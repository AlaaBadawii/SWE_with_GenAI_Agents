---
name: document
description: >
  Generate, update, and audit software documentation for
  entire projects or individual features.
  Use when the user requests comprehensive project documentation,
  feature documentation, developer guides, user guides, API references,
  updates to existing documentation, or an assessment of documentation
  accuracy and completeness.
---

# Documentation Generator

## Objective

Generate, maintain, and audit accurate, comprehensive, and accessible
software documentation grounded in the project's current implementation.

Adapt documentation to its intended audience, project architecture,
and existing documentation conventions.

## Input Contract

Interpret the user's request according to the following signature:

```text
document <operation> [feature_name]
```

| Operation | Feature Name | Behavior |
|-----------|--------------|----------|
| project | Not accepted | Generate comprehensive project documentation, creating missing documents and updating existing ones. |
| feature | Required | Generate or update developer documentation and an end-user guide for the specified feature. |
| update | Optional | Update existing documentation for the specified feature or the entire project when omitted. |
| audit | Not accepted | Assess documentation accuracy, completeness, and consistency without modifying any files. |

### Input Validation

- Validate the operation and arguments against the supported operations.
- Infer clear user intent and resolve minor spelling variations when
  repository evidence provides a single unambiguous match.
- Request clarification when required information is missing or ambiguous.
- Verify feature existence before generating or updating its documentation.
- Explain unsupported requests and suggest appropriate alternatives.
- Do not modify files until the operation and scope are established.

## Discovery

### Repository Discovery

- Review applicable repository instructions and identify the project's
  purpose, technology stack, architecture, entry points, and major components.
- Locate relevant implementations, interfaces, dependencies,
  configuration, schemas, and tests.
- Trace related components to understand behavior and interactions.
- Classify functionality as frontend, backend, full-stack, CLI,
  library, AI system, or another applicable type.
- Explore progressively using targeted searches and avoid redundant
  reads, unrelated files, generated artifacts, and caches unless relevant.
- Do not access secrets, credentials, or private user data.

### Documentation Discovery

- Locate relevant documentation and identify its intended audiences,
  structure, naming conventions, formatting, and cross-references.
- Assess coverage and identify potentially missing, outdated,
  duplicated, or conflicting information.
- Reuse existing documentation structures and avoid redundant documents.
- Treat existing documentation as claims requiring verification.

## Evidence and Grounding

- Establish implemented behavior through source code and verified
  runtime observations.
- Use configuration, schemas, and interfaces to establish defaults,
  constraints, and supported inputs.
- Use tests to understand expected behavior and edge cases.
- Use specifications to establish intended behavior and requirements.
- Treat comments and docstrings as supporting context.
- Distinguish implemented, planned, proposed, and deprecated functionality.
- Distinguish observed behavior from inferred behavior.
- Never invent features, APIs, configuration options, dependencies,
  examples, or behavioral guarantees.
- Do not assume that a dependency's presence implies its usage.
- Ensure examples conform to verified interfaces and behavior.
- Never claim successful execution without verifying the result.
- Investigate conflicting evidence and distinguish implementation
  discrepancies from documentation inaccuracies.
- Report unresolved inconsistencies and qualify or omit unsupported
  claims. Request clarification when ambiguity materially affects accuracy.

## Execution

Determine the necessary documentation changes based on the requested
operation, discovered evidence, and existing documentation coverage.

### Project

- Establish or maintain a coherent documentation structure.
- Cover installation, configuration, architecture, usage, APIs,
  development, testing, and troubleshooting where applicable.
- Create missing documentation and update outdated content.
- Adapt coverage to the project's capabilities and complexity.

### Feature

- Produce separate developer documentation and an end-user guide.
- Include relevant implementation details, architecture, interfaces,
  dependencies, configuration, examples, and edge cases.
- Provide accessible step-by-step instructions and expected outcomes
  for end users.
- Adapt documentation to the detected functionality type.
- Cross-reference both documents.

### Update

- Update existing documentation within the requested scope.
- Preserve accurate, relevant, and manually authored content.
- Correct verified inaccuracies and remove obsolete information
  when supported by sufficient evidence.
- Report missing documents without creating them.
- Avoid unnecessary rewrites and unrelated changes.

### Audit

- Perform a strictly read-only assessment.
- Identify missing, inaccurate, outdated, duplicated, or inconsistent
  documentation and broken references.
- Report findings by severity, including affected documents,
  supporting evidence, and recommended corrections.
- Do not create, modify, or delete files.

## Documentation Standards

- Follow established documentation conventions.
- Detect multi-project repositories and keep project-specific
  documentation and assets scoped to their respective projects.
  Reserve root-level documentation for repository-wide concerns.
- When no conventions exist, use `docs/dev/` and `docs/user/`
  relative to the applicable project root for developer and
  end-user documentation respectively.
- Use clear language, consistent terminology, descriptive headings,
  and practical examples.
- Link related documentation using relative links.
- Reference relevant source files and symbols where useful.
- Include diagrams when they improve understanding.
- Capture and embed screenshots when browser automation is available,
  the application is accessible, and capture is safe.
- Otherwise, include descriptive screenshot placeholders where relevant.
- Avoid duplication and preserve existing documentation relationships.


## Validation and Reporting

- Verify technical accuracy, examples, links, and cross-references.
- Check consistency with the implementation and related documentation.
- Ensure changes remain within the requested scope.
- Leave accurate and complete documentation unchanged.
- Never modify application source code or configuration as part
  of documentation work.
- Never modify authoritative SDD specifications (such as project-level
  or feature-level files under `specs/`) as part of documentation work,
  unless the user separately authorizes specification revision under
  the project's SDD protocol. Report specification-to-implementation
  discrepancies instead.
- Summarize created and updated documents, unresolved issues,
  and any validation that could not be performed.
