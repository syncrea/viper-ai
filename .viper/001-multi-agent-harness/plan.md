---
viper:
  schema: 1
  phase: plan
  idea: 001-multi-agent-harness
  status: complete
  created: 2026-05-20T07:57:51.799Z
  updated: 2026-05-20T12:30:00.000Z
  authors: [gion@syncrea.ch]
  related: []
  upstream:
    - .viper/001-multi-agent-harness/investigation.md
  tags: [harness, claude-code, cursor, opencode, pi]
---

## Scope

**In scope (v1 of this plan):** Multi-agent harness for **four agent tools only** — Claude Code, Cursor, OpenCode, and Pi. Deliver the VIPER Harness Format (VHF) library (`@viper-ai/harness`), a Claude Code transformer at parity with today's `install.ts`, then Cursor, OpenCode, and Pi transformers behind an opt-in `--targets` flag. Default `viper init` (no flags, non-interactive) remains **Claude-only and semver-safe**.

**Out of scope for this plan:** Copilot IDE/CLI, Antigravity, Codex, Junie; `detectAgentTools()` smart detection; `detectSpecTools()` init wiring; VHF rules/commands/plugin ship; phase document transforms; npm consumers beyond documenting greenfield multi-tool usage.

**Vision:** Skipped — scope derives from completed Investigation and user direction (4 tools, pure incremental).

**Pi caveat:** Pi has no native subagent/MCP repo artifacts — transformer ships skills (+ instruction merge via `AGENTS.md`); subagent/MCP installs are documented as unsupported on Pi unless via extension.

## Strategy

**Pure incremental migration:** Extract and certify **Claude Code transformer first** (behavior-identical to current `install.ts`). Only after parity, add Cursor → OpenCode → Pi transformers one at a time. `libs/core/src/install.ts` becomes a thin orchestrator calling `@viper-ai/harness`; templates stay the canonical source until a later artifact migration (not in this plan).

**Isolation:** No feature flag. Default init path unchanged; multi-tool is **opt-in** via `--targets claude-code,cursor,opencode,pi` on **greenfield** projects (see BC section).

## Backwards Compatibility & Migration

**External consumers:** **Semver-careful** — `@syncrea/viper-cli` default `viper init` must produce the same Claude paths, merges, and skill/agent IDs as today. Any new CLI surface (`--targets`) is additive. Document in CHANGELOG when multi-target is used.

**Data migration:** **_Not applicable for legacy upgrades._** Multi-tool install is **greenfield-only** — existing Claude-only repos are not auto-migrated. Users who want Cursor/OpenCode/Pi run `viper init --targets …` on a fresh tree or after manual cleanup; no backfill of `.viperrc.json` for old installs.

**`.viperrc.json`:** Written only when install runs with explicit `--targets` (including single non-default target). Absent file → uninstall keeps today's best-effort `SKILL_IDS`/`AGENT_IDS` sweep.

## Feature Flags / Isolation

**Decision: no feature flag.** Default `viper init` = Claude Code only (current behavior). Multi-tool harness runs only when `--targets` lists one or more of: `claude-code`, `cursor`, `opencode`, `pi`. Invalid or unknown target IDs fail fast with a clear error.

## Features

### Feature F1: Harness library & VHF schemas

Introduce `@viper-ai/harness` as the home for canonical schemas and transformer contracts.

#### Story F1.1: Scaffold library

- [ ] **T1.1.1**: generate `@nx/node:lib` harness with importPath `@viper-ai/harness` — agent:1
- [ ] **T1.1.2**: add `AgentToolId` union for four v1 tools plus `HarnessArtifact` kinds — agent:1 depends:T1.1.1 est:30m
- [ ] **T1.1.3**: export `TransformContext`, `TargetWrite`, `TransformFn` types from public API — agent:1 depends:T1.1.2 est:30m
- [ ] **T1.1.4**: run `echo y | npx nx sync` and fix project references — agent:1 depends:T1.1.1 est:15m

#### Story F1.2: VHF Zod schemas

- [ ] **T1.2.1**: add Zod schema for skill `SKILL.md` aligned with agentskills.io — agent:1 depends:T1.1.3 est:45m
- [ ] **T1.2.2**: add Zod schemas for subagent, hook, and mcp artifact kinds — agent:1 depends:T1.2.1 est:45m
- [ ] **T1.2.3**: add schema unit tests with valid and invalid fixtures — agent:1 depends:T1.2.2 est:30m

### Feature F2: Claude Code transformer (parity)

Refactor today's install paths into the first transformer without changing default output.

#### Story F2.1: Extract transformer

- [ ] **T2.1.1**: implement `loadViperBundle()` reading from `libs/templates` manifest — agent:2 depends:T1.2.3 est:45m
- [ ] **T2.1.2**: implement `claudeCodeTransformer` emitting skills, agents, mcp merge, hooks — agent:2 depends:T2.1.1 est:1h
- [ ] **T2.1.3**: add conformance test comparing transformer output to golden Claude tree — agent:2 depends:T2.1.2 est:1h tags:test

#### Story F2.2: Core delegation

- [ ] **T2.2.1**: refactor `installViper` to call harness with `['claude-code']` only — agent:2 depends:T2.1.3 est:45m
- [ ] **T2.2.2**: add regression test that default `viper init --non-interactive` layout is unchanged — agent:2 depends:T2.2.1 est:45m tags:test

### Feature F3: Multi-target CLI (opt-in)

Wire `--targets` and greenfield manifest without changing the default init path.

#### Story F3.1: CLI and manifest

- [ ] **T3.1.1**: add `--targets` option to `viper init` command spec — agent:3 depends:T2.2.2 est:30m
- [ ] **T3.1.2**: parse and validate target list against four allowed IDs — agent:3 depends:T3.1.1 est:30m
- [ ] **T3.1.3**: define `.viperrc.json` Zod schema and write on targeted install — agent:3 depends:T3.1.2 est:45m
- [ ] **T3.1.4**: orchestrate sequential transformer calls per selected target — agent:3 depends:T3.1.3,T2.2.1 est:1h

#### Story F3.2: Compat dedup

- [ ] **T3.2.1**: implement shared `.agents/skills/` emit when Claude and Cursor both selected — agent:3 depends:T3.1.4 est:45m
- [ ] **T3.2.2**: record per-target paths in manifest for uninstall — agent:3 depends:T3.2.1 est:30m

### Feature F4: Cursor transformer

Emit Cursor-native paths per Investigation support matrix (F for skill/subagent/mcp/hook).

#### Story F4.1: Cursor emit

- [ ] **T4.1.1**: implement `cursorTransformer` for skills and subagents — agent:4 depends:T3.1.4 est:1h
- [ ] **T4.1.2**: implement mcp merge into `.cursor/mcp.json` with key remap — agent:4 depends:T4.1.1 est:45m tags:io
- [ ] **T4.1.3**: implement hook transform to `.cursor/hooks.json` v1 — agent:4 depends:T4.1.2 est:1h
- [ ] **T4.1.4**: add Cursor conformance tests for skill and mcp paths — agent:4 depends:T4.1.3 est:45m tags:test

### Feature F5: OpenCode transformer

Emit `.opencode/` tree and `opencode.json` mcp block.

#### Story F5.1: OpenCode emit

- [ ] **T5.1.1**: implement `opencodeTransformer` for skills and subagents — agent:5 depends:T3.1.4 est:1h
- [ ] **T5.1.2**: implement mcp entry in `opencode.json` — agent:5 depends:T5.1.1 est:45m
- [ ] **T5.1.3**: add OpenCode conformance tests — agent:5 depends:T5.1.2 est:45m tags:test

### Feature F6: Pi transformer (partial)

Skills and instruction merge only; skip native subagent/MCP.

#### Story F6.1: Pi emit

- [ ] **T6.1.1**: implement `piTransformer` for skills under `.pi/skills/` — agent:6 depends:T3.1.4 est:45m
- [ ] **T6.1.2**: document Pi subagent and MCP gaps in harness README — agent:6 depends:T6.1.1 est:30m
- [ ] **T6.1.3**: add Pi skill conformance test — agent:6 depends:T6.1.1 est:30m tags:test

### Feature F7: Uninstall & init UX

Close the loop for greenfield multi-target and optional wizard refresh.

#### Story F7.1: Manifest uninstall

- [ ] **T7.1.1**: refactor `uninstallViper` to read `.viperrc.json` when present — agent:3 depends:T3.2.2 est:45m
- [ ] **T7.1.2**: keep legacy uninstall path when manifest missing — agent:3 depends:T7.1.1 est:30m
- [ ] **T7.1.3**: add uninstall tests for manifest and legacy modes — agent:3 depends:T7.1.2 est:45m tags:test

#### Story F7.2: Init wizard (optional)

- [ ] **T7.2.1**: replace skill/agent MultiSelect with agent-tool MultiSelect (4 options) — agent:7 depends:T4.1.4,T5.1.3,T6.1.3 est:1h
- [ ] **T7.2.2**: pass selected tools through to install orchestrator — agent:7 depends:T7.2.1,T3.1.4 est:45m

### Feature F8: Publish harness package

#### Story F8.1: npm surface

- [ ] **T8.1.1**: add harness build target and publish entry in workspace — agent:1 depends:T4.1.4,T5.1.3,T6.1.3 est:45m
- [ ] **T8.1.2**: document agentskills.io alignment and four-tool scope in harness README — agent:1 depends:T8.1.1 est:30m
- [ ] **T8.1.3**: run full verification chain lint test build — agent:1 depends:T7.1.3,T7.2.2,T8.1.2 est:30m

## Parallel Execution Map

**agent:1** (9 tasks, est ~4.5h)  
T1.1.1 → T1.1.2 → T1.1.3 → T1.1.4 → T1.2.1 → T1.2.2 → T1.2.3 → T8.1.1 → T8.1.2 → T8.1.3

**agent:2** (6 tasks, est ~5h)  
T2.1.1 → T2.1.2 → T2.1.3 → T2.2.1 → T2.2.2 (starts after T1.2.3)

**agent:3** (10 tasks, est ~6.5h)  
T3.1.1 → T3.1.2 → T3.1.3 → T3.1.4 → T3.2.1 → T3.2.2 → T7.1.1 → T7.1.2 → T7.1.3 (starts after T2.2.2)

**agent:4** (4 tasks, est ~3.5h)  
T4.1.1 → T4.1.2 → T4.1.3 → T4.1.4 (starts after T3.1.4; parallel with agents 5–6)

**agent:5** (3 tasks, est ~2.5h)  
T5.1.1 → T5.1.2 → T5.1.3 (starts after T3.1.4)

**agent:6** (3 tasks, est ~1.75h)  
T6.1.1 → T6.1.2 → T6.1.3 (starts after T3.1.4)

**agent:7** (2 tasks, est ~1.75h)  
T7.2.1 → T7.2.2 (starts after F4–F6 conformance; blocks T8.1.3)

**Critical path:** T1.1.1 → T1.1.2 → T1.1.3 → T1.2.1 → T1.2.2 → T1.2.3 → T2.1.1 → T2.1.2 → T2.1.3 → T2.2.1 → T2.2.2 → T3.1.1 → T3.1.2 → T3.1.3 → T3.1.4 → T4.1.1 → T4.1.2 → T4.1.3 → T4.1.4 → T7.2.1 → T7.2.2 → T8.1.3 (~**15.5h** sequential; wall clock lower with agents 4–6 parallel after T3.1.4)

## Acceptance Criteria

1. **Given** a repo with no prior VIPER install, **when** `viper init --non-interactive` runs with no `--targets`, **then** `.claude/skills/`, `.claude/agents/`, merged `.mcp.json`, and optional hooks match the pre-harness golden layout.
2. **Given** the same greenfield repo, **when** `viper init --non-interactive --targets cursor`, **then** Cursor skill/subagent/mcp/hook paths exist per Investigation emit table and `.viperrc.json` records the install.
3. **Given** `--targets claude-code,cursor`, **when** install completes, **then** skills are not duplicated (compat `.agents/skills/` or single-tree policy documented and tested).
4. **Given** `--targets opencode`, **when** install completes, **then** `.opencode/skills/` and `opencode.json` contain the viper MCP entry without clobbering unrelated servers.
5. **Given** `--targets pi`, **when** install completes, **then** `.pi/skills/` contains all six phase skills plus master and README states subagent/MCP are not installed on Pi.
6. **Given** a manifest from a targeted install, **when** `viper uninstall` runs, **then** only artifacts recorded in `.viperrc.json` are removed.
7. **Given** a legacy Claude-only install with no `.viperrc.json`, **when** `viper uninstall` runs, **then** behavior matches today's sweep-all-IDs uninstall.
8. **Given** invalid `--targets foo`, **when** init runs, **then** the CLI exits non-zero with an actionable error before writing files.
9. **Given** the harness package, **when** published, **then** `@viper-ai/harness` exports schemas, four transformers, and types usable without the CLI.
10. **Given** the monorepo verification chain, **when** `npx nx run-many -t lint,test,build` runs after implementation, **then** all targets pass.
