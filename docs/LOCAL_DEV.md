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
- `VIPER_TEMPLATES_DIR=libs/core/src/templates/files` — force template root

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
npm run package          # libs (harness + core template copy) then CLI + MCP app dists
npm run package:apps     # apps only → apps/viper-cli/dist, apps/viper-mcp/dist
npm run package:libs     # harness + core (copy template files) only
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

### Harness (VHF library) and bundled templates

| Artifact                          | Location                         | Published to npm?                                                               |
| --------------------------------- | -------------------------------- | ------------------------------------------------------------------------------- |
| `@viper-ai/harness`               | `libs/harness/`                  | Yes                                                                             |
| VIPER templates                   | `libs/core/src/templates/files/` | No separate package — copied into `apps/*/dist/templates/` by `package-app.mjs` |
| `@viper-ai/cli` / `@viper-ai/mcp` | `apps/*/dist/`                   | Yes                                                                             |

```bash
npm run package:libs     # build harness + copy core template files for monorepo consumers
npm run link:harness     # test harness alone in another repo
```

VIPER markdown ships inside the **CLI and MCP** packages via `@viper-ai/core` (`loadViperBundle`, `loadTemplate`).

Publish to registry:

```bash
npm run publish          # package + npm login + publish harness, cli, mcp
npm run publish:only     # skip rebuild; VIPER_SKIP_LOGIN=1 if already logged in
npm run release:publish  # nx release publish (CI / after npm run release)
```

Order: `@viper-ai/harness` → `@viper-ai/cli` → `@viper-ai/mcp`.

## Release

```bash
npm run release          # nx release (version + changelog + git) then package dist
npm run release:publish  # npm publish all release projects
```

Use `npm run release` / `nx release`, not `nx release version` alone — Nx 22 expects
`release.git` at the top level for the full command (see `nx.json`).

Release projects: `apps/viper-cli`, `apps/viper-mcp`, `libs/harness`. Workspace root
`package.json` is bumped via `release.version.manifestRootsToUpdate`.

## Troubleshooting: `Cannot find module .../dist/publish/dist/cli.js`

That path is the **old** publish layout (replaced by `apps/viper-cli/dist/main.js`). A **stale global link** on `PATH` usually overrides a fresh `npm i -g`.

```bash
which -a viper
head -1 "$(which viper)"   # pnpm shims often hardcode dist/publish/dist/cli.js

pnpm uninstall -g @viper-ai/cli 2>/dev/null || true
npm unlink -g @viper-ai/cli 2>/dev/null || true

# Orphan pnpm shims are NOT removed by uninstall — delete if they still reference dist/publish:
rm -f "$(dirname "$(which pnpm)")/../share/pnpm/viper"   # usually ~/.local/share/pnpm/viper

npm i -g @viper-ai/cli
hash -r
which -a viper             # first hit should be ~/.nvm/.../bin/viper → main.js, not pnpm
viper --version
```

Monorepo dev link instead of the registry:

```bash
cd viper-cli && npm run package && npm link --prefix apps/viper-cli/dist
```
