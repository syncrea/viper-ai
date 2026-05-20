# Local development — VIPER CLI & MCP

Three ways to run VIPER while hacking on the monorepo, from fastest feedback to closest-to-npm.

## 1. Source loop (`nx serve`)

Best for everyday command and MCP tool work. Uses unbundled `apps/*/dist` output.

```bash
npx nx serve @viper-ai/viper-cli    # viper subcommands
npx nx serve @viper-ai/viper-mcp    # stdio MCP (point .mcp.json here or use linked package)
```

Optional:

- `VIPER_DEBUG=1` — full stack traces
- `VIPER_TEMPLATES_DIR=libs/templates/src/files` — force template root

VS Code: **Debug @viper-ai/viper-cli with Nx** / **Debug @viper-ai/viper-mcp with Nx** in `.vscode/launch.json`.

## 2. Pruned dist (Nx deploy shape, no bundle)

Exercises workspace `file:` deps and multi-file layout without publishing.

```bash
npx nx prune @viper-ai/viper-cli   # or @viper-ai/viper-mcp
cd apps/viper-cli/dist && npm ci --omit=dev
node main.js --help
```

## 3. Publish shape (bundled + templates)

Matches what ships to npm (`@viper-ai/cli`, `@viper-ai/mcp`).

```bash
npm run package          # both apps
npm run package:cli      # CLI only
npm run package:mcp      # MCP only

npm run link:cli         # global `viper` → apps/viper-cli/dist
npm run link:mcp         # global `viper-mcp` → apps/viper-mcp/dist
```

Dogfood in another repo after linking, or install MCP via `viper init` (writes `npx -y @viper-ai/mcp viper-mcp` into `.mcp.json`).

### MCP smoke test

```bash
npx nx test @viper-ai/viper-mcp --testPathPattern=integration
```

Spawns the packaged `main.js`, runs MCP `initialize` + `tools/list`.

### Harness library

```bash
npx nx build @viper-ai/harness
npx nx run @viper-ai/templates:copy-template-files   # before publish
```

Publish: `npx nx release publish` (after `npm run release` or CI tag).

## Release

```bash
npm run release          # version + changelog + package dist (skip npm)
npm run release:publish  # npm publish all release projects
```

Release projects: `apps/viper-cli`, `apps/viper-mcp`, `libs/templates`, `libs/harness`.
