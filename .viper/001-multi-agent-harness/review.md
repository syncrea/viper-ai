---
viper:
  schema: 1
  phase: review
  idea: 001-multi-agent-harness
  status: complete
  created: 2026-05-20T07:57:51.799Z
  updated: 2026-05-20T13:10:14.399Z
  authors: [gion@syncrea.ch]
  related: []
  upstream:
    - .viper/001-multi-agent-harness/investigation.md
    - .viper/001-multi-agent-harness/plan.md
    - .viper/001-multi-agent-harness/execution.md
  tags: [harness, multi-agent, review]
---

## Summary

VIPER can now install its skills, subagents, MCP entry, and optional validation hooks into **four agent tools** — Claude Code, Cursor, OpenCode, and Pi — from a single canonical template bundle. A new `@viper-ai/harness` library defines the VIPER Harness Format (VHF) schemas and pure per-tool transformers; `viper init` defaults to the same Claude-only behavior as before, while `--targets claude-code,cursor,...` opts into multi-tool greenfield installs that record what was written in `.viperrc.json` for precise uninstall. The init wizard asks which agent tools to support instead of which individual skills to pick.

## Demo Walkthrough

### 1. From Claude-only hardcoding to a transformer abstraction

Investigation found that `viper init` wrote exclusively to `.claude/` paths with no manifest, no tool detection, and no way to support Cursor, OpenCode, or Pi. Plan scoped v1 to four tools (not the nine mapped in Investigation) and mandated Claude parity first. The harness library introduces `TransformFn`, `TargetWrite`, and `HarnessArtifact` as the contract every tool transformer implements.

*See: `libs/harness/src/types.ts`, `libs/harness/src/transform.ts`, commit `aa226d0`*

**[PAUSE]**

### 2. VHF schemas validate the canonical artifact shapes

Skills align with [agentskills.io](https://agentskills.io/specification) via `SkillFrontmatterSchema`; subagent, hook, and MCP kinds get VIPER-owned Zod schemas with fixture-backed unit tests. Templates remain the source bundle — `loadViperBundle()` reads `@viper-ai/templates` and produces VHF-shaped artifacts transformers consume.

*See: `libs/harness/src/schema/`, `libs/harness/src/load-bundle.ts`, `libs/harness/src/schema/schema.spec.ts`*

**[PAUSE]**

### 3. Claude Code transformer at parity with legacy install

`claudeCodeTransformer` emits the same tree the old `install.ts` wrote: `.claude/skills/`, `.claude/agents/`, merged `.mcp.json`, optional PostToolUse hooks. Golden-tree conformance specs lock this behavior so default `viper init --non-interactive` cannot regress silently.

*See: `libs/harness/src/transformers/claude-code.ts`, `libs/harness/src/transformers/__golden__/claude-code/`, `libs/core/src/install-layout.spec.ts`*

**[PAUSE]**

### 4. installViper delegates to harness; default path unchanged

`installViper` now calls `loadViperBundle()` + `claudeCodeTransformer` + `applyTargetWrites()` when no `--targets` is passed. Omitting targets means no `.viperrc.json` — semver-safe for existing Claude-only users.

*See: `libs/core/src/install.ts`, commit `e8c641e`*

**[PAUSE]**

### 5. Opt-in multi-target via `--targets` and `.viperrc.json`

The CLI accepts `--targets claude-code,cursor,opencode,pi` (comma-separated, validated, deduped). Targeted installs orchestrate transformers sequentially, write `.viperrc.json` with per-path uninstall metadata, and fail fast on unknown IDs.

*See: `apps/viper-cli/src/commands/init.ts`, `libs/core/src/targets.ts`, `libs/harness/src/viperrc.ts`, commit `d306c71`*

**[PAUSE]**

### 6. Shared `.agents/skills/` compat when Claude + Cursor only

When both Claude Code and Cursor are selected — and neither Pi nor OpenCode is — skills emit once under `.agents/skills/` to avoid duplicate trees. Cursor skips its native `.cursor/skills/` in that case; Claude still gets `.claude/skills/`. Pi and OpenCode also index `.agents/skills/`, so compat is suppressed when they are in the target set to prevent skill-ID collisions.

*See: `libs/harness/src/compat-skills.ts`, `libs/harness/README.md` "Multi-target overlap"*

**[PAUSE]**

### 7. Cursor transformer: skills, subagents, MCP, hooks v1

`cursorTransformer` maps the VIPER bundle to `.cursor/skills/` (or compat), `.cursor/agents/`, merged `.cursor/mcp.json`, and `.cursor/hooks.json` v1. Conformance tests and a golden tree verify paths and merge policies.

*See: `libs/harness/src/transformers/cursor.ts`, `libs/harness/src/transformers/cursor.conformance.spec.ts`*

**[PAUSE]**

### 8. OpenCode transformer: `.opencode/` tree + `opencode.json` MCP

OpenCode gets skills and subagents under `.opencode/` and an MCP block in `opencode.json` via the `mcp-opencode` merge policy in `applyTargetWrites`. Hooks are out of scope (OpenCode uses plugin events).

*See: `libs/harness/src/transformers/opencode.ts`, `libs/harness/src/apply-writes.ts`*

**[PAUSE]**

### 9. Pi transformer: skills + AGENTS.md only (partial by design)

Pi has no native subagent or MCP repo artifacts. `piTransformer` installs skills under `.pi/skills/` and merges a marked VIPER block into repo-root `AGENTS.md`. The harness README documents the gaps explicitly.

*See: `libs/harness/src/transformers/pi.ts`, `libs/harness/README.md` "Pi — partial support"*

**[PAUSE]**

### 10. Manifest-driven uninstall with legacy fallback

`viper uninstall` reads `.viperrc.json` when present and removes only recorded artifacts (files, directories, MCP entries, hook commands). Without a manifest, the legacy sweep of all known skill/agent IDs still runs — preserving behavior for pre-harness installs.

*See: `libs/core/src/uninstall.ts`, `libs/core/src/install-manifest.ts`*

**[PAUSE]**

### 11. Init wizard: pick agent tools, not individual skills

The TUI flow is now `banner → targets (MultiSelect) → hooks → confirm → install`. Users choose from Claude Code, Cursor, OpenCode, and Pi; the confirm screen shows the selected tools before install runs.

*See: `libs/tui/src/init/InitWizard.tsx`, commit `c664b1d`*

**[PAUSE]**

### 12. Publishable `@viper-ai/harness` package

`npm run package:harness` assembles `dist/publish-harness/` with schemas, all four transformers, and types usable without the CLI. The website integrations page was refreshed to reflect multi-tool scope.

*See: `tools/package-harness.mjs`, `libs/harness/README.md`, commit `fbd168b`*

**[PAUSE]**

## Deviations from Plan

### Scope narrowed from Investigation's nine tools to Plan's four

Investigation mapped nine agent tools and recommended all nine transformers from day one. Plan (with user direction) scoped v1 to Claude Code, Cursor, OpenCode, and Pi only. Execute followed Plan exactly — no deviation within the plan itself.

### Compat-layer policy refined post-execute

Plan specified `.agents/skills/` when Claude and Cursor are both selected. Runtime testing revealed Pi and OpenCode also index that compat tree, causing skill collisions. `shouldEmitAgentsCompatSkills()` now returns false when Pi or OpenCode is in the target set — a behavioral refinement not in the original Plan acceptance criteria but documented in the harness README.

### Execution recorded no formal Plan Deviations

The Execute phase Change Log lists `_None._` under Plan Deviations. The compat-layer refinement above was captured in README and uncommitted working-tree changes at review time.

## Loose Ends / Follow-ups

| Follow-up | Candidate slug | Notes |
| --------- | -------------- | ----- |
| Five remaining transformers (Copilot IDE/CLI, Antigravity, Codex, Junie) | `002-harness-remaining-tools` | Investigation support matrix already mapped; Codex TOML and Junie EAP hooks are the hard parts |
| `detectAgentTools()` smart init defaults | `003-agent-tool-detection` | Investigation designed scoring API; Plan explicitly deferred |
| Wire `detectSpecTools()` into init confirm step | `004-spec-tools-init` | Exists in core but not connected to init UX |
| Migrate templates from `libs/templates` to VHF `artifacts/` layout | `005-vhf-artifact-migration` | Plan kept templates as canonical source for v1 |
| VHF rules, instructions, commands, plugin kinds | `006-vhf-extended-artifacts` | Schemas defined in Investigation; not shipped in v1 bundle |
| Commit compat-layer collision fix | — | Small uncommitted delta in `compat-skills.ts` + tests at review time |
| OpenCode slash commands (`.opencode/commands/`) | `007-opencode-slash-commands` | Skills install via skill tool; `/viper` style commands need separate emit |
| npm publish `@viper-ai/harness` to registry | — | `package:harness` script exists; external npm release not verified in Execute |
