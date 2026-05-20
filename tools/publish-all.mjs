#!/usr/bin/env node
/**
 * Publish @viper-ai packages to the npm registry (local release).
 *
 *   npm run publish              # package + login + publish
 *   npm run publish:only         # login + publish (skip package)
 *   VIPER_SKIP_LOGIN=1 npm run publish:only   # already logged in
 *
 * Order: harness → cli → mcp. Templates are workspace-only (shipped inside CLI/MCP dist).
 */
import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

/** @type {{ dir: string; label: string }[]} */
const PACKAGES = [
  { dir: 'libs/harness', label: '@viper-ai/harness' },
  { dir: 'apps/viper-cli/dist', label: '@viper-ai/cli' },
  { dir: 'apps/viper-mcp/dist', label: '@viper-ai/mcp' },
];

function run(cmd, cwd) {
  execSync(cmd, { cwd, stdio: 'inherit', env: process.env });
}

for (const { dir, label } of PACKAGES) {
  const pkgJsonPath = path.join(repoRoot, dir, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) {
    console.error(
      `Missing ${path.relative(repoRoot, pkgJsonPath)} — run npm run package first.`,
    );
    process.exit(1);
  }
}

if (!process.env.VIPER_SKIP_LOGIN) {
  console.log('→ npm login (once before publishing)');
  run('npm login', repoRoot);
} else {
  console.log('→ skipping npm login (VIPER_SKIP_LOGIN=1)');
}

for (const { dir, label } of PACKAGES) {
  const cwd = path.join(repoRoot, dir);
  const { version } = JSON.parse(
    fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'),
  );
  console.log(`\n→ publishing ${label}@${version} from ${dir}`);
  run('npm publish --access public', cwd);
}

console.log('\n✓ Published harness, cli, and mcp');
