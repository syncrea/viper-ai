---
viper:
  schema: 1
  phase: investigation
  idea: 001-multi-agent-harness
  status: complete
  created: 2026-05-20T07:57:51.799Z
  updated: 2026-05-20T09:15:00.000Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: [harness, multi-agent, transformers, npm]
---

## Vocabulary

**Agent tool** — A product that runs autonomous coding agents in or against a repo (Claude Code, Cursor, GitHub Copilot, etc.). VIPER init will ask which agent tool(s) to support rather than which individual skills to install.

**Harness artifact** — A repo-local (or user-global) configuration file that shapes agent behavior: skills, subagents, rules, hooks, MCP config, commands/workflows, plugins, etc. Distinct from **VIPER phase artifacts** (`.viper/<idea>/*.md`), which are workflow documents and already tool-agnostic.

**VIPER Harness Format (VHF)** — VIPER-owned canonical schema for all harness artifact kinds. Skills align with [agentskills.io](https://agentskills.io/specification); extend only where the open standard has no equivalent (hooks, MCP, subagents). Published via `@viper-ai/harness` as an industry-facing open format.

**Transformer** — A pure function `(artifacts: HarnessArtifact[], ctx: TransformContext) => TargetWrite[]` that maps VHF entries to one agent tool's paths, frontmatter shapes, and merge policies. Composable; multiple targets run in one `viper init`.

**Agent Skills standard** — Open specification at [agentskills.io](https://agentskills.io/specification): directory per skill with required `SKILL.md`, YAML frontmatter (`name`, `description`), optional `scripts/`, `references/`, `assets/`. Adopted by Claude Code, Cursor, Copilot, Codex, OpenCode, Pi, Junie, Antigravity.

**Compat path** — Cross-tool directory alias (e.g. `.agents/skills/` read by Cursor, Codex, Copilot, Pi, Junie, Antigravity). Emitting here reduces duplicate trees when supporting multiple tools.

**Install manifest** — Record of which agent tools and artifact IDs were installed (planned: `.viperrc.json`). Required for correct uninstall and refresh; **not implemented today**.

**Subagent** — A delegated agent profile with its own system prompt and optional tool/model constraints. File-backed on most tools; runtime-only on Copilot (custom agent files are the portable equivalent).

**Hook** — Event-driven automation (shell command or LLM prompt) at lifecycle points (`preToolUse`, `postToolUse`, `sessionStart`, etc.). Schema and event names differ per tool.

**Plugin / bundle manifest** — JSON file (`.cursor-plugin/plugin.json`, `plugin.json`, `.codex-plugin/plugin.json`) that declares packaged skills, agents, hooks, MCP for marketplace distribution.

**Detection confidence** — `high` | `medium` | `low` | `none` assigned per tool from repo path signals. Init pre-checks tools at `high` or `medium`; falls back to Claude Code when nothing qualifies.

**Compat layer** — Shared paths (especially `.agents/skills/`) used by multiple tools. Presence alone does not imply a specific tool; exclusive signals disambiguate (e.g. `.agents/workflows/` → Antigravity, `.codex/agents/*.toml` → Codex).

## Current State

### Install pipeline (Claude Code only)

`viper init` → `installViper()` in `libs/core/src/install.ts`:

| Step             | Source                                               | Destination                                     |
| ---------------- | ---------------------------------------------------- | ----------------------------------------------- |
| Skills (6)       | `libs/templates/src/files/skills/*/SKILL.md`         | `.claude/skills/<id>/SKILL.md`                  |
| Subagents (3)    | `libs/templates/src/files/agents/*.md`               | `.claude/agents/<id>.md`                        |
| MCP              | `libs/templates/src/files/mcp/mcp.json`              | merge into root `.mcp.json`                     |
| Hooks (optional) | `libs/templates/src/files/hooks/settings.local.json` | merge into `.claude/settings.local.json`        |
| VIPER state      | inline                                               | `.viper/.gitignore`, `.viper/.viper-state.json` |
| Gitignore        | inline                                               | append `.viper/**/.viper-runtime/`              |

Templates are cataloged in `libs/templates/src/manifest.ts` (`SkillId`, `AgentId`, `TEMPLATES`). Resolution via `readTemplate()` / `resolveTemplateRoot()` in `libs/templates/src/loader.ts`; published copy at `dist/publish/templates/` via `tools/package.mjs`.

### Interactive init UX

`libs/tui/src/init/InitWizard.tsx` state machine: `banner → skills (MultiSelect) → agents (MultiSelect) → hooks → confirm → install`. User picks individual skill and subagent IDs. Non-interactive init installs **all** skills and agents with no tool selection.

### Uninstall

`libs/core/src/uninstall.ts` removes **all** known `SKILL_IDS` / `AGENT_IDS` regardless of what was installed; strips `mcpServers.viper`; removes hook commands containing `@viper-ai/cli`. No install manifest.

### Related but separate

- **Phase scaffolds** (`.viper/NNN-slug/*.md`) come from `viper new` / MCP phase tools — already tool-agnostic markdown + VIPER frontmatter (`libs/schema`).
- **`detectSpecTools()`** in `libs/core/src/spec-tools.ts` detects OpenSpec/SpecKit/GSD — **not wired to init** (planned in `docs/implementation-plan.md`).
- **Website** (`apps/website/content/integrations.md`) lists Cursor and Codex as planned; FAQ claims artifacts are portable.

### Gap summary

Paths, hook env vars (`CLAUDE_TOOL_INPUT_*`), and merge targets are hardcoded for Claude Code. No transformer abstraction, no multi-tool detection, no `.viperrc.json`.

## Constraints & Dependencies

- **Nx monorepo conventions**: new lib via `@nx/node:lib` (CJS). Business logic in `libs/`, thin CLI adapter in `apps/viper-cli/`.
- **Publish pipeline**: `tools/package.mjs` esbuild-bundles CLI/MCP; copies templates. Harness lib needs its own build target and npm publish entry.
- **Verification chain**: `npx nx format && npx nx run-many -t lint,test,build` after changes.
- **Backward compatibility**: existing users expect `viper init` to keep working for Claude Code; `--non-interactive` defaults must not regress.
- **Agent Skills spec** is the strongest cross-tool contract for skills; VIPER's 6 phase skills + master already match `SKILL.md` shape.
- **Hook portability is limited**: Claude uses `settings.local.json`; Cursor uses `.cursor/hooks.json` v1; Copilot uses `.github/hooks/*.json`; Codex uses `hooks.json` or TOML; Junie EAP supports `SessionStart` only.
- **MCP key naming varies**: `mcpServers` (Claude, Cursor, Copilot CLI) vs `servers` (VS Code) vs TOML blocks (Codex) vs `mcp` object (OpenCode).
- **Subagent format split**: Markdown + YAML (most tools) vs TOML (Codex) vs JSON inline (OpenCode).
- **Pi** has no first-class subagent or MCP repo artifacts — extensions only.

### Confirmed user decisions

| Decision         | Choice                                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| npm package      | `@viper-ai/harness` — same org as CLI, separately importable/publishable                                                                                           |
| v1 tool scope    | All 9 transformers from day one                                                                                                                                    |
| Canonical format | VHF own schema; skills aligned with agentskills.io (superset only if necessary); define hooks/MCP/subagents/rules/commands in VHF as the full open harness picture |
| Init UX          | Tool detection with smart defaults; multi-tool repos expected                                                                                                      |

## VHF Artifact Catalog & Tool Mapping

This section defines **what the open format covers** and **how each artifact maps to every agent tool**. Research covered all 9 targets via official docs (see spike notes under `.viper/001-multi-agent-harness/spikes/` when present).

### VHF artifact kinds (canonical open format)

VIPER will define schemas for these **harness artifact kinds**. Skills are agentskills.io-aligned; the rest are VHF-first (no industry standard yet).

| VHF kind        | Canonical on-disk (source)                                                       | Required fields                                                           | VIPER ships today?                           |
| --------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------- |
| **skill**       | `artifacts/skills/<id>/SKILL.md` + optional `scripts/`, `references/`, `assets/` | `name`, `description` (agentskills.io); body = markdown instructions      | Yes — 6 phase skills + master                |
| **subagent**    | `artifacts/subagents/<id>.md`                                                    | `name`, `description`; body = system prompt                               | Yes — ideator, investigator, executor        |
| **rule**        | `artifacts/rules/<id>.md`                                                        | `description`; optional `globs`, `alwaysApply`                            | No (future: project conventions)             |
| **instruction** | `artifacts/instructions/<id>.md`                                                 | Repo-wide or path-scoped guidance; optional `applyTo` globs               | No                                           |
| **command**     | `artifacts/commands/<id>.md`                                                     | Slash-invoked workflow; optional `description`                            | No (phase skills are skills, not commands)   |
| **hook**        | `artifacts/hooks/<id>.json`                                                      | `event`, `type` (`command`\|`prompt`), handler config, optional `matcher` | Yes — validate-on-edit (Claude-shaped today) |
| **mcp**         | `artifacts/mcp/<id>.json`                                                        | `mcpServers` map (canonical); transport + command/url                     | Yes — viper MCP entry                        |
| **plugin**      | `artifacts/plugin/manifest.json`                                                 | Bundle manifest referencing other artifacts                               | No (future distribution)                     |

**Not in VHF (runtime / out of scope):** built-in subagents (`explore`, `bash`, `browser`), chat modes (Copilot Ask/Edit/Agent), cloud-only dashboard config, canvas files, user-global-only paths (`~/.copilot/`, `~/.cursor/`).

### Support matrix: VHF kind → agent tool

Legend: **F** = full transform supported · **P** = partial / lossy · **—** = no native equivalent (skip or extension-only) · **C** = via compat path (`.agents/`, `.claude/`)

| VHF kind        | Claude Code     | Cursor      | Copilot IDE     | Copilot CLI | Antigravity       | Codex           | OpenCode            | Pi          | Junie            |
| --------------- | --------------- | ----------- | --------------- | ----------- | ----------------- | --------------- | ------------------- | ----------- | ---------------- |
| **skill**       | F               | F (C)       | F (C)           | F (C)       | F (C)             | F (C)           | F                   | F           | F                |
| **subagent**    | F               | F (C)       | F               | F (C)       | P (personas file) | P (→ TOML)      | F                   | — (ext)     | F                |
| **rule**        | F               | F           | F               | P           | F                 | P (→ AGENTS.md) | P                   | P           | F                |
| **instruction** | P (→ CLAUDE.md) | P (→ rules) | F               | F           | P                 | P               | P                   | P           | F                |
| **command**     | P (→ skill)     | P (→ skill) | F (prompt file) | P (→ skill) | F (workflow)      | P (deprecated)  | F                   | F (prompt)  | F                |
| **hook**        | F               | F           | P (preview)     | F           | P (CLI plugin)    | F               | — (plugin)          | — (ext)     | P (SessionStart) |
| **mcp**         | F               | F           | F (key remap)   | F           | F (path remap)    | P (→ TOML)      | F (→ opencode.json) | — (ext)     | F                |
| **plugin**      | F               | F           | P (preview)     | F           | F (CLI)           | F               | F (JS module)       | F (npm pkg) | —                |

### Per-tool emit paths (transformer output)

| Agent tool      | skill                                       | subagent                                | rule                                        | instruction                       | command                                        | hook                                                | mcp                                  |
| --------------- | ------------------------------------------- | --------------------------------------- | ------------------------------------------- | --------------------------------- | ---------------------------------------------- | --------------------------------------------------- | ------------------------------------ |
| **Claude Code** | `.claude/skills/<id>/SKILL.md`              | `.claude/agents/<id>.md`                | `.claude/rules/<id>.md`                     | `CLAUDE.md` (merge)               | `.claude/skills/<id>/` (prefer skill)          | `.claude/settings.local.json` → `hooks.PostToolUse` | `.mcp.json` merge                    |
| **Cursor**      | `.cursor/skills/<id>/` or `.agents/skills/` | `.cursor/agents/<id>.md`                | `.cursor/rules/<id>.mdc`                    | `AGENTS.md` (merge)               | `.cursor/skills/` + `disable-model-invocation` | `.cursor/hooks.json` v1                             | `.cursor/mcp.json`                   |
| **Copilot IDE** | `.github/skills/<id>/`                      | `.github/agents/<id>.agent.md`          | `.github/instructions/<id>.instructions.md` | `.github/copilot-instructions.md` | `.github/prompts/<id>.prompt.md`               | `.github/hooks/<id>.json`                           | `.vscode/mcp.json` (`servers`)       |
| **Copilot CLI** | `.github/skills/` (shared)                  | `.github/agents/`                       | `.github/instructions/`                     | `.github/copilot-instructions.md` | → skill or `.claude/commands/`                 | `.github/hooks/` or settings inline                 | `.github/mcp.json` or `.mcp.json`    |
| **Antigravity** | `.agents/skills/<id>/`                      | plugin `agents/` or `.agents/agents.md` | `.agents/rules/<id>.md`                     | `AGENTS.md` / `GEMINI.md`         | `.agents/workflows/<id>.md`                    | CLI plugin `hooks.json`                             | `mcp_config.json`                    |
| **Codex**       | `.agents/skills/<id>/`                      | `.codex/agents/<id>.toml`               | → `AGENTS.md` chain                         | `AGENTS.md`                       | → skill (prompts deprecated)                   | `.codex/hooks.json`                                 | `.codex/config.toml` `[mcp_servers]` |
| **OpenCode**    | `.opencode/skills/<id>/`                    | `.opencode/agents/<id>.md`              | → `AGENTS.md` / `instructions[]`            | `opencode.json`                   | `.opencode/commands/<id>.md`                   | plugin TS events                                    | `opencode.json` → `mcp`              |
| **Pi**          | `.pi/skills/<id>/`                          | — (extension)                           | → `AGENTS.md`                               | `AGENTS.md` / `SYSTEM.md`         | `.pi/prompts/<id>.md`                          | extension TS                                        | extension                            |
| **Junie**       | `.junie/skills/<id>/`                       | `.junie/agents/<id>.md`                 | `.junie/AGENTS.md`                          | `.junie/AGENTS.md`                | `.junie/commands/<id>.md`                      | `config.json` hooks (SessionStart)                  | `.junie/mcp/mcp.json`                |

### Field mapping notes (where formats diverge)

**Skill frontmatter**

| VHF field                  | Claude Code | Cursor           | Copilot                  | Codex    | Notes                   |
| -------------------------- | ----------- | ---------------- | ------------------------ | -------- | ----------------------- |
| `name`                     | required    | required (= dir) | required                 | required | agentskills.io          |
| `description`              | required    | required         | required                 | required | agentskills.io          |
| `allowed-tools`            | —           | —                | `allowed-tools`          | —        | experimental everywhere |
| `disable-model-invocation` | ✓           | ✓                | `user-invocable` inverse | —        | slash-only mode         |
| `paths` / `globs`          | `paths`     | `paths`          | —                        | —        | file-scoped skills      |

**Subagent frontmatter**

| VHF field     | Claude (.md)    | Cursor   | Copilot (.agent.md) | Codex (.toml)            | Junie                       |
| ------------- | --------------- | -------- | ------------------- | ------------------------ | --------------------------- |
| `name`        | ✓               | ✓        | ✓                   | `name`                   | ✓                           |
| `description` | ✓               | ✓        | ✓                   | `description`            | ✓                           |
| `tools`       | ✓               | —        | `tools: ["*"]`      | —                        | `tools` / `disallowedTools` |
| `model`       | —               | ✓        | ✓                   | `model`                  | via config                  |
| body          | markdown prompt | markdown | markdown            | `developer_instructions` | markdown                    |

**Hook canonical → target events**

| VHF event      | Claude         | Cursor         | Copilot                       | Codex          |
| -------------- | -------------- | -------------- | ----------------------------- | -------------- |
| `postToolUse`  | `PostToolUse`  | `postToolUse`  | `PostToolUse` / `postToolUse` | `PostToolUse`  |
| `preToolUse`   | `PreToolUse`   | `preToolUse`   | `PreToolUse`                  | `PreToolUse`   |
| `sessionStart` | `SessionStart` | `sessionStart` | `SessionStart`                | `SessionStart` |

Copilot accepts camelCase and PascalCase; emit both when targeting IDE + CLI.

**MCP canonical → target**

| VHF      | Claude/Cursor/Copilot CLI | Copilot IDE | Codex                     | OpenCode                   |
| -------- | ------------------------- | ----------- | ------------------------- | -------------------------- |
| root key | `mcpServers`              | `servers`   | TOML `[mcp_servers.name]` | `mcp.name` object          |
| stdio    | `command` + `args`        | same        | same                      | `type: local`, `command[]` |
| remote   | `url`                     | `url`       | streamable HTTP           | `type: remote`, `url`      |

### Multi-tool emit strategy

When user selects multiple tools in init:

1. **Skills** — if ≥2 targets read `.agents/skills/`, emit compat tree once; else emit per-tool paths
2. **Subagents** — no shared compat for all (Codex needs TOML separately); emit per target
3. **MCP** — merge viper entry into each target's config file with key remapping
4. **Hooks** — generate per-target (VIPER validate hook gets tool-specific shell/env vars)
5. **Record all emits** in `.viperrc.json` for uninstall

### What VIPER init will install (v1 bundle)

For each selected agent tool, transform and emit:

| Artifact        | IDs                                                     | Notes                                    |
| --------------- | ------------------------------------------------------- | ---------------------------------------- |
| skills          | `viper`, `viper-1-vision` … `viper-5-review`            | Same content, per-tool paths             |
| subagents       | `viper-ideator`, `viper-investigator`, `viper-executor` | Codex → TOML; Pi skipped                 |
| mcp             | `viper` server entry                                    | Merge, never overwrite unrelated servers |
| hook (optional) | `validate-viper-docs`                                   | Advisory or strict; per-target codegen   |

Rules, instructions, commands, and plugin manifest are **defined in VHF** but not shipped in v1 unless Plan adds project-level rules.

## External Dependencies

### Cross-tool artifact matrix

| Artifact kind | Claude Code                       | Cursor                                | Copilot IDE                       | Copilot CLI                 | Antigravity                               | Codex                       | OpenCode                      | Pi                       | Junie                  |
| ------------- | --------------------------------- | ------------------------------------- | --------------------------------- | --------------------------- | ----------------------------------------- | --------------------------- | ----------------------------- | ------------------------ | ---------------------- |
| **Skills**    | `.claude/skills/*/SKILL.md`       | `.cursor/skills/` + `.agents/skills/` | `.github/skills/` + compat        | same + `~/.copilot/skills/` | `.agents/skills/*/SKILL.md`               | `.agents/skills/`           | `.opencode/skills/`           | `.pi/skills/`            | `.junie/skills/`       |
| **Subagents** | `.claude/agents/*.md`             | `.cursor/agents/*.md`                 | `.github/agents/*.agent.md`       | + `.claude/agents/`         | `.agents/agents.md`; CLI plugin `agents/` | `.codex/agents/*.toml`      | `.opencode/agents/*.md`       | extension only           | `.junie/agents/*.md`   |
| **Rules**     | `CLAUDE.md`, `.claude/rules/*.md` | `.cursor/rules/*.mdc`, `AGENTS.md`    | `.github/copilot-instructions.md` | + `~/.copilot/`             | `GEMINI.md`, `.agents/rules/*.md`         | `AGENTS.md` chain           | `AGENTS.md`, `instructions[]` | `AGENTS.md`, `SYSTEM.md` | `.junie/AGENTS.md`     |
| **Commands**  | `.claude/commands/*.md` (legacy)  | `.cursor/commands/*.md` (→skills)     | `.github/prompts/*.prompt.md`     | `.claude/commands/*.md`     | `.agents/workflows/*.md`                  | deprecated `prompts/`       | `.opencode/commands/*.md`     | `.pi/prompts/*.md`       | `.junie/commands/*.md` |
| **Hooks**     | `.claude/settings.json`           | `.cursor/hooks.json`                  | `.github/hooks/*.json` (preview)  | settings inline             | CLI plugin `hooks.json`                   | `.codex/hooks.json`         | plugin events                 | extension TS             | `SessionStart` EAP     |
| **MCP**       | `.mcp.json`                       | `.cursor/mcp.json`                    | `.vscode/mcp.json`                | `.github/mcp.json`          | `mcp_config.json`                         | `config.toml`               | `opencode.json`               | extension                | `.junie/mcp/mcp.json`  |
| **Plugins**   | `.claude-plugin/plugin.json`      | `.cursor-plugin/plugin.json`          | preview                           | `plugin.json`               | CLI `plugin.json`                         | `.codex-plugin/plugin.json` | JS/TS modules                 | npm packages             | stub                   |

### Convergence signals

1. **[agentskills.io](https://agentskills.io/specification)** — shared skill contract.
2. **`.agents/` compat tree** — read by Cursor, Codex, Copilot, Pi, Junie, Antigravity.
3. **`AGENTS.md`** — de facto portable project instructions.
4. **Third-party path reading** — Cursor and Copilot read `.claude/skills/` and `.claude/agents/`.

### Tool detection design (smart init defaults)

**API** (proposed `libs/core/src/agent-tools.ts`):

```typescript
interface DetectAgentToolsResult {
  detected: AgentToolDetection[];
  suggested: AgentToolId[]; // pre-checked in init MultiSelect
  ambiguities: string[];
  compatLayer: { present: boolean; paths: string[] };
}
```

**Scoring:** strong = +3, weak = +1. Confidence: ≥3 exclusive → `high`; ≥3 shared → `medium`; 1–2 → `low`. **Suggested:** all `high` + `medium`; if empty → `['claude-code']`.

**Exclusive strong signals:**

| Tool        | Exclusive signals                                                             |
| ----------- | ----------------------------------------------------------------------------- |
| Claude Code | `.claude/skills/**/SKILL.md`, `.claude/agents/*.md`, `.claude/settings*.json` |
| Cursor      | `.cursor/rules/**/*.{mdc,md}`, `.cursor/mcp.json`, `.cursor/hooks.json`       |
| Copilot IDE | `.github/copilot-instructions.md`, `.vscode/mcp.json`                         |
| Copilot CLI | `.github/mcp.json`                                                            |
| Antigravity | `.agents/workflows/*.md`, `GEMINI.md`                                         |
| Codex       | `.codex/agents/*.toml`, `.codex/config.toml`                                  |
| OpenCode    | `opencode.json`, `.opencode/skills/**`                                        |
| Pi          | `.pi/skills/**`, `.pi/settings.json`                                          |
| Junie       | `.junie/skills/**`, `.junie/mcp/mcp.json`                                     |

**Overlap rules:** `.agents/skills/` alone → compat only; `.mcp.json` → weak for Claude + Copilot CLI; ignore `node_modules/`; user-global paths not scannable.

**Spike on this repo:** Claude Code `high`; Copilot CLI `low` (shared `.mcp.json` only) — correctly not suggested.

Spike notes (all under `.viper/001-multi-agent-harness/spikes/`):

| Spike                 | Path                                                                 |
| --------------------- | -------------------------------------------------------------------- |
| Claude Code artifacts | `claude-code-artifacts/INVESTIGATION.md`                             |
| Install architecture  | `install-architecture/README.md`                                     |
| Tool detection        | `tool-detection/DETECTION.md`, `tool-detection/scan-agent-tools.mjs` |
| External tools index  | `external-tool-artifacts/README.md`                                  |

### Documentation sources

- Claude Code: [code.claude.com/docs](https://code.claude.com/docs/en/claude-directory)
- Cursor: [cursor.com/docs/skills](https://cursor.com/docs/skills)
- Copilot: [customization cheat sheet](https://docs.github.com/copilot/reference/customization-cheat-sheet)
- Codex: [developers.openai.com/codex/skills](https://developers.openai.com/codex/skills)
- OpenCode: [opencode.ai/docs/skills](https://opencode.ai/docs/skills)
- Pi: [github.com/earendil-works/pi](https://github.com/earendil-works/pi/tree/main/packages/coding-agent/docs)
- Junie: [junie.jetbrains.com/docs](https://junie.jetbrains.com/docs/agent-skills.html)
- Antigravity: [antigravity.google/docs/skills](https://antigravity.google/docs/skills)

## Risks & Unknowns

| Risk                              | Impact                                                | Re-investigation trigger                                     |
| --------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------ |
| All 9 transformers in v1          | Codex TOML, Pi extensions, Junie EAP hooks may slip   | Per-tool conformance tests or explicit partial-support flags |
| Hook transform complexity         | Validate hook may not port cleanly                    | Hook transformer spike on 2+ targets                         |
| Codex subagent TOML               | Lossy Markdown → TOML                                 | Prototype transform before Plan locks schema                 |
| Pi subagent/MCP gap               | Executor subagents not installable without extension  | Pi transformer scope review                                  |
| Copilot dual MCP emit             | Need `.vscode/mcp.json` + `.mcp.json`                 | Copilot transformer implementation                           |
| Cursor commands→skills (2.4)      | `.cursor/commands/` may be short-lived                | Cursor version baseline                                      |
| Junie hooks EAP                   | Only `SessionStart`                                   | Junie GA release notes                                       |
| Install manifest absent           | Multi-target uninstall breaks                         | Must ship with multi-target init                             |
| Phase skill `/viper-*` references | Transformed skills need tool-specific invocation docs | Content strategy per target                                  |

## Recommendations for Plan

### 1. New Nx library `@viper-ai/harness`

```typescript
type AgentToolId = 'claude-code' | 'cursor' | 'copilot' | 'copilot-cli' | 'antigravity' | 'codex' | 'opencode' | 'pi' | 'junie';

interface HarnessArtifact {
  id: string;
  kind: 'skill' | 'subagent' | 'rule' | 'hook' | 'mcp' | 'command' | 'plugin';
}

export { detectAgentTools, defaultTargets, transformers, schema };
```

First transformer: `claudeCodeTransformer` — 1:1 refactor of `install.ts`.

### 2. VHF layout

```
harness/
  schema/          # Zod + JSON Schema (skill.json agentskills.io-aligned)
  artifacts/       # VIPER maintained set (migrated from templates)
  transformers/    # pure fn per AgentToolId
```

### 3. Refactor `viper init`

```
banner → detect → targets (MultiSelect) → hooks → confirm → install
```

Flags: `--targets claude-code,cursor,...`. Persist to `.viperrc.json`.

### 4. Plan work ordering

1. Scaffold `@nx/node:lib` harness + VHF Zod schemas
2. Extract `claudeCodeTransformer` from `install.ts`
3. Implement `detectAgentTools()` + `.viperrc.json` manifest
4. Migrate templates → VHF `artifacts/`
5. Build remaining 8 transformers with conformance tests
6. Refactor InitWizard + CLI flags
7. Manifest-driven uninstall
8. npm publish `@viper-ai/harness` + agentskills.io alignment doc
9. Wire `detectSpecTools()` into init confirm step

### 5. Out of scope

- `.viper/<idea>/*.md` phase documents
- `plan.md` task DAG
- `viper-mcp` server implementation
