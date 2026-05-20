---
section:
  id: '06'
  kicker: 'VIPER Harness Format'
  title: 'VHF — one canonical schema, many agent tools.'
intro: |
  VIPER phase artifacts (`.viper/<idea>/*.md`) stay tool-agnostic. Harness artifacts are different: they are the repo-local files that teach an agent how to run VIPER — skills, subagents, hooks, MCP entries, and related config.

  VIPER Harness Format (VHF) is the open schema and TypeScript library that describes those artifacts in a single canonical shape, then transforms them into each product's native paths (Claude Code, Cursor, OpenCode, Pi).
purpose:
  - 'Interchange — validate and generate harness config without hand-copying paths per tool.'
  - 'Transform — pure functions map VHF to `.claude/`, `.cursor/`, `.opencode/`, `.pi/`, etc., with merge policies for JSON (MCP, hooks).'
  - 'Extend — third-party bundles can ship VHF-shaped artifacts and reuse the same validators and transformers the CLI uses.'
npm:
  package: '@viper-ai/harness'
  install: 'npm install @viper-ai/harness'
  note: 'Published from `libs/harness/` via `npm run package:libs`. Template content is `@viper-ai/templates` (separate package); the CLI wires templates into harness transformers.'
artifactKinds:
  - kind: skill
    standard: agentskills.io
    schema: 'SkillFrontmatterSchema, parseSkillMarkdown()'
    description: 'Directory per skill with `SKILL.md`; required `name` and `description` in YAML frontmatter.'
  - kind: subagent
    standard: VHF
    schema: 'SubagentFrontmatterSchema, parseSubagentMarkdown()'
    description: 'Markdown file with YAML frontmatter (`name`, `description`) and a non-empty system-prompt body.'
  - kind: hook
    standard: VHF
    schema: 'VhfHookSchema, ClaudeHookBundleSchema'
    description: 'Canonical events (`postToolUse`, `preToolUse`, `sessionStart`) with command or prompt handlers; Claude bundle shape also validated.'
  - kind: mcp
    standard: VHF
    schema: 'VhfMcpSchema, McpServerEntrySchema'
    description: 'Root key `mcpServers` with at least one stdio or remote server entry (`command` or `url`).'
  - kind: rule
    standard: VHF (planned emit)
    schema: 'Defined in catalog; no parser shipped in v1'
    description: 'Project rules with optional `globs` / `alwaysApply` — schema reserved for future transformers.'
  - kind: instruction
    standard: VHF (planned emit)
    schema: 'Defined in catalog; no parser shipped in v1'
    description: 'Repo-wide guidance; often merged into `AGENTS.md` / `CLAUDE.md` at transform time.'
  - kind: command
    standard: VHF (planned emit)
    schema: 'Defined in catalog; no parser shipped in v1'
    description: 'Slash-invoked workflows; VIPER phase flows use skills, not commands.'
  - kind: plugin
    standard: VHF (planned emit)
    schema: 'Defined in catalog; no parser shipped in v1'
    description: 'Bundle manifest referencing other artifacts for marketplace distribution.'
schemasNote: |
  All parsers and Zod schemas export from `@viper-ai/harness` (`src/schema/`). Skills are the only kind aligned to an external standard; the rest are VHF-first until the ecosystem converges.

  Core types: `HarnessArtifact`, `HarnessArtifactKind`, `AgentToolId`, `TransformContext`, `TargetWrite`, `TransformFn`.
targets:
  - id: claude-code
    transformer: claudeCodeTransformer
    note: 'Default `viper init`; parity with legacy install paths.'
  - id: cursor
    transformer: cursorTransformer
    note: '`.cursor/skills/`, agents, MCP, hooks v1; compat `.agents/skills/` when paired with Claude.'
  - id: opencode
    transformer: opencodeTransformer
    note: '`.opencode/` tree and `opencode.json` `mcp` block.'
  - id: pi
    transformer: piTransformer
    note: 'Skills + `AGENTS.md` merge only; subagents and MCP documented as gaps.'
api:
  - name: loadViperBundle() on @viper-ai/templates
    desc: 'VIPER app helper — loads the maintained template tree as `HarnessArtifact[]` (not exported from harness).'
  - name: getTransformerForTarget(id)
    desc: 'Resolve the transformer for `claude-code` | `cursor` | `opencode` | `pi`.'
  - name: availableTransformers()
    desc: 'List target IDs registered in this package release.'
  - name: applyTargetWrites(root, writes, force)
    desc: 'Apply `TargetWrite[]` with merge policies (`mcp-viper`, `mcp-opencode`, hook merges, `agents-md-viper`).'
  - name: parseSkillMarkdown / parseSubagentMarkdown
    desc: 'Validate markdown artifacts before transform or publish.'
  - name: ViperRcSchema
    desc: 'Zod schema for `.viperrc.json` install manifest (multi-target uninstall).'
examples:
  - title: 'Validate a SKILL.md (no filesystem writes)'
    code: |
      import { readFile } from 'node:fs/promises';
      import { parseSkillMarkdown } from '@viper-ai/harness';

      const raw = await readFile('artifacts/skills/my-skill/SKILL.md', 'utf8');
      const result = parseSkillMarkdown(raw, { path: 'my-skill/SKILL.md' });

      if (!result.ok) {
        console.error(result.errors.join('\n'));
        process.exit(1);
      }

      console.log(result.data?.frontmatter.name, '— OK');
  - title: 'Transform the VIPER bundle for Cursor'
    code: |
      import { loadViperBundle } from '@viper-ai/templates';
      import {
        getTransformerForTarget,
        applyTargetWrites,
      } from '@viper-ai/harness';

      const root = process.cwd();
      const artifacts = await loadViperBundle({ includeHooks: true });
      const target = 'cursor';

      const transform = getTransformerForTarget(target);
      const writes = transform(artifacts, { root, target, force: false });

      await applyTargetWrites(root, writes, false);
      console.log(`Wrote ${writes.length} paths under ${root}`);
cliNote: |
  End users typically run `viper init --targets claude-code,cursor` instead of calling the SDK directly. The CLI uses the same harness pipeline; `.viperrc.json` records what was installed for manifest-driven `viper uninstall`.
---
