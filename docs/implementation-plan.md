# VIPER — Implementation Plan

Companion to [high-level-plan.md](./high-level-plan.md). This document captures the concrete design decisions made during planning and the implementation strategy down to module-level responsibilities.

---

## Decisions captured

| #   | Decision                      | Choice                                                                                                                                    |
| --- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | MCP role                      | **Both** — skills probe for MCP first, fall back to CLI                                                                                   |
| 2   | Repo structure                | **Three apps + shared libs** inside the existing Nx monorepo                                                                              |
| 3   | TUI scope                     | **Stateful exploration commands** (`list`, `status`, `new`) **+ `init`** (animated). `validate`, `uninstall`, anything piped, stays plain |
| 4   | Parallel execute coordination | **Per-agent JSONL files; orchestrator merges into canonical `execution.md`**                                                              |
| 5   | Artifact format               | **Markdown-only** with minimal frontmatter; MCP parses on demand with an mtime+size-keyed LRU cache                                       |
| 6   | MCP primitives                | **Tools + Resources + Subscriptions** (no Prompts in v1)                                                                                  |
| 7   | `viper init` scope            | Auto-register MCP in `.mcp.json`; interactive skill+agent selection; spec-tool detection; hook installer prompt                           |
| 8   | Skill → MCP fallback          | **Capability probe at session start** (one `viper_ping` call, cache result)                                                               |
| 9   | Bundle strategy               | Two bins; **interactive commands dynamic-import the TUI**, non-interactive paths never touch Angular                                      |
| 10  | Schema versioning             | Migration framework wired up from v1 (even with one version)                                                                              |
| 11  | Testing                       | Jest unit tests, MCP protocol integration tests, recreate `apps/viper-cli-e2e`                                                            |
| 12  | `viper init` UX               | Animated V→I→P→E→R phase strip + skill/agent toggles + animated file writes                                                               |
| 13  | Spec-tool detection           | OpenSpec + SpecKit + GSD; soft handoff (thin `plan.md` stub)                                                                              |
| 14  | Exec log format               | JSONL events per agent, gitignored, merged into `execution.md`                                                                            |
| 15  | Publishing                    | Single `@viper-ai/cli` published from the monorepo, two bins (`viper`, `viper-mcp`)                                                       |

---

## Architecture overview

VIPER has **four surfaces** that all sit on top of the same core libraries:

```
┌────────────────────────────────────────────────────────────────────┐
│  HUMAN                                AGENT (Claude Code session)  │
├──────────────────────────┬─────────────────────────────────────────┤
│                          │                                         │
│   TUI (Angular)          │   Claude Code skills (.claude/skills/)  │
│   `viper list`           │   /viper-1-vision, /viper-2-investigate,    │
│   `viper status <slug>`  │   /viper-3-plan, /viper-4-execute,          │
│   `viper new`            │   /viper-5-review                         │
│   `viper init`           │                                         │
│        │                 │       │                                 │
│        ▼                 │       ▼  (probe; prefer MCP)            │
│   Commander CLI          │   MCP client in Claude Code             │
│   `viper validate`       │       │                                 │
│   `viper list --json`    │       ▼                                 │
│   `viper status --json`  │   viper-mcp (stdio server)              │
│        │                 │       │                                 │
└────────┼─────────────────┴───────┼─────────────────────────────────┘
         │                         │
         ▼                         ▼
   ┌──────────────────────────────────────┐
   │  libs/core   libs/schema   libs/templates   libs/tui          │
   │  fs, idea    Zod schemas,  bundled .md      Angular components│
   │  discovery,  parsers,      for skills/      for TUI views     │
   │  numbering,  migrations,   agents/hooks                       │
   │  events      DAG validator                                    │
   └──────────────────────────────────────┘
                            │
                            ▼
                   .viper/NNN-<slug>/
                     vision.md
                     investigation.md
                     plan.md
                     execution.md
                     review.md
                     .viper-runtime/        # gitignored
                       execution.<agent>.jsonl
```

Skills never import code from this package. They are markdown files that instruct the agent to call MCP tools (preferred) or shell out to `viper` (fallback).

---

## Repo layout (inside this Nx monorepo)

```
viper-cli/
├── apps/
│   ├── viper-cli/                    # Commander CLI binary
│   │   ├── src/
│   │   │   ├── main.ts               # bin entry (no Angular import)
│   │   │   ├── commander.ts          # registers commands
│   │   │   └── commands/
│   │   │       ├── init.ts           # dynamic-imports TUI
│   │   │       ├── new.ts            # dynamic-imports TUI
│   │   │       ├── list.ts           # plain or TUI based on --json/TTY
│   │   │       ├── status.ts         # plain or TUI based on --json/TTY
│   │   │       ├── validate.ts       # PLAIN ONLY — never touches Angular
│   │   │       ├── uninstall.ts      # plain
│   │   │       └── migrate.ts        # plain
│   │   └── package.json
│   │
│   ├── viper-mcp/                    # MCP stdio server
│   │   ├── src/
│   │   │   ├── main.ts               # bin entry
│   │   │   ├── server.ts             # MCP server setup
│   │   │   ├── tools/
│   │   │   │   ├── ping.ts
│   │   │   │   ├── validate.ts
│   │   │   │   ├── list-ideas.ts
│   │   │   │   ├── get-phase.ts
│   │   │   │   ├── create-idea.ts
│   │   │   │   ├── advance-phase.ts
│   │   │   │   ├── set-status.ts
│   │   │   │   ├── search-tasks.ts
│   │   │   │   ├── record-event.ts
│   │   │   │   └── merge-execution.ts
│   │   │   ├── resources/
│   │   │   │   └── idea-resources.ts # exposes viper://ideas/<slug>/<phase>.md
│   │   │   ├── subscriptions/
│   │   │   │   └── watcher.ts        # chokidar-based change notifier
│   │   │   └── cache.ts              # LRU keyed on mtime+size
│   │   └── package.json
│   │
│   └── viper-cli-e2e/                # restored; drives both bins via shell
│       └── src/...
│
├── libs/
│   ├── core/                         # fs, discovery, numbering, events
│   │   ├── src/
│   │   │   ├── ideas.ts              # listIdeaDirs, nextIdeaNumber, slugify
│   │   │   ├── paths.ts              # all path helpers; one place to change layout
│   │   │   ├── events.ts             # JSONL append/read, merge logic
│   │   │   ├── spec-tools.ts         # OpenSpec/SpecKit/GSD detection
│   │   │   └── state.ts              # .viper-state.json read/write (cache only)
│   │   └── tsconfig.lib.json
│   │
│   ├── schema/                       # Zod schemas + parsers + migrations
│   │   ├── src/
│   │   │   ├── frontmatter.ts        # Zod schema; phase discriminated union
│   │   │   ├── sections.ts           # per-phase section skeleton check
│   │   │   ├── tasks.ts              # task line parser + DAG validator
│   │   │   ├── parse.ts              # front matter splitter + section walker
│   │   │   ├── versions/
│   │   │   │   ├── v1.ts
│   │   │   │   └── index.ts
│   │   │   └── migrate.ts            # version-to-version transforms (empty for v1)
│   │   └── tsconfig.lib.json
│   │
│   ├── templates/                    # bundled .md content (skills/agents/hooks)
│   │   ├── src/
│   │   │   ├── skills/               # one folder per skill with SKILL.md
│   │   │   ├── agents/               # ideator.md, investigator.md, executor.md
│   │   │   ├── hooks/                # settings.local.json snippet
│   │   │   ├── mcp/                  # .mcp.json snippet
│   │   │   ├── phases/               # phase scaffolds (empty doc with frontmatter)
│   │   │   └── manifest.ts           # typed manifest of available templates
│   │   └── tsconfig.lib.json
│   │
│   └── tui/                          # Angular components for interactive commands
│       ├── src/
│       │   ├── app/
│       │   │   ├── init/             # init wizard
│       │   │   ├── new/              # idea-creation wizard
│       │   │   ├── list/             # idea list view
│       │   │   ├── status/           # single-idea detail view
│       │   │   └── shared/           # phase-strip, animations, theming
│       │   ├── bootstrap.ts          # async entry; returned exit code
│       │   └── public-api.ts
│       └── tsconfig.lib.json
│
├── docs/
│   ├── high-level-plan.md
│   └── implementation-plan.md         # ← this file
│
└── (existing) nx.json, tsconfig.base.json, jest.config.ts, etc.
```

`apps/viper-cli/package.json` and `apps/viper-mcp/package.json` already exist in shape; only one currently scaffolded. We add `viper-mcp` and the four libs via `nx g @nx/js:lib`.

### Where the published package comes from

A custom Nx target (`@viper-ai/viper-cli:package`) runs after both apps' `build` and assembles `dist/publish/` with:

```
dist/publish/
  package.json     # name @viper-ai/cli, bin { viper, viper-mcp }, files [...]
  dist/
    cli.js         # esbuild bundle of apps/viper-cli (no @wolf-tui/angular)
    cli.tui.js     # esbuild bundle of libs/tui (Angular included; dyn-imported by cli.js)
    mcp.js         # esbuild bundle of apps/viper-mcp (no Angular)
  templates/       # raw .md files (read at runtime by init)
  README.md
  LICENSE
```

`npm publish dist/publish` ships exactly that.

---

## Document schema

### Frontmatter (every phase artifact)

```yaml
---
viper:
  schema: 1
  phase: vision # vision | investigation | plan | execution | review
  idea: 001-add-streaming # must equal containing dir name
  status: draft # draft | in-progress | complete
  created: 2026-05-17T10:30:00Z
  updated: 2026-05-17T11:45:00Z
  authors: [gion@syncrea.ch]
  related: [] # other idea slugs this depends on
  upstream: # paths to prior-phase docs (validator checks they exist)
    - .viper/001-add-streaming/vision.md
  tags: [] # free-form
---
```

Zod schema (`libs/schema/src/frontmatter.ts`):

```ts
const PhaseEnum = z.enum(['vision', 'investigation', 'plan', 'execution', 'review']);
const StatusEnum = z.enum(['draft', 'in-progress', 'complete']);

const ViperFrontmatterV1 = z.object({
  viper: z.object({
    schema: z.literal(1),
    phase: PhaseEnum,
    idea: z.string().regex(/^\d{3}-[a-z0-9][a-z0-9-]*$/),
    status: StatusEnum,
    created: z.string().datetime(),
    updated: z.string().datetime(),
    authors: z.array(z.string().email()).min(1),
    related: z.array(z.string()),
    upstream: z.array(z.string()),
    tags: z.array(z.string()).default([]),
  }),
});
```

A discriminated union on `schema` selects the active version; `migrate.ts` walks the chain `v1 → v2 → … → vCurrent`.

### Section skeletons (per phase)

Encoded as `libs/schema/src/sections.ts`:

```ts
export const SECTIONS: Record<Phase, string[]> = {
  vision: ['Summary', 'Problem & Motivation', 'Explored Variants', 'Selected Direction', 'Key Decisions', 'Open Questions for Next Phase', 'References'],
  investigation: ['Vocabulary', 'Current State', 'Constraints & Dependencies', 'External Dependencies', 'Risks & Unknowns', 'Recommendations for Plan'],
  plan: ['Scope', 'Strategy', 'Backwards Compatibility & Migration', 'Feature Flags / Isolation', 'Features', 'Parallel Execution Map', 'Acceptance Criteria'],
  execution: ['Status', 'Plan Deviations', 'Notes'],
  review: ['Summary', 'Demo Walkthrough', 'Deviations from Plan', 'Loose Ends / Follow-ups'],
};
```

Validator parses H2 headings, checks each required heading is present and its body is non-empty.

### Task syntax (inside `plan.md` Features section)

```markdown
- [ ] **T1.2.3**: short imperative — agent:2 depends:T1.2.1,T1.1.4
```

Regex parser:

```
^- \[(?<done>[ x])\] \*\*(?<id>T\d+(\.\d+)+)\*\*: (?<title>[^—]+?)(?:\s+—\s+(?<meta>.*))?$
```

Meta tokens are `key:value` whitespace-separated; recognized: `agent:N`, `depends:T…,T…`, `est:Nm|Nh`, `tags:a,b`.

DAG validator: builds graph from `depends:`, runs Tarjan's SCC; emits error if any SCC > 1 element.

### Schema migration framework (wired now, empty contents)

```ts
// libs/schema/src/migrate.ts
type Migrator = (input: unknown) => unknown;
const migrations: Record<number, Migrator> = {
  // 1: (input) => transformV0toV1(input),  // example for the future
};
export function migrate(raw: unknown, targetVersion = CURRENT): unknown { … }
```

For v1, `migrate` is a passthrough that just validates the version is `1` and rejects otherwise.

---

## libs/core — file system, discovery, events

### `paths.ts`

Single source of truth for layout. Every other module imports from here, never hardcodes paths.

```ts
export const viperDir = (root: string) => path.join(root, 'docs', 'viper');
export const ideaDir = (root: string, slug: string) => path.join(viperDir(root), slug);
export const phaseFile = (root: string, slug: string, phase: Phase) => path.join(ideaDir(root, slug), `${phase}.md`);
export const runtimeDir = (root: string, slug: string) => path.join(ideaDir(root, slug), '.viper-runtime');
export const agentLog = (root: string, slug: string, agent: number) => path.join(runtimeDir(root, slug), `execution.${agent}.jsonl`);
export const stateFile = (root: string) => path.join(viperDir(root), '.viper-state.json');
```

### `ideas.ts`

```ts
listIdeaDirs(root): IdeaSummary[]           // scans .viper/NNN-* dirs
nextIdeaNumber(root): string                 // returns "002" if 001 exists
slugify(input): string                       // lowercases, hyphenates, validates
parseSlug(dir): { number: string, slug: string }
```

`nextIdeaNumber` does NOT trust `.viper-state.json` — that's a cache, not the source of truth. Implementation: scan dir, take `max(number) + 1`, write back to state file as a write-through cache. Concurrent `viper new` is protected by an atomic create-with-rename (write to temp file, rename to final dir path; if the rename fails because the dir exists, re-scan and retry once).

### `events.ts`

```ts
appendEvent(root, slug, agent, event): Promise<void>     // JSONL append, no locking needed
readEvents(root, slug): AsyncIterable<AgentEvent>        // tails all agent.jsonl files
mergeIntoExecutionMd(root, slug): Promise<void>          // projects JSONL → execution.md
```

`AgentEvent` shape:

```ts
type AgentEvent = { ts: string; agent: number; event: 'task_start'; task_id: string } | { ts: string; agent: number; event: 'task_done'; task_id: string; summary: string } | { ts: string; agent: number; event: 'deviation'; task_id: string; note: string } | { ts: string; agent: number; event: 'note'; body: string };
```

Merge projection rules:

- `Status` section: render the task tree from `plan.md`, mark each task `[x]` if any `task_done` event exists for that id, `[~]` if `task_start` only, `[ ]` otherwise.
- `Plan Deviations` section: chronological list of `deviation` events, formatted as `- **T1.2.3** (agent 2, 10:31): note text`.
- `Notes` section: chronological list of `note` events.

Merge is idempotent — running it twice produces identical output.

### `spec-tools.ts`

```ts
detectSpecTools(root): { openspec?: string; speckit?: string; gsd?: string }
```

Detection rules:

- OpenSpec: directory `openspec/` exists at root.
- SpecKit: directory `.speckit/` or file `speckit.config.*` exists.
- GSD: directory `gsd/` or file `gsd.config.*` exists.

Used by `viper init` (to offer integration) and by `viper-3-plan` skill (to offer handoff).

---

## libs/schema — parsing & validation

### `parse.ts`

Single function `parsePhaseDoc(content: string): ParsedDoc`:

1. Split frontmatter (between two `---` lines) from body.
2. Parse frontmatter as YAML.
3. Run Zod validation → typed `viper` block.
4. Walk body for H2 headings, collect `{ heading, body }` entries.
5. If phase is `plan`, find `Features` section and run task parser over its content.

Returns:

```ts
type ParsedDoc = {
  raw: string;
  frontmatter: ViperFrontmatter;
  sections: Record<string, string>; // heading → body markdown
  tasks?: ParsedTask[]; // only for plan
  errors: ValidationError[]; // collected, not thrown
  warnings: ValidationWarning[];
};
```

This is the single function the MCP, the CLI, and the hook all call.

### Validation outputs

`ValidationError` is structured:

```ts
type ValidationError = {
  code: 'FRONTMATTER_INVALID' | 'SECTION_MISSING' | 'SECTION_EMPTY' | 'UPSTREAM_NOT_FOUND' | 'UPSTREAM_INCOMPLETE' | 'TASK_PARSE' | 'TASK_DAG_CYCLE' | 'TASK_ID_DUP' | 'PHASE_DIR_MISMATCH' | 'SCHEMA_VERSION_UNKNOWN';
  path: string;
  message: string;
  range?: { line: number; col: number };
  hint?: string;
};
```

Both CLI text output and MCP tool responses serialize this exactly.

---

## libs/templates — bundled markdown

Templates are checked into `libs/templates/src/files/` as real `.md` files. A build step (Nx generator or simple script) reads them and emits `manifest.ts`:

```ts
export const TEMPLATES = {
  skills: {
    'viper-1-vision/SKILL.md': '/* file contents inlined */',
    'viper-2-investigate/SKILL.md': '/* … */',
    …
  },
  agents: { 'viper-ideator.md': '…', … },
  hooks: { 'settings.local.json': '…' },
  mcp: { 'mcp.json': '…' },
  phases: { 'vision.md': '…', 'investigation.md': '…', … },
};
```

This keeps the published package self-contained — no runtime file reads outside the user's project.

---

## libs/tui — Angular components for interactive commands

### Bootstrap

`libs/tui/src/bootstrap.ts` exports a single async function:

```ts
export async function runTui(view: 'init' | 'new' | 'list' | 'status', context: TuiContext): Promise<number>;
```

It bootstraps Angular against `@wolf-tui/angular`'s render target, mounts the right root component for `view`, awaits user completion (resolving with exit code 0/1), then tears down.

CLI calls `await runTui(...)` inside a dynamic import:

```ts
// apps/viper-cli/src/commands/init.ts
export async function init(opts: InitOpts) {
  if (opts.json || !process.stdout.isTTY) {
    return nonInteractiveInit(opts);
  }
  const { runTui } = await import('@viper-ai/tui');
  return runTui('init', { opts, cwd: process.cwd() });
}
```

Dynamic import means esbuild emits a separate chunk; `validate` and other non-TUI commands never hit Angular's bootstrap path.

### Component breakdown

```
init/
  init-shell.component.ts          # full-screen layout, phase-strip header, footer
  components/
    phase-strip.component.ts       # V→I→P→E→R animated indicator (shared)
    skill-toggle-list.component.ts # checkboxes for 5 skills
    agent-toggle-list.component.ts # checkboxes for 3 subagents
    spec-detection.component.ts    # shows detected openspec/speckit/gsd + handoff choice
    hook-installer.component.ts    # advisory / blocking / none
    file-write-animation.component.ts  # shows each file being written
  init.service.ts                  # orchestrates the wizard state

new/
  new-shell.component.ts
  slug-input.component.ts
  template-picker.component.ts     # choose which phases to scaffold

list/
  list-shell.component.ts          # table view; arrow keys; "enter" -> open status

status/
  status-shell.component.ts        # single idea; per-phase progress bar; deviations panel

shared/
  theme.ts                         # color tokens
  keybindings.ts                   # global ↑↓ enter esc q
```

The phase-strip component is the visual centerpiece — used in `init` header and `status` header.

---

## apps/viper-cli — Commander CLI

`apps/viper-cli/src/main.ts`:

```ts
#!/usr/bin/env node
import { Command } from 'commander';
import { registerCommands } from './commander';
const program = new Command();
registerCommands(program);
program.parseAsync(process.argv).catch((e) => {
  console.error(e.message);
  process.exit(1);
});
```

`registerCommands` wires up subcommands. Each subcommand file exports a function that takes parsed options; it MUST not import Angular synchronously.

### Command surface (final)

```
viper init [--global] [--with-hooks] [--non-interactive] [--json]
  Animated TUI by default; --non-interactive uses defaults.

viper new <slug> [--non-interactive] [--phases vision,investigation,plan,execution,review]
  TUI wizard by default.

viper list [--json] [--status draft|in-progress|complete]
  TUI by default; --json or non-TTY -> plain JSON.

viper status <slug-or-number> [--json] [--phase vision|...]
  TUI by default; --json or non-TTY -> plain JSON.

viper validate [path] [--json] [--strict]
  Plain only. Validates file, idea dir, or whole tree. Exit 0/non-zero.

viper migrate [--dry-run]
  Plain only. Upgrades artifacts to current schema version.

viper uninstall [--keep-docs]
  Plain only. Removes skills/agents/MCP/hook from .claude/.

viper --help, viper --version
```

### TTY fallback

`viper list` and `viper status` detect non-TTY (`process.stdout.isTTY === undefined`) and emit JSON automatically. `--json` always forces plain.

### Internal: command structure

Each command file has the shape:

```ts
export const command: CommandSpec = {
  name: 'list',
  describe: 'list ideas',
  builder: (y) => y.option('json', { type: 'boolean' }).option('status', { type: 'string' }),
  run: async (opts) => { … },
};
```

`commander.ts` collects all specs from `commands/index.ts` and registers them.

---

## apps/viper-mcp — MCP stdio server

### Server entry

```ts
// apps/viper-mcp/src/main.ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server';

const server = createServer();
await server.connect(new StdioServerTransport());
```

`createServer` registers tools, resources, and a chokidar watcher that emits resource-changed notifications.

### Tool catalog

| Tool                      | Input                                             | Output                                                  | Notes                                    |
| ------------------------- | ------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------- |
| `viper_ping`              | `{}`                                              | `{ ok: true, version, cwd }`                            | Capability probe; skills call this first |
| `viper_validate`          | `{ path?: string, strict?: bool }`                | `{ ok: bool, errors: ValidationError[], warnings: [] }` | Same engine the CLI uses                 |
| `viper_list_ideas`        | `{ status?: Status }`                             | `{ ideas: IdeaSummary[] }`                              | Each summary has per-phase status        |
| `viper_get_phase`         | `{ idea: string, phase: Phase }`                  | `{ frontmatter, sections, tasks?, errors }`             | Cache-backed                             |
| `viper_create_idea`       | `{ slug: string, phases?: Phase[] }`              | `{ idea: string, files: string[] }`                     | Atomic create-with-rename                |
| `viper_advance_phase`     | `{ idea: string, from: Phase, to: Phase }`        | `{ ok, errors }`                                        | Validates `from` is `complete`           |
| `viper_set_status`        | `{ idea, phase, status }`                         | `{ ok }`                                                | Touches frontmatter; rebuilds cache      |
| `viper_search_tasks`      | `{ query?, status?, agent?, idea?, depends_on? }` | `{ tasks: ParsedTask[] }`                               | Cross-idea search                        |
| `viper_record_event`      | `{ idea, agent, event, task_id?, payload? }`      | `{ ok }`                                                | Appends to per-agent JSONL               |
| `viper_merge_execution`   | `{ idea }`                                        | `{ ok, updated: string }`                               | Projects JSONL → `execution.md`          |
| `viper_detect_spec_tools` | `{}`                                              | `{ openspec?, speckit?, gsd? }`                         | For viper-3-plan skill                   |

All tools return the same `ValidationError` shape on failure.

### Resources

Each idea dir maps to a hierarchy of MCP resources:

```
viper://ideas                                  # list of ideas (resource_list)
viper://ideas/{slug}                           # idea overview
viper://ideas/{slug}/vision.md
viper://ideas/{slug}/investigation.md
viper://ideas/{slug}/plan.md
viper://ideas/{slug}/execution.md
viper://ideas/{slug}/review.md
```

Resource content is served from the LRU cache; on cache miss, `parsePhaseDoc` runs.

### Subscriptions

Chokidar watches `.viper/**/*.md` and emits MCP `notifications/resources/updated` events. The TUI (long-running session) subscribes; one-shot CLI calls don't.

### Cache

```ts
type CacheEntry = { mtimeMs: number; size: number; parsed: ParsedDoc };
const cache = new LRU<string, CacheEntry>({ max: 200 });
```

Lookup: stat the file, compare `mtimeMs+size` to entry; on match return cached, else re-parse. Subscriptions invalidate proactively.

---

## Skills — content and behavior

Each skill is shipped as a single `SKILL.md` with frontmatter and instructions. Common preamble in every skill:

```markdown
---
name: viper-1-vision
description: VIPER phase 1 — Vision. Spawn ideators, converge with user, write vision.md.
---

## Boot

1. Call mcp**viper**ping. On success, use MCP tools for all viper operations.
   On failure, shell out to `npx viper <subcommand>` instead.
2. Before doing anything else, read all upstream docs declared by my phase
   (vision has no upstream; investigate has vision; plan has both; etc.).
3. Refuse to run if any upstream doc has status != "complete" — instruct the
   user to finish the prior phase first.
   …
```

### Per-skill specifics

**`viper-1-vision`**

- Read-only on codebase. **No file writes during ideation** (writes only `vision.md` at end).
- Spawn 4–8 ideator subagents (`Agent` tool, `subagent_type: viper-ideator`) in parallel with the user's prompt + distinct angles ("minimal viable", "ambitious", "contrarian", "integration-heavy", "performance-first", "ergonomics-first", etc.).
- Summarize each variant in 2–3 sentences; call `AskUserQuestion` with up to 4 chosen variants.
- Allow follow-up cross-pollination ("variant 2 with variant 4's API surface").
- Limited `WebSearch` allowed for basic viability check; anything deeper -> defer to Investigate.
- Write `vision.md` via the MCP `viper_get_phase` + `mcp__viper__create_idea` if no idea exists yet.

**`viper-2-investigate`**

- Aggressive truth-finding. Codebase exploration via `Explore` subagent. Web research on libs/APIs.
- Maintains an open-questions list; loops `AskUserQuestion` until empty.
- Spawns `viper-investigator` subagents in parallel for independent sub-questions.
- Writes `investigation.md` with a vocabulary glossary derived from clarifications.

**`viper-3-plan`**

- Calls `viper_detect_spec_tools`. If any are detected, asks (via `AskUserQuestion`) whether to hand off.
  - On handoff: writes a thin `plan.md` stub (frontmatter + Scope/Strategy section pointing at the spec dir) and exits.
- Otherwise: produces the Feature → Story → Task tree with parallel-execution metadata.
- Asks user about MVP scope, vertical slicing, ordering, backwards compat, feature flags.
- Builds the DAG via `viper_search_tasks` + local DAG validator; emits "Parallel Execution Map" showing which task-groups can run on which `agent:N`.
- Asks the user whether to use multi-agent execution.

**`viper-4-execute`**

- If plan has multiple agent slots: spawns one `viper-executor` subagent per slot, passing the slot's filtered task list + paths to all three upstream docs.
- Each executor calls `viper_record_event(task_start | task_done | deviation)` as it works.
- Orchestrator periodically (after each subagent returns) calls `viper_merge_execution` to refresh `execution.md`.
- The orchestrator deliberately avoids reading the codebase — its job is coordination.

**`viper-5-review`**

- Reads all four prior docs + the git diff since the branch's base.
- Produces `review.md` with a numbered demo walkthrough using `[PAUSE]` markers.
- Runs interactively: presents step 1, waits for user `continue` via `AskUserQuestion`, presents step 2, etc.

### Subagent template files

`libs/templates/src/files/agents/`:

- `viper-ideator.md` — instructed to produce a 2-paragraph proposal with title, key idea, tradeoffs, risks.
- `viper-investigator.md` — instructed to research a single concrete question, return findings as structured markdown.
- `viper-executor.md` — instructed to work tasks from a given slot, record events via MCP, never write to `execution.md` directly.

---

## `viper init` — interactive flow

State machine inside the TUI:

```
START
  └─> ANIMATED_BANNER     (2s; V→I→P→E→R fades in)
        └─> SKILL_SELECT   (toggle 5 skills; default all on)
              └─> AGENT_SELECT   (toggle 3 subagents; default all on)
                    └─> SPEC_DETECT
                          ├─ none -> HOOK_INSTALLER
                          └─ found -> SPEC_OFFER (defer in plan? y/n) -> HOOK_INSTALLER
                                └─> MCP_REGISTER     (preview .mcp.json diff)
                                      └─> WRITE_ANIMATION  (animated file writes)
                                            └─> SUMMARY (paths + next steps)
```

### File writes

For each enabled component:

```
.claude/
  skills/
    viper-1-vision/SKILL.md         # if selected
    viper-2-investigate/SKILL.md
    viper-3-plan/SKILL.md
    viper-4-execute/SKILL.md
    viper-5-review/SKILL.md
  agents/
    viper-ideator.md
    viper-investigator.md
    viper-executor.md
  settings.local.json             # if hook enabled (merged with existing)

.mcp.json                          # MERGED — adds "viper" entry, never overwrites
.viperrc.json                      # MERGED — records selections + spec handoff choice

.viper/
  .viper-state.json                # initial state file
  .gitignore                       # ignores .viper-runtime/ and .cache/

.gitignore                         # appended: .viper/**/.viper-runtime/
```

### `.mcp.json` merge

Read existing, ensure `mcpServers.viper` slot:

```json
{
  "mcpServers": {
    "viper": {
      "command": "npx",
      "args": ["-y", "@viper-ai/cli", "viper-mcp"]
    }
  }
}
```

If a `viper` entry already exists with a different command, prompt the user before overwriting.

### `--with-hooks` snippet

```jsonc
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "test \"${CLAUDE_TOOL_INPUT_file_path#*.viper/}\" != \"$CLAUDE_TOOL_INPUT_file_path\" && npx -y @viper-ai/cli validate \"$CLAUDE_TOOL_INPUT_file_path\" 2>&1 | grep -E '^(ERROR|WARN)' || true",
          },
        ],
      },
    ],
  },
}
```

`--strict-hooks` swaps the trailing `|| true` for `; exit $?`.

---

## `viper new` — interactive idea creation

Flow:

1. Slug input — live-validated against `^[a-z0-9][a-z0-9-]*$` and uniqueness check.
2. Phase picker — which of the 5 phase files to scaffold (default: all 5).
3. Author confirmation — pre-fills from `git config user.email`.
4. Spec-tool note — if detected, displays "Plan phase will offer handoff to OpenSpec".
5. Animated file write — creates `.viper/NNN-<slug>/` and each phase file with valid frontmatter (`status: draft`).
6. Summary — paths + next step (`/viper-1-vision` or `viper start vision <slug>`).

Non-interactive equivalent: `viper new <slug> --phases vision,plan` skips the wizard.

---

## `viper validate` — non-interactive engine

Modes:

- `viper validate` → walks `.viper/**`, validates every file.
- `viper validate path/to/file.md` → single file.
- `viper validate .viper/001-slug` → single idea.

Output (plain):

```
ERROR  .viper/001-slug/plan.md:23  TASK_DAG_CYCLE  Task T1.2.3 depends on T1.2.5 which depends back on T1.2.3
WARN   .viper/001-slug/vision.md:7  SECTION_EMPTY   "Open Questions for Next Phase" is empty
OK     .viper/002-other/vision.md
```

`--json` output:

```json
{
  "ok": false,
  "errors": [ { "code": "TASK_DAG_CYCLE", "path": "…", "message": "…", "range": { "line": 23, "col": 1 } } ],
  "warnings": [ … ]
}
```

Exit codes: 0 = ok, 1 = errors, 2 = warnings (with `--strict`).

This is what the PostToolUse hook calls.

---

## `viper-4-execute` orchestration in detail

The orchestrator (main agent in the session) follows this loop:

```
1. Read plan.md via mcp__viper__get_phase("plan").
2. Inspect agent slots used in tasks (agent:1, agent:2, ...).
3. For each slot N:
     spawn Agent(subagent_type: viper-executor) with payload:
       - filtered task list (only tasks with agent:N or unmarked-and-N-eligible)
       - paths to vision.md, investigation.md, plan.md
       - agent slot number
4. As each subagent works, it calls mcp__viper__record_event(...) repeatedly.
5. Orchestrator subscribes (or polls) and calls mcp__viper__merge_execution
   after each subagent returns, OR every N events (configurable, default 5).
6. When all subagents complete, orchestrator does one final merge and
   prompts user to verify execution.md.
```

### JSONL on disk

`.viper/001-slug/.viper-runtime/execution.1.jsonl`:

```jsonl
{"ts":"2026-05-17T14:00:00Z","agent":1,"event":"task_start","task_id":"T1.1.1"}
{"ts":"2026-05-17T14:05:32Z","agent":1,"event":"task_done","task_id":"T1.1.1","summary":"Added Zod schema for frontmatter"}
{"ts":"2026-05-17T14:06:00Z","agent":1,"event":"task_start","task_id":"T1.1.2"}
{"ts":"2026-05-17T14:09:11Z","agent":1,"event":"deviation","task_id":"T1.1.2","note":"Renamed `idea` to `slug` in API for consistency with paths.ts"}
```

JSONL append is atomic on POSIX for `write` calls smaller than `PIPE_BUF` (4KB) — well within event size — so no locking needed even with concurrent subagents writing to different files.

### Idempotent merge

`mergeIntoExecutionMd` reads all `.jsonl` files for an idea, sorts events by `ts`, and rebuilds the `Status` / `Plan Deviations` / `Notes` sections from scratch (replacing existing content of those sections only — never touching unrelated text). Run twice → same output.

---

## Build & bundling

### esbuild config (apps/viper-cli)

```ts
{
  entryPoints: ['apps/viper-cli/src/main.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  external: ['@wolf-tui/angular', '@angular/*'],   // dynamic-imported chunk
  splitting: false,
  outfile: 'dist/cli.js',
}
```

A separate config for the TUI chunk:

```ts
{
  entryPoints: ['libs/tui/src/public-api.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: 'dist/cli.tui.js',
}
```

`apps/viper-cli/src/commands/init.ts` does `await import('../tui-loader')` which resolves to `dist/cli.tui.js` at runtime.

### Validate-path timing budget

Target: end-to-end `npx viper validate path/to/file.md` < 200ms cold (excluding npm download).

Cost breakdown estimate:

- node startup: ~50ms
- require graph (no Angular, just commander+zod+yaml): ~30ms
- file read + parse: ~5ms per doc
- total: ~85ms for a single file

If `npx` overhead is the bottleneck, document `npm i -g @viper-ai/cli` as the recommended hook setup (~5ms `which viper` instead of `npx -y …`).

---

## Testing

### Unit (Jest, existing config)

- `libs/schema/`:
  - frontmatter Zod round-trips (valid + invalid examples)
  - section-skeleton presence + emptiness
  - task line parser regex coverage
  - DAG cycle detection (single-node, multi-node, deep cycles)
  - migration framework dispatch (passthrough for v1)
- `libs/core/`:
  - idea-number derivation (concurrent race via fakes)
  - slug normalization
  - JSONL append + read
  - merge idempotence
  - spec-tool detection (with mocked fs)
- `apps/viper-mcp/src/tools/`:
  - each tool handler against an in-memory fs (`memfs`)
  - LRU cache eviction + invalidation

### MCP protocol integration

`apps/viper-mcp/src/__tests__/integration.spec.ts`:

- Spawn the server via child_process stdio.
- Use `@modelcontextprotocol/sdk`'s test client to issue `tools/list`, `tools/call`, `resources/list`, `resources/read`, `notifications/subscribe`.
- Assert protocol-level shapes and error codes.

### E2E (recreated `apps/viper-cli-e2e`)

Drives the published-shape CLI through real shell invocations against a temp git repo:

```ts
test('init -> new -> validate -> status round-trip', async () => {
  const cwd = await tmpRepo();
  await exec(`viper init --non-interactive --with-hooks`, { cwd });
  await exec(`viper new test-idea --non-interactive`, { cwd });
  const v = await exec(`viper validate --json`, { cwd });
  expect(v.exitCode).toBe(0);
  // break a frontmatter field
  await mutateFile(`${cwd}/.viper/001-test-idea/vision.md`, 'phase: vision', 'phase: bogus');
  const v2 = await exec(`viper validate --json`, { cwd });
  expect(v2.exitCode).toBe(1);
  expect(JSON.parse(v2.stdout).errors[0].code).toBe('FRONTMATTER_INVALID');
});
```

### TUI snapshot tests (deferred to v1.1 unless `@wolf-tui/angular` ships a test harness)

If the framework supports a `renderToString`-like API, snapshot the rendered output of each top-level component. Otherwise defer.

---

## Publishing

### Build pipeline

```
nx run-many --target=build --projects=viper-cli,viper-mcp,tui,core,schema,templates
nx run viper-cli:package          # assembles dist/publish/
```

`package` target:

1. Copy `apps/viper-cli/dist/cli.js` and `dist/cli.tui.js` into `dist/publish/dist/`.
2. Copy `apps/viper-mcp/dist/mcp.js` into `dist/publish/dist/`.
3. Copy `libs/templates/src/files/` (raw .md) into `dist/publish/templates/`.
4. Synthesize `dist/publish/package.json` with the published-shape contents.
5. Copy `README.md`, `LICENSE` from repo root.

### CI release

```
cd dist/publish && npm publish --access public
```

Trigger: tag push (`v0.1.0`, `v0.1.1`, …). One version number for the whole package.

### Local dev install

For dogfooding in this repo or another:

```
nx run viper-cli:package
npm pack dist/publish              # produces syncrea-viper-cli-0.1.0.tgz
cd ~/some-other-project
npm i -g ~/code/viper-cli/syncrea-viper-cli-0.1.0.tgz
viper init
```

---

## Phased rollout (suggested execute order)

Each numbered group can be done as one task slot if the plan is multi-agent; arrows indicate hard ordering.

```
F1. Foundations
  T1.1 libs/schema (frontmatter Zod + parse + sections + tasks + migrate stub)
  T1.2 libs/core (paths + ideas + events + spec-tools)
  T1.3 libs/templates (skeletons for all skills/agents/hooks/phases)
       └─> F2

F2. CLI surface (no TUI yet)
  T2.1 apps/viper-cli plain commands: validate, list --json, new --non-interactive, init --non-interactive, uninstall
  T2.2 apps/viper-cli-e2e covering plain commands
       └─> F3 || F4

F3. MCP server
  T3.1 apps/viper-mcp scaffold + tools (ping, validate, list, get_phase, create_idea, set_status)
  T3.2 resources (idea + phase docs)
  T3.3 subscriptions (chokidar watcher)
  T3.4 advanced tools (search_tasks, record_event, merge_execution, advance_phase, detect_spec_tools)
  T3.5 integration tests

F4. TUI
  T4.1 libs/tui scaffold + bootstrap + shared (phase-strip, theming, keybindings)
  T4.2 init wizard
  T4.3 new wizard
  T4.4 list view
  T4.5 status view
  T4.6 wire dynamic imports in apps/viper-cli

F5. Skills + Agents
  T5.1 viper-1-vision SKILL.md + ideator agent
  T5.2 viper-2-investigate + investigator agent
  T5.3 viper-3-plan (with spec-tool handoff branch)
  T5.4 viper-4-execute + executor agent + merge protocol
  T5.5 viper-5-review

F6. Hardening
  T6.1 Migration framework dry-run + v1 migrator
  T6.2 Publishing pipeline (nx package target)
  T6.3 End-to-end smoke test against scratch repo
  T6.4 README + getting-started guide
```

F1 must finish first; F2/F3/F4/F5 can fan out (each agent slot owns one feature); F6 closes.

---

## Open questions for execution (intentionally deferred)

- Exact API surface of `@wolf-tui/angular` — confirm at scaffold time; may affect the TUI bootstrap shape.
- Whether to expose MCP `prompts/*` in v1.1 (currently out-of-scope; revisit after dogfooding).
- Whether `viper migrate` should auto-commit (probably no — leave it to the user).
- Whether the master `viper` skill (the overview entry point) is its own `SKILL.md` or just a `README.md` — leaning toward a thin SKILL.md so `/viper` works as a discovery entry.
