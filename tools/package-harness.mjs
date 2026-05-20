#!/usr/bin/env node
/**
 * Assemble a npm-link-able publish package for @viper-ai/harness at
 * dist/publish-harness/.
 *
 *   node tools/package-harness.mjs
 *   npm link dist/publish-harness
 *
 * Requires `nx build @viper-ai/harness` (and templates dep) first — invoked
 * automatically unless VIPER_SKIP_BUILD=1.
 */
import { execSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const pub = path.join(repoRoot, 'dist/publish-harness');

const rootPkg = JSON.parse(
  await fs.readFile(path.join(repoRoot, 'package.json'), 'utf8'),
);
const harnessPkg = JSON.parse(
  await fs.readFile(path.join(repoRoot, 'libs/harness/package.json'), 'utf8'),
);
const templatesPkg = JSON.parse(
  await fs.readFile(path.join(repoRoot, 'libs/templates/package.json'), 'utf8'),
);
const version = rootPkg.version ?? harnessPkg.version ?? '0.0.0';

if (!process.env.VIPER_SKIP_BUILD) {
  console.log('→ building @viper-ai/harness (+ deps)');
  execSync('npx nx build @viper-ai/harness', {
    cwd: repoRoot,
    stdio: 'inherit',
  });
}

console.log(`→ wiping ${path.relative(repoRoot, pub)}`);
await fs.rm(pub, { recursive: true, force: true });
await fs.mkdir(path.join(pub, 'dist'), { recursive: true });

console.log('→ copying harness dist');
await fs.cp(path.join(repoRoot, 'libs/harness/dist'), path.join(pub, 'dist'), {
  recursive: true,
});

console.log('→ copying README');
await fs.copyFile(
  path.join(repoRoot, 'libs/harness/README.md'),
  path.join(pub, 'README.md'),
);

console.log('→ embedding @viper-ai/templates for runtime loadViperBundle()');
const templatesDest = path.join(pub, 'node_modules/@viper-ai/templates');
await fs.mkdir(path.join(templatesDest, 'dist'), { recursive: true });
await fs.cp(
  path.join(repoRoot, 'libs/templates/dist'),
  path.join(templatesDest, 'dist'),
  { recursive: true },
);
await fs.cp(
  path.join(repoRoot, 'libs/templates/src/files'),
  path.join(templatesDest, 'src/files'),
  { recursive: true },
);
await fs.writeFile(
  path.join(templatesDest, 'package.json'),
  JSON.stringify(
    {
      ...templatesPkg,
      version,
      private: undefined,
      dependencies: templatesPkg.dependencies ?? {},
    },
    null,
    2,
  ) + '\n',
);

console.log('→ synthesizing package.json');
const publishPkg = {
  name: '@viper-ai/harness',
  version,
  description:
    'VIPER Harness Format (VHF) — schemas and per–agent-tool transformers for Claude Code, Cursor, OpenCode, and Pi',
  keywords: [
    'viper',
    'agents',
    'skills',
    'agentskills',
    'claude-code',
    'cursor',
    'opencode',
    'transformer',
    'harness',
  ],
  homepage: 'https://github.com/syncrea/viper-ai#readme',
  bugs: { url: 'https://github.com/syncrea/viper-ai/issues' },
  repository: {
    type: 'git',
    url: 'git+https://github.com/syncrea/viper-ai.git',
    directory: 'libs/harness',
  },
  author: 'Gion Kunz <gion@syncrea.ch>',
  license: 'MIT',
  type: 'commonjs',
  main: './dist/index.js',
  types: './dist/index.d.ts',
  exports: harnessPkg.exports,
  files: ['dist', 'README.md'],
  engines: { node: '>=20' },
  dependencies: {
    '@viper-ai/templates': version,
    ...Object.fromEntries(
      Object.entries(harnessPkg.dependencies ?? {}).filter(
        ([name]) => name !== '@viper-ai/templates',
      ),
    ),
  },
};
await fs.writeFile(
  path.join(pub, 'package.json'),
  JSON.stringify(publishPkg, null, 2) + '\n',
);

console.log(`\n✓ Published shape at ${path.relative(repoRoot, pub)}`);
console.log(`  npm link ${path.relative(repoRoot, pub)}`);
console.log(
  `  # or: npm publish ${path.relative(repoRoot, pub)} --access public`,
);
