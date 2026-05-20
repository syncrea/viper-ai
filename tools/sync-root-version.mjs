#!/usr/bin/env node
/**
 * Mirror the version from apps/viper-cli/package.json onto the workspace root
 * package.json, and stage it so `nx release` includes it in the release commit.
 *
 * Why: the workspace root package.json carries the repo version used by
 * tooling. nx release bumps app/lib package.json files; this keeps the root in
 * sync for scripts and docs.
 *
 * Manual fallback if workspace root package.json drifts from apps/viper-cli.
 * Nx release should keep them aligned via release.version.manifestRootsToUpdate.
 */
import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

const cliPkgPath = path.join(repoRoot, 'apps/viper-cli/package.json');
const rootPkgPath = path.join(repoRoot, 'package.json');

const cliPkg = JSON.parse(await fs.readFile(cliPkgPath, 'utf8'));
const rootPkg = JSON.parse(await fs.readFile(rootPkgPath, 'utf8'));

if (rootPkg.version === cliPkg.version) {
  console.log(`✓ root package.json already at ${cliPkg.version}`);
  process.exit(0);
}

console.log(
  `→ syncing root package.json: ${rootPkg.version} → ${cliPkg.version}`,
);
rootPkg.version = cliPkg.version;
await fs.writeFile(rootPkgPath, JSON.stringify(rootPkg, null, 2) + '\n');

// Stage so nx release's commit step picks it up alongside the app package.jsons.
execSync('git add package.json', { cwd: repoRoot, stdio: 'inherit' });
