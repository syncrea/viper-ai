---
section:
  id: '01'
  kicker: 'The Flow'
  title: 'Five phases. One artifact each. Fresh context between.'
  intro: 'Each phase writes a single canonical document under `.viper/NNN-<slug>/`. The next phase starts in a fresh context, reading only what came before. The validator enforces frontmatter, section skeletons, and task DAGs on every write.'
  flow:
    - { label: 'flow:', value: 'vision.md → investigation.md → plan.md → execution.md → review.md' }
    - { label: 'gate:', value: 'skill refuses to run unless upstream status == complete' }
    - { label: 'state:', value: 'draft → in-progress → complete' }
phases:
  - letter: V
    name: Vision
    optional: true
    blurb: Fan out 4–8 ideators in parallel. Converge with the user on one direction.
    artifact: vision.md
    sections:
      - Summary
      - Problem & Motivation
      - Explored Variants
      - Selected Direction
      - Key Decisions
      - Open Questions
      - References
  - letter: I
    name: Investigate
    blurb: Truth-find the codebase. Fan out investigators. Build shared vocabulary.
    artifact: investigation.md
    sections:
      - Vocabulary
      - Current State
      - Constraints & Dependencies
      - External Dependencies
      - Risks & Unknowns
      - Recommendations for Plan
  - letter: P
    name: Plan
    blurb: Feature → Story → Task tree with agent slots and a DAG-validated dependency map.
    artifact: plan.md
    sections:
      - Scope
      - Strategy
      - Backwards Compatibility
      - Feature Flags
      - Features
      - Parallel Execution Map
      - Acceptance Criteria
  - letter: E
    name: Execute
    blurb: One executor per agent slot. JSONL events project into a live execution log.
    artifact: execution.md
    sections:
      - Status
      - Plan Deviations
      - Notes
  - letter: R
    name: Review
    blurb: Guided demo walkthrough with [PAUSE] markers. Re-internalize what shipped.
    artifact: review.md
    sections:
      - Summary
      - Demo Walkthrough
      - Deviations from Plan
      - Loose Ends
---
