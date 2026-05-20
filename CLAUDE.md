# Conventions for agents working in viper-cli

You are inside the **VIPER monorepo** — the tooling that ships the phased-development workflow as an npm package. This file documents the conventions that aren't obvious from reading the code.

Read [README.md](./README.md) first for what VIPER _is_. This document is about working _on_ it. See also [AGENTS.md](./AGENTS.md) for the agent entry point.

**TypeScript:** before writing or modifying TypeScript, read [docs/guidelines/typescript.md](./docs/guidelines/typescript.md).

---

## Stack at a glance

- **Nx monorepo** scaffolded with the TS-solution preset (`create-nx-workspace --preset=ts`). The workspace uses `module: nodenext` + `customConditions: ["@viper-ai/source"]` so libs resolve to their `src/` at TS compile time and to `dist/` at runtime.
- **CJS by default** for libraries scaffolded via `@nx/node:lib`. No `type: module`, no `.js` extensions in internal TS imports.
- **The TUI lib is the exception**: it's ESM (`type: module`) because `@wolf-tui/react` is ESM-only. ESM TS files require `.js` extensions on relative imports — that's a Node ESM rule, not an Nx choice.
- **Apps** (`viper-cli`, `viper-mcp`) are CJS, scaffolded via `@nx/node:app`. esbuild bundles them at publish time.

---

## Project layout

```
apps/
  viper-cli/          # Commander CLI binary
  viper-mcp/          # MCP stdio server
libs/
  schema/             # Zod schemas, parser, task DAG validator, migration framework
  core/               # filesystem ops + business logic (CJS)
  templates/          # bundled .md content for skills/agents/hooks/phases + loader
  tui/                # React wizards via @wolf-tui/react (ESM, the lone exception)
tools/
  package.mjs         # esbuild bundle pipeline → dist/publish/
docs/
  guidelines/
    typescript.md     # TypeScript coding standards — read before writing TS
  high-level-plan.md  # design rationale
  implementation-plan.md
```

`apps/viper-cli/src/commands/` is the canonical place to add a new CLI command. `apps/viper-mcp/src/tools/` is the canonical place to add a new MCP tool. Both are thin adapters; business logic belongs in `libs/core`.

---

## Hard rules

### Always use Nx generators

When you need a new project, **never hand-roll a package.json or tsconfig**. Run the generator first:

```bash
npx nx g @nx/node:lib <name> --directory=libs/<name> --unitTestRunner=jest --linter=eslint --importPath=@viper-ai/<name>
npx nx g @nx/node:app <name> --directory=apps/<name> --unitTestRunner=jest --linter=eslint
```

Use `--dry-run` first to see what gets generated. If you need to customize, do it _on top of_ the generator output, not by replacing it.

For React TUI libraries: `nx g @nx/react:lib --bundler=none --compiler=swc --component=false` (the `libs/tui` precedent).

For workspace TS project references after lib changes: run `echo y | npx nx sync` to apply.

### Pick `@nx/node:lib` over `@nx/js:lib`

`@nx/js:lib --bundler=tsc` produces **ESM** libs in this workspace (workspace defaults push it that way). `@nx/node:lib` produces CJS — which avoids `.js`-extension imports and pairs naturally with our CJS apps.

Stick with `@nx/node:lib` for any Node-target library. Only reach for `@nx/js:lib` or `@nx/react:lib` when you genuinely need ESM (the TUI lib is the only one).

### Run the verification chain after every iteration

```bash
npx nx format && npx nx run-many -t lint,test,build
```

This is the gate. Everything must be green before claiming a chunk is done. If `lint` fails on `@nx/dependency-checks`, add the missing package to the lib's `package.json` `dependencies`.

If a workspace-out-of-sync warning appears, `echo y | npx nx sync` to apply TS project reference updates.

### Update memory files when behavior changes

`/home/gion/.claude/projects/-home-gion-code-viper-cli/memory/` already contains feedback memories from prior sessions. Read them on entry; update them when user feedback contradicts existing memories. Don't re-derive conventions from cold reads.

---

## Build & publish flow

The CLI and MCP server are not directly runnable as built — they're consumed via `tools/package.mjs`, which:

1. Bundles `apps/viper-cli/src/main.ts` → `dist/publish/dist/cli.js` (CJS, single file)
2. Bundles `apps/viper-mcp/src/main.ts` → `dist/publish/dist/mcp.js`
3. Copies `libs/templates/src/files/` → `dist/publish/templates/`
4. Synthesizes `dist/publish/package.json` with `name: @syncrea/viper-cli`, the two bins, and runtime deps (`react`, `@wolf-tui/react`)

Run it with:

```bash
npm run package
```

After the first time, link globally:

```bash
cd dist/publish && npm link
```

Subsequent rebuilds (`npm run package` in the repo root) refresh the linked bins in place — no re-link needed.

**Why `react` + `@wolf-tui/*` are external:** `@wolf-tui/core` uses `createRequire(import.meta.url)` to load a native Taffy layout addon. esbuild's ESM→CJS conversion can't translate `import.meta.url` correctly, so we keep these packages external and let Node's real module resolution handle them. The synthesized `dist/publish/package.json` lists them as `dependencies` so a real `npm install @syncrea/viper-cli` pulls them in.

---

## Common patterns

### Adding a new CLI command

1. Create `apps/viper-cli/src/commands/<name>.ts` exporting a `CommandSpec` (`name`, `describe`, optional `configure`, `run`).
2. Register it in `apps/viper-cli/src/commands/index.ts` (the `COMMANDS` array — order is preserved in `--help`).
3. Put the actual logic in `libs/core` so the MCP tool can reuse it.

### Adding a new MCP tool

1. Create `apps/viper-mcp/src/tools/<name>.ts` exporting a `ToolRegistration` (`(server: McpServer) => void`).
2. Define inputs as Zod schemas in the `inputSchema` field; return `jsonContent(...)` from `tools/types.ts`.
3. Register it in `apps/viper-mcp/src/server.ts`.
4. Same as above: business logic in `libs/core`.

### Adding a new TUI wizard

1. Create `libs/tui/src/<view>/<View>.tsx`. Use `@wolf-tui/react` components.
2. Internal imports need `.js` extensions (ESM rule): `import { PhaseStrip } from '../shared/PhaseStrip.js'`.
3. Wire into `libs/tui/src/runTui.tsx` switch statement.
4. In the corresponding CLI command, branch on `ctx.isTTY` and `!opts.nonInteractive` to dynamically import `@viper-ai/tui`.

### Document the convergence UX

When a skill (or wizard) collects multiple options for the user, **always** follow this three-step pattern:

1. **Recap** all options in narrative form first — user needs the whole design space before choosing
2. **Ask which** via `AskUserQuestion` (max 4 options; mention extras in message text)
3. **Always** ask a second time about cross-pollination — concepts from rejected options that should fold in

This is baked into every phase skill. Don't drop the cross-pollination step.

---

## Testing

Unit tests live next to source: `libs/<name>/src/<module>.spec.ts`. Run a specific lib's tests:

```bash
npx nx test @viper-ai/core
```

Run everything:

```bash
npx nx run-many -t test
```

If you add a new lib via `@nx/node:lib`, the Jest config doesn't include `passWithNoTests`. Add it to `libs/<name>/jest.config.cts` (one line in the `module.exports`) so the run-many chain doesn't fail when the lib has no tests yet.

For MCP integration tests, the pattern in `tools/mcp-client.py` shows how to drive a real `viper-mcp` subprocess via JSON-RPC over stdio. Spawn → send `initialize` → notify `initialized` → call tools sequentially.

---

## Skill content lives under templates

The five phase skills + three subagent definitions are checked in as **markdown templates** at `libs/templates/src/files/skills/` and `libs/templates/src/files/agents/`. They get copied into the user's project on `viper init`.

To **update** skill content:

1. Edit the templates in `libs/templates/src/files/`
2. `npm run package` to refresh the bundle
3. In the test project: `viper init --non-interactive --force` overwrites the user's existing `.claude/skills/*` with the updated versions

Without `--force`, existing files are skipped — protection against overwriting user customizations. The `--force` flag is the explicit "I'm refreshing" gesture.

---

## Memory + feedback

The project memory at `/home/gion/.claude/projects/-home-gion-code-viper-cli/memory/` records feedback that should outlive a single session. Key memories you should know about:

- **Verification chain** — run `npx nx format && npx nx run-many -t lint,test,build` after every iteration
- **Use `@nx/node:lib`** for Node libs, not `@nx/js:lib` (CJS vs. ESM defaults)
- **Stay Nx-standard** — use generators, don't hand-roll config
- **Convergence UX** — recap → ask → cross-pollinate, always

If you discover a new convention that future sessions need, add a memory file there.

---

## Debugging tips

- **TUI errors blow up before first paint**: usually `import.meta.url` chain issues from bundled ESM. Either externalize the offending package in `tools/package.mjs` or check `tools/package.mjs`'s existing external list for the pattern.
- **`viper: <error message>`** without a stack: set `VIPER_DEBUG=1` to print the full stack from `main()`'s catch handler.
- **Workspace out of sync**: `echo y | npx nx sync` after lib dependency changes.
- **`@nx/dependency-checks` failure**: a `package.json` references a package that's not listed as a dependency. Add it.
- **Unused eslint-disable directive warnings**: `npx nx run-many -t lint --fix` cleans them up.
