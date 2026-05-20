---
viper:
  schema: 1
  phase: execution
  idea: 001-multi-agent-harness
  status: complete
  created: 2026-05-20T07:57:51.799Z
  updated: 2026-05-20T09:26:22.983Z
  authors: [gion@syncrea.ch]
  related: []
  upstream:
    - .viper/001-multi-agent-harness/investigation.md
    - .viper/001-multi-agent-harness/plan.md
  tags: []
---

## Status

- [x] **T1.1.1**: generate `@nx/node:lib` harness with importPath `@viper-ai/harness` — agent:1
- [x] **T1.1.2**: add `AgentToolId` union for four v1 tools plus `HarnessArtifact` kinds — agent:1 depends:T1.1.1
- [x] **T1.1.3**: export `TransformContext`, `TargetWrite`, `TransformFn` types from public API — agent:1 depends:T1.1.2
- [x] **T1.1.4**: run `echo y | npx nx sync` and fix project references — agent:1 depends:T1.1.1
- [x] **T1.2.1**: add Zod schema for skill `SKILL.md` aligned with agentskills.io — agent:1 depends:T1.1.3
- [x] **T1.2.2**: add Zod schemas for subagent, hook, and mcp artifact kinds — agent:1 depends:T1.2.1
- [x] **T1.2.3**: add schema unit tests with valid and invalid fixtures — agent:1 depends:T1.2.2
- [x] **T2.1.1**: implement `loadViperBundle()` reading from `libs/templates` manifest — agent:2 depends:T1.2.3
- [x] **T2.1.2**: implement `claudeCodeTransformer` emitting skills, agents, mcp merge, hooks — agent:2 depends:T2.1.1
- [x] **T2.1.3**: add conformance test comparing transformer output to golden Claude tree — agent:2 depends:T2.1.2
- [x] **T2.2.1**: refactor `installViper` to call harness with `['claude-code']` only — agent:2 depends:T2.1.3
- [x] **T2.2.2**: add regression test that default `viper init --non-interactive` layout is unchanged — agent:2 depends:T2.2.1
- [x] **T3.1.1**: add `--targets` option to `viper init` command spec — agent:3 depends:T2.2.2
- [x] **T3.1.2**: parse and validate target list against four allowed IDs — agent:3 depends:T3.1.1
- [x] **T3.1.3**: define `.viperrc.json` Zod schema and write on targeted install — agent:3 depends:T3.1.2
- [x] **T3.1.4**: orchestrate sequential transformer calls per selected target — agent:3 depends:T3.1.3,T2.2.1
- [x] **T3.2.1**: implement shared `.agents/skills/` emit when Claude and Cursor both selected — agent:3 depends:T3.1.4
- [x] **T3.2.2**: record per-target paths in manifest for uninstall — agent:3 depends:T3.2.1
- [x] **T4.1.1**: implement `cursorTransformer` for skills and subagents — agent:4 depends:T3.1.4
- [x] **T4.1.2**: implement mcp merge into `.cursor/mcp.json` with key remap — agent:4 depends:T4.1.1
- [x] **T4.1.3**: implement hook transform to `.cursor/hooks.json` v1 — agent:4 depends:T4.1.2
- [x] **T4.1.4**: add Cursor conformance tests for skill and mcp paths — agent:4 depends:T4.1.3
- [x] **T5.1.1**: implement `opencodeTransformer` for skills and subagents — agent:5 depends:T3.1.4
- [x] **T5.1.2**: implement mcp entry in `opencode.json` — agent:5 depends:T5.1.1
- [x] **T5.1.3**: add OpenCode conformance tests — agent:5 depends:T5.1.2
- [x] **T6.1.1**: implement `piTransformer` for skills under `.pi/skills/` — agent:6 depends:T3.1.4
- [x] **T6.1.2**: document Pi subagent and MCP gaps in harness README — agent:6 depends:T6.1.1
- [x] **T6.1.3**: add Pi skill conformance test — agent:6 depends:T6.1.1
- [x] **T7.1.1**: refactor `uninstallViper` to read `.viperrc.json` when present — agent:3 depends:T3.2.2
- [x] **T7.1.2**: keep legacy uninstall path when manifest missing — agent:3 depends:T7.1.1
- [x] **T7.1.3**: add uninstall tests for manifest and legacy modes — agent:3 depends:T7.1.2
- [x] **T7.2.1**: replace skill/agent MultiSelect with agent-tool MultiSelect (4 options) — agent:7 depends:T4.1.4,T5.1.3,T6.1.3
- [x] **T7.2.2**: pass selected tools through to install orchestrator — agent:7 depends:T7.2.1,T3.1.4
- [x] **T8.1.1**: add harness build target and publish entry in workspace — agent:1 depends:T4.1.4,T5.1.3,T6.1.3
- [x] **T8.1.2**: document agentskills.io alignment and four-tool scope in harness README — agent:1 depends:T8.1.1
- [x] **T8.1.3**: run full verification chain lint test build — agent:1 depends:T7.1.3,T7.2.2,T8.1.2

## Change Log

### Feature 1 — Harness library & VHF schemas

#### T1.1.1 — Scaffold @viper-ai/harness Nx CJS library via @nx/node:lib

- `+ libs/harness/package.json`
- `+ libs/harness/tsconfig.json`
- `+ libs/harness/tsconfig.lib.json`
- `+ libs/harness/tsconfig.spec.json`
- `+ libs/harness/jest.config.cts`
- `+ libs/harness/eslint.config.mjs`
- `+ libs/harness/README.md`
- `+ libs/harness/src/index.ts`
- `+ libs/harness/src/lib/harness.ts`
- `+ libs/harness/src/lib/harness.spec.ts`
- `~ tsconfig.json`

#### T1.1.2 — Add AgentToolId union and HarnessArtifact kind types

- `+ libs/harness/src/types.ts`
- `+ libs/harness/src/types.spec.ts`

#### T1.1.3 — Export TransformContext, TargetWrite, and TransformFn from public API

- `+ libs/harness/src/transform.ts`
- `~ libs/harness/src/index.ts`
- Verified: tests, lint

#### T1.1.4 — Run nx sync; workspace project references already up to date

- `~ tsconfig.json`
- Verified: build

#### T1.2.1 — Add agentskills.io-aligned Zod schema and parser for SKILL.md

- `+ libs/harness/src/schema/skill.ts`
- `+ libs/harness/src/schema/parse-frontmatter.ts`
- `~ libs/harness/package.json`
- Verified: tests, lint

#### T1.2.2 — Add Zod schemas for subagent, hook, and MCP artifact kinds

- `+ libs/harness/src/schema/subagent.ts`
- `+ libs/harness/src/schema/hook.ts`
- `+ libs/harness/src/schema/mcp.ts`
- `+ libs/harness/src/schema/index.ts`
- Verified: tests, lint

#### T1.2.3 — Add schema unit tests with valid and invalid fixtures

- `+ libs/harness/src/schema/schema.spec.ts`
- `+ libs/harness/src/schema/__fixtures__/valid-skill.md`
- `+ libs/harness/src/schema/__fixtures__/invalid-skill-name.md`
- `+ libs/harness/src/schema/__fixtures__/invalid-skill-description.md`
- `+ libs/harness/src/schema/__fixtures__/valid-subagent.md`
- `+ libs/harness/src/schema/__fixtures__/invalid-subagent-empty-body.md`
- `+ libs/harness/src/schema/__fixtures__/valid-vhf-hook.json`
- `+ libs/harness/src/schema/__fixtures__/valid-claude-hooks.json`
- `+ libs/harness/src/schema/__fixtures__/valid-mcp.json`
- Verified: tests, lint, build

### Feature 2 — Claude Code transformer (parity)

#### T2.1.1 — loadViperBundle reads templates manifest into VHF-shaped HarnessArtifact[]

- `+ libs/harness/src/load-bundle.ts`
- `+ libs/harness/src/load-bundle.spec.ts`
- `~ libs/harness/package.json`
- `~ libs/harness/tsconfig.lib.json`
- Verified: tests

#### T2.1.2 — claudeCodeTransformer + applyTargetWrites match legacy install.ts paths and merges

- `+ libs/harness/src/transformers/claude-code.ts`
- `+ libs/harness/src/apply-writes.ts`
- `~ libs/harness/src/transform.ts`
- `~ libs/harness/src/index.ts`
- Verified: tests

#### T2.1.3 — Golden-tree conformance spec for claudeCodeTransformer default bundle

- `+ libs/harness/src/transformers/claude-code.conformance.spec.ts`
- `+ libs/harness/src/transformers/__golden__/claude-code`
- Verified: tests

#### T2.2.1 — installViper delegates to harness claude-code path only

- `~ libs/core/src/install.ts`
- `~ libs/core/package.json`
- `~ libs/core/tsconfig.lib.json`
- Verified: tests

#### T2.2.2 — install-layout regression spec asserts default non-interactive tree parity

- `+ libs/core/src/install-layout.spec.ts`
- Verified: tests

### Feature 3 — Multi-target CLI (opt-in)

#### T3.1.1 — Added --targets to viper init command spec

- Verified: test, lint

#### T3.1.2 — parseTargetList validates four allowed agent tool IDs

#### T3.1.3 — ViperRcSchema in harness; written on targeted install only

#### T3.1.4 — installWithTargets orchestrates transformers sequentially with preflight

#### T3.2.1 — agentsCompatSkillWrites when claude-code and cursor both selected

#### T3.2.2 — Manifest records artifacts and compatPaths for uninstall

### Feature 4 — Cursor transformer

#### T4.1.1 — Implemented cursorTransformer skills and subagents emit paths

- `+ libs/harness/src/transformers/cursor.ts`
- Verified: test

#### T4.1.2 — MCP merge into .cursor/mcp.json with mcpServers key remap

- `~ libs/harness/src/transformers/cursor.ts`
- Verified: test

#### T4.1.3 — Hook transform to .cursor/hooks.json v1

- `~ libs/harness/src/transformers/cursor.ts`
- Verified: test

#### T4.1.4 — Implemented cursorTransformer with skills, subagents, MCP merge, hooks v1, and conformance tests

- `+ libs/harness/src/transformers/cursor.ts`
- `+ libs/harness/src/transformers/cursor.spec.ts`
- `+ libs/harness/src/transformers/cursor.conformance.spec.ts`
- `+ libs/harness/src/transformers/__golden__/cursor/`
- `~ libs/harness/src/transformers/registry.ts`
- `~ libs/harness/src/index.ts`
- `~ libs/harness/src/transform.ts`
- `~ libs/harness/src/apply-writes.ts`
- `~ libs/harness/src/viperrc.ts`
- `~ libs/core/src/install.ts`
- `~ libs/core/src/install-manifest.ts`
- `~ libs/core/src/install-targets.spec.ts`
- `~ libs/core/src/uninstall.ts`
- Verified: test, lint

### Feature 5 — OpenCode transformer

#### T5.1.1 — opencodeTransformer emits .opencode/skills and .opencode/agents paths

- `+ libs/harness/src/transformers/opencode.ts`
- `~ libs/harness/src/transformers/registry.ts`
- `~ libs/harness/src/index.ts`

#### T5.1.2 — opencode.json mcp.viper merge via mcp-opencode policy in apply-writes

- `~ libs/harness/src/apply-writes.ts`
- `~ libs/harness/src/transform.ts`

#### T5.1.3 — OpenCode conformance tests and golden tree under **golden**/opencode

- `+ libs/harness/src/transformers/opencode.conformance.spec.ts`
- `+ libs/harness/src/transformers/__golden__/opencode/`
- Verified: test

### Feature 6 — Pi transformer (partial)

#### T6.1.1 — Implemented piTransformer: .pi/skills/ emit, AGENTS.md merge via agents-md-viper, registered in registry

- `+ libs/harness/src/transformers/pi.ts`
- `~ libs/harness/src/transformers/registry.ts`
- `~ libs/harness/src/transform.ts`
- `~ libs/harness/src/apply-writes.ts`
- `~ libs/harness/src/index.ts`
- Verified: test

#### T6.1.2 — Documented Pi partial support and subagent/MCP/hook gaps in libs/harness/README.md

- `~ libs/harness/README.md`

#### T6.1.3 — Added pi.conformance.spec.ts and **golden**/pi golden tree for skills + AGENTS.md

- `+ libs/harness/src/transformers/pi.conformance.spec.ts`
- `+ libs/harness/src/transformers/__golden__/pi`
- Verified: test

### Feature 7 — Uninstall & init UX

#### T7.1.1 — uninstallViper reads .viperrc.json and removes recorded artifacts

#### T7.1.2 — Legacy SKILL_IDS/AGENT_IDS sweep when manifest absent

#### T7.1.3 — Uninstall tests for manifest and legacy modes

- Verified: test, lint

#### T7.2.1 — Replaced skills/agents MultiSelect steps with agent-tool MultiSelect (claude-code, cursor, opencode, pi) in InitWizard.

- `~ libs/tui/src/init/InitWizard.tsx`
- Verified: lint, build

#### T7.2.2 — Wired selected targets through installViper({ targets }) in InitWizard install step; confirm screen shows chosen tools.

- `~ libs/tui/src/init/InitWizard.tsx`
- Verified: lint, build

### Feature 8 — Publish harness package

#### T8.1.1 — Added nx package target, package-harness.mjs script, and harness to nx release projects

- `+ tools/package-harness.mjs`
- `~ libs/harness/package.json`
- `~ package.json`
- `~ nx.json`

#### T8.1.2 — Documented agentskills.io alignment, four-tool v1 scope, and updated target support table

- `~ libs/harness/README.md`

#### T8.1.3 — Full verification chain green; regenerated golden trees and excluded them from Prettier

- `~ .prettierignore`
- `~ libs/harness/src/transformers/__golden__/`
- Verified: format, lint, test, build

## Plan Deviations

_None._

## Notes

_None._
