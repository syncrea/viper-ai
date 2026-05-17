# Plan: VIPER — a phased development workflow for Claude Code

## Context

You want a structured, multi-phase development workflow that combats context rot and keeps human + agent on the same page across complex changes. The five phases:

- **V**ision (formerly Ideate) — brainstorm with 4–8 parallel subagents, converge with the user on one direction
- **I**nvestigate (formerly Research) — truth-find the codebase, dependencies, and external surface; build shared vocabulary
- **P**lan — produce a hierarchical plan (Feature → Story → Task) with parallelization metadata; defer to existing spec tools (OpenSpec/SpecKit) when present
- **E**xecute — implement, optionally fanning tasks out to parallel subagents; keep `execution.md` as a live log
- **R**eview — guided, demo-style walkthrough where the agent narrates the journey and pauses for the user

Each phase writes a single canonical artifact under `.viper/NNN-<slug>/` so the next phase can start in a fresh context. The whole thing ships as an npm package that installs Claude Code skills into a project and ships a deterministic validator.

### Why now

You already work in projects with active spec tooling (this repo uses OpenSpec) and have a working pattern with Cursor skills. VIPER formalizes a meta-workflow that sits _above_ spec tools (vision/investigate are pre-spec) and integrates with them (plan defers when one exists). The artifact discipline gives both humans and agents a stable place to re-orient.

---

## Deliverables

1. **NPM package** (`viper-flow` — name TBD at publish time; `viper` is likely taken on npm) built as a Commander CLI in TypeScript, mirroring the house style of `apps/cli/` in this repo.
2. **Skill set** installable into `.claude/skills/` of a target project, plus an optional hook in `.claude/settings.json`.
3. **Document schema + validator** so frontmatter and section structure are deterministically checkable.

---

## File & directory layout (target project, after `npx viper-flow init`)

```
.claude/
  skills/
    viper/SKILL.md                  # master/overview skill — entry point
    viper-1-vision/SKILL.md
    viper-2-investigate/SKILL.md
    viper-3-plan/SKILL.md
    viper-4-execute/SKILL.md
    viper-5-review/SKILL.md
  agents/
    viper-ideator.md                # spawned 4-8x in parallel during Vision
    viper-investigator.md           # spawned for investigation sub-tasks
    viper-executor.md               # spawned per task-group during Execute
  settings.local.json               # PostToolUse hook for validation (opt-in)

.viper/
  .viper-state.json                 # next idea number, etc.
  001-<slug>/
    vision.md
    investigation.md
    plan.md
    execution.md
    review.md
  002-<slug>/
  ...
```

Numbering: zero-padded 3-digit, derived deterministically from existing dir names (state file is just a cache).

---

## Document schema

### Frontmatter (every phase artifact)

```yaml
---
viper:
  schema: 1 # schema version
  phase: vision # vision | investigation | plan | execution | review
  idea: 001-add-streaming-inference # must match parent dir name
  status: draft # draft | in-progress | complete
  created: 2026-05-17T10:30:00Z # ISO 8601 UTC
  updated: 2026-05-17T11:45:00Z
  authors: [gion@syncrea.ch]
  related: [] # other idea slugs this depends on
  upstream: # paths to prior-phase docs (validator checks they exist)
    - .viper/001-add-streaming-inference/vision.md
---
```

### Section structure per phase

Each phase enforces a fixed heading skeleton (H2-level). Validator checks the skeleton is present and non-empty.

- **vision.md** — Summary · Problem/Motivation · Explored Variants · Selected Direction · Key Decisions · Open Questions for Next Phase · References
- **investigation.md** — Vocabulary · Current State · Constraints & Dependencies · External Dependencies · Risks & Unknowns · Recommendations for Plan
- **plan.md** — Scope · Strategy · Backwards Compatibility & Migration · Feature Flags / Isolation · Features (Feature → Story → Task tree with `agent:` and `depends:` annotations) · Parallel Execution Map · Acceptance Criteria
- **execution.md** — Status (live checklist) · Plan Deviations · Notes
- **review.md** — Summary · Demo Walkthrough (numbered steps with `[PAUSE]` markers) · Deviations from Plan · Loose Ends / Follow-ups

Task syntax inside plan.md (parseable):

```markdown
- [ ] **T1.2.3**: short imperative — agent:2 depends:T1.2.1,T1.1.4
```

---

## Skill behavior (one per phase)

All skills share these rules:

- Read prior-phase docs at start; refuse to run if upstream is incomplete (status != `complete`).
- Update frontmatter `updated:` on every write; flip `status` to `complete` only on user confirmation.
- Use `AskUserQuestion` aggressively to surface assumptions; never silently assume.
- Suggest `/clear` to the user at end-of-phase to maximize fresh context for the next phase.

### `viper-1-vision`

- Read-only on the codebase; **no file writes during ideation itself** (only writes `vision.md` at the end).
- Spawn 4–8 ideator subagents in parallel with the user's vague prompt, each exploring a different angle (e.g., minimal viable, ambitious, contrarian, integration-heavy, etc.).
- Summarize each variant in 2–3 sentences; ask the user via `AskUserQuestion` to pick a preferred one and any cross-pollinated components.
- Limited web search allowed for basic viability check only — anything deeper defers to Investigate.
- Write `vision.md`.

### `viper-2-investigate`

- Input: `vision.md` (or a free-form user idea — vision is skippable for clear-cut ideas).
- Aggressive truth-finding: codebase exploration, web research on libs/APIs, vocabulary alignment.
- Relentless `AskUserQuestion` loop until no assumptions remain. Builds a shared glossary in `investigation.md`.
- Can spawn Investigator subagents in parallel for independent sub-questions (e.g., "research how lib X handles Y" || "audit current usage of Z").
- Write `investigation.md`.

### `viper-3-plan`

- Input: `vision.md` + `investigation.md`.
- **Spec-tool detection**: scan for `openspec/`, `.speckit/`, GSD markers. If found, `AskUserQuestion`: "Use OpenSpec workflow instead of VIPER plan?" — if yes, hand off and write a small `plan.md` stub pointing at the spec tool's artifacts.
- Otherwise, produce the Feature → Story → Task tree with parallel-execution metadata.
- Ask user about MVP scope, vertical slicing, ordering, backwards compat, flags.
- Build a dependency DAG from task `depends:` annotations and emit a "Parallel Execution Map" section showing which task-groups can run on separate agents.
- Ask user whether to use subagents during Execute.
- Write `plan.md`.

### `viper-4-execute`

- Input: `plan.md`.
- If plan is multi-agent: spawn one Executor subagent per agent-slot (`agent:1`, `agent:2`, ...) and feed each its filtered task list plus all three upstream docs.
- Each subagent ticks off tasks in `execution.md` as it works and records deviations under "Plan Deviations" with the task ID.
- Main agent's only job is orchestration + writing to `execution.md` from subagent reports. Avoids reading the codebase directly.

### `viper-5-review`

- Input: all four prior docs + the actual diff (git).
- Produces `review.md` with a numbered demo walkthrough using `[PAUSE]` markers.
- Runs interactively: shows step 1, asks "continue?", then step 2, etc. Like pair-debriefing after two weeks of focused work.

---

## NPM package (`viper-flow`)

Stack: TypeScript, Commander, esbuild — matching `apps/cli/` conventions in this repo.

### Commands

```
viper-flow init [--global] [--with-hooks]
  # Copies skills/ and agents/ into .claude/ (or ~/.claude/)
  # --with-hooks installs PostToolUse Write/Edit hook for .viper/**

viper-flow new <slug>
  # Creates next-numbered .viper/NNN-<slug>/ scaffold with empty
  # phase files (frontmatter only, status: draft)

viper-flow list
  # Lists every idea dir with per-phase status badges

viper-flow validate [path]
  # Validates a single file, an idea dir, or the whole .viper/ tree.
  # Checks: frontmatter schema, phase-vs-dir match, heading skeleton,
  # upstream references exist, task-ID uniqueness, DAG has no cycles.

viper-flow status <idea-slug-or-number>
  # Detailed status of one idea: which phases done, task completion %, deviations.

viper-flow uninstall
  # Removes skills/agents/hooks (keeps .viper/).
```

### Internal structure (proposed)

```
viper-flow/
  bin/viper-flow                   # shebang -> dist/cli.js
  src/
    cli.ts                         # Commander entry
    commands/                      # init / new / list / validate / status / uninstall
    schema/
      frontmatter.ts               # Zod schema for frontmatter
      sections.ts                  # per-phase section requirements
      tasks.ts                     # task syntax parser + DAG validator
    template/                      # skill/agent .md files shipped to .claude/
    fs/                            # idea-dir discovery, numbering, state file
  package.json
  tsconfig.json
```

Zod is the right choice for runtime validation + type inference. Single dependency, well-known.

---

## Hooks (opt-in, installed by `init --with-hooks`)

In `.claude/settings.local.json`:

```jsonc
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "npx viper-flow validate \"$CLAUDE_TOOL_INPUT_file_path\" 2>&1 | grep -E '^(ERROR|WARN)' || true",
          },
        ],
      },
    ],
  },
}
```

The hook surfaces validation errors back to Claude after any write under `.viper/`, so structural drift is caught immediately. The `|| true` keeps it advisory rather than blocking.

(A blocking variant — `exit 2` on error — can be offered as a flag for stricter setups.)

---

## Critical files to create/modify

This is a greenfield package — nothing in `/home/gion/code/llm-transformer-diy/` itself needs to change. The package would be created as a new repo (or in a new workspace package). For _this_ repo, the only change at install time would be running `npx viper-flow init` which writes the skill/agent files under `.claude/`.

Files to author in the new package repo:

- `src/cli.ts`
- `src/commands/{init,new,list,validate,status,uninstall}.ts`
- `src/schema/{frontmatter,sections,tasks}.ts`
- `src/template/skills/viper-{vision,investigate,plan,execute,review}/SKILL.md`
- `src/template/skills/viper/SKILL.md` (master overview)
- `src/template/agents/viper-{ideator,investigator,executor}.md`
- `src/template/hooks/settings.local.json` (snippet for `--with-hooks`)
- `package.json`, `tsconfig.json`, `README.md`

Reuse: mirror the Commander/esbuild/eslint setup from `apps/cli/` in this repo so the build/test idioms feel native if you decide to host the package inside this monorepo.

---

## Verification

End-to-end smoke test once built:

1. `npm pack` the package, install into a scratch repo: `npm i -g ./viper-flow-0.1.0.tgz`.
2. `cd` into a fresh git repo. Run `viper-flow init --with-hooks`. Verify `.claude/skills/viper-*` and `.viper/` exist; hook present in `settings.local.json`.
3. `viper-flow new test-idea` → verify `.viper/001-test-idea/` scaffolded with five files, each with valid frontmatter and `status: draft`.
4. `viper-flow validate` → exits 0 on fresh scaffold.
5. Manually break a frontmatter field (`phase: bogus`) → `viper-flow validate` exits non-zero with a precise error pointing at the file and field.
6. Open the repo in Claude Code; type `/viper-1-vision` — confirm the skill loads, spawns subagents, asks clarifying questions, writes `vision.md`.
7. Repeat per phase, confirming upstream-reference checks block out-of-order runs.
8. Run `viper-flow list` and `viper-flow status 001-test-idea` — confirm phase progression shows correctly.
9. Confirm the PostToolUse hook fires after a Write to `.viper/**` and reports errors when frontmatter is broken.

Unit tests inside the package: Zod schema round-trips, task-DAG cycle detection, idea-number derivation, section-skeleton parser. Vitest is fine (or whatever testing tool you prefer for npm-published packages).

---

## Open questions to resolve at execution time, not now

- Final npm package name (check registry availability before publish).
- License + scope (`@syncrea/viper-flow` vs. unscoped).
- Whether the master `viper` skill is a real skill or just a README — leaning README to keep skill count clean.
- Whether to bundle `--global` install support in v1 (you already chose project-local; can add later without breaking changes).
