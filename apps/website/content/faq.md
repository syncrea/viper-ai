---
section:
  id: '07'
  kicker: 'FAQ'
  title: 'Common questions.'
items:
  - q: Why phases instead of one long agentic loop?
    a: Long loops leak context and confidence. Phases force a fresh start with only the prior artifact as input, so the agent (and the human) stay oriented. The artifact itself is the compression — there is one canonical document per phase, no scrollback archaeology.
  - q: How is this different from OpenSpec or SpecKit?
    a: VIPER sits above spec tooling. Vision and Investigate are pre-spec; Plan detects OpenSpec / SpecKit / GSD and hands off when present. If you already have a spec workflow, VIPER frames it; if you don't, VIPER fills the gap with its own Feature → Story → Task tree.
  - q: Does it lock me into Claude Code?
    a: No. Phase docs are plain markdown. Harness config uses VHF (`@viper-ai/harness`) and ships transformers for Claude Code, Cursor, OpenCode, and Pi — opt in with `viper init --targets`. Default init remains Claude-only for backwards compatibility.
  - q: Can multiple agents actually work in parallel?
    a: Yes. Plan emits a DAG-validated Parallel Execution Map with agent slots. Execute spawns one executor per slot. Each writes JSONL events to its own file; the orchestrator merges them into execution.md idempotently. No file-level contention.
  - q: What does the validator catch?
    a: Frontmatter schema drift, missing or empty sections, task ID duplicates, task DAG cycles, broken upstream references, phase-vs-directory mismatches. Runs on every write via PostToolUse hook (advisory by default, strict on opt-in).
  - q: Is it production ready?
    a: Pre-release. CLI, MCP server, VHF library (`@viper-ai/harness`), four agent-tool transformers, and the init wizard are functional. npm publish for the harness package and broader tool matrix are ongoing — see GitHub for status.
  - q: Why a Review skill and review.md?
    a: Review with Narrative. Large reviews — even human-authored ones — are tedious and routinely skipped, so ownership leaks out the moment the PR opens. The Review skill produces a guided demo walkthrough with [PAUSE] markers; the creator re-internalizes what shipped before shipping it. Other team members can re-run the skill on a completed review and get the same narrated tour, gaining real understanding instead of grep-the-diff archaeology.
  - q: Who built it?
    a: Syncrea GmbH — a Swiss software studio. VIPER is open source under MIT, developed in the open at github.com/syncrea/viper-ai.
---
