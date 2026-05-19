#!/usr/bin/env node
/**
 * Bundle viper-cli + viper-mcp into a npm-link-able publish package at
 * dist/publish/.
 *
 *   node tools/package.mjs
 *   npm link dist/publish
 *
 * After linking, `viper` and `viper-mcp` are on PATH globally, pointing at
 * this local build. Re-run after code changes to refresh.
 */
import * as esbuild from 'esbuild';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const pub = path.join(repoRoot, 'dist/publish');

const pkgJsonRaw = await fs.readFile(
  path.join(repoRoot, 'package.json'),
  'utf8',
);
const rootPkg = JSON.parse(pkgJsonRaw);
const version = rootPkg.version ?? '0.0.0';

console.log(`→ syncing app package.json versions to ${version}`);
for (const rel of [
  'apps/viper-cli/package.json',
  'apps/viper-mcp/package.json',
]) {
  const appPkgPath = path.join(repoRoot, rel);
  const appPkg = JSON.parse(await fs.readFile(appPkgPath, 'utf8'));
  if (appPkg.version !== version) {
    appPkg.version = version;
    await fs.writeFile(appPkgPath, JSON.stringify(appPkg, null, 2) + '\n');
  }
}

console.log(`→ wiping ${path.relative(repoRoot, pub)}`);
await fs.rm(pub, { recursive: true, force: true });
await fs.mkdir(path.join(pub, 'dist'), { recursive: true });

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  banner: { js: '#!/usr/bin/env node' },
  logLevel: 'info',
  // ESM-only packages that need real Node module resolution at runtime:
  //   - @wolf-tui/* uses createRequire(import.meta.url) to load a native
  //     Taffy layout addon; bundling breaks the path resolution.
  //   - react / react-dom assume their own context.
  //   - react-devtools-core is an optional dev-only import; never executed.
  // These ship as runtime dependencies of the published package.json so
  // `npm i @viper-ai/cli` pulls them in alongside the CLI bundle.
  external: [
    'react',
    'react-devtools-core',
    '@wolf-tui/react',
    '@wolf-tui/core',
    '@wolf-tui/shared',
  ],
};

console.log('→ bundling viper (apps/viper-cli)');
await esbuild.build({
  ...shared,
  entryPoints: [path.join(repoRoot, 'apps/viper-cli/src/main.ts')],
  outfile: path.join(pub, 'dist/cli.js'),
  conditions: ['@viper-ai/source', 'node'],
});

console.log('→ bundling viper-mcp (apps/viper-mcp)');
await esbuild.build({
  ...shared,
  entryPoints: [path.join(repoRoot, 'apps/viper-mcp/src/main.ts')],
  outfile: path.join(pub, 'dist/mcp.js'),
  conditions: ['@viper-ai/source', 'node'],
});

console.log('→ chmod +x bins');
await fs.chmod(path.join(pub, 'dist/cli.js'), 0o755);
await fs.chmod(path.join(pub, 'dist/mcp.js'), 0o755);

console.log('→ copying templates');
await fs.cp(
  path.join(repoRoot, 'libs/templates/src/files'),
  path.join(pub, 'templates'),
  { recursive: true },
);

console.log('→ synthesizing package.json');
const publishPkg = {
  name: '@viper-ai/cli',
  version,
  description: 'VIPER — phased development workflow for Claude Code',
  keywords: [
    'claude',
    'claude-code',
    'mcp',
    'workflow',
    'phased-development',
    'cli',
    'agents',
    'subagents',
    'planning',
    'viper',
  ],
  homepage: 'https://github.com/syncrea/viper-ai#readme',
  bugs: { url: 'https://github.com/syncrea/viper-ai/issues' },
  repository: {
    type: 'git',
    url: 'git+https://github.com/syncrea/viper-ai.git',
  },
  author: 'Gion Kunz <gion@syncrea.ch>',
  license: 'MIT',
  bin: {
    viper: 'dist/cli.js',
    'viper-mcp': 'dist/mcp.js',
  },
  files: ['dist', 'templates'],
  engines: { node: '>=20' },
  // Listed here so npm install resolves them; kept external from the bundle
  // because they don't survive esbuild's ESM→CJS conversion (createRequire +
  // native addon resolution under @wolf-tui/core).
  dependencies: {
    react: '^19.2.0',
    '@wolf-tui/react': '^1.9.0',
  },
};
await fs.writeFile(
  path.join(pub, 'package.json'),
  JSON.stringify(publishPkg, null, 2) + '\n',
);

const readmeSrc = path.join(repoRoot, 'README.md');
try {
  await fs.copyFile(readmeSrc, path.join(pub, 'README.md'));
} catch {
  /* README optional */
}

console.log(`\n✓ Published shape at ${path.relative(repoRoot, pub)}`);
console.log(`  npm link ${path.relative(repoRoot, pub)}`);
console.log(`  # then in another project: npm link @viper-ai/cli`);
