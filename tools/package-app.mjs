#!/usr/bin/env node
/**
 * Assemble a npm-linkable publish tree in apps/<app>/dist/ for @viper-ai/cli or
 * @viper-ai/mcp.
 *
 *   node tools/package-app.mjs cli
 *   node tools/package-app.mjs mcp
 *   npm link --prefix apps/viper-cli/dist
 */
import * as esbuild from 'esbuild';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

const APPS = {
  cli: {
    nxProject: '@viper-ai/viper-cli',
    publishName: '@viper-ai/cli',
    bin: { viper: 'main.js' },
    entry: 'apps/viper-cli/src/main.ts',
    outDir: 'apps/viper-cli/dist',
    description:
      'VIPER CLI — phased development workflow for Claude Code and Cursor',
    externals: [
      'react',
      'react-devtools-core',
      '@wolf-tui/react',
      '@wolf-tui/core',
      '@wolf-tui/shared',
    ],
    runtimeDependencies: {
      react: '^19.2.0',
      '@wolf-tui/react': '^1.9.0',
    },
  },
  mcp: {
    nxProject: '@viper-ai/viper-mcp',
    publishName: '@viper-ai/mcp',
    bin: { 'viper-mcp': 'main.js' },
    entry: 'apps/viper-mcp/src/main.ts',
    outDir: 'apps/viper-mcp/dist',
    description: 'VIPER MCP server — stdio tools for phased development',
    externals: [],
    runtimeDependencies: {},
  },
};

const appKey = process.argv[2];
const app = APPS[appKey];
if (!app) {
  console.error('Usage: node tools/package-app.mjs <cli|mcp>');
  process.exit(1);
}

const outDir = path.join(repoRoot, app.outDir);
const appPkgPath = path.join(
  repoRoot,
  app.outDir.replace('/dist', ''),
  'package.json',
);
const appPkg = JSON.parse(
  await fs.readFile(appPkgPath.replace('/dist', ''), 'utf8'),
);
const version = appPkg.version ?? '0.0.0';

console.log(`→ packaging ${app.publishName}@${version} → ${app.outDir}`);

await fs.rm(outDir, { recursive: true, force: true });
await fs.mkdir(outDir, { recursive: true });

const shared = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  banner: { js: '#!/usr/bin/env node' },
  logLevel: 'info',
  conditions: ['@viper-ai/source', 'node'],
  external: app.externals,
};

console.log(`→ bundling ${app.entry}`);
await esbuild.build({
  ...shared,
  entryPoints: [path.join(repoRoot, app.entry)],
  outfile: path.join(outDir, 'main.js'),
});

await fs.chmod(path.join(outDir, 'main.js'), 0o755);

console.log('→ copying templates');
await fs.cp(
  path.join(repoRoot, 'libs/core/src/templates/files'),
  path.join(outDir, 'templates'),
  { recursive: true },
);

const publishPkg = {
  name: app.publishName,
  version,
  description: app.description,
  keywords: [
    'claude',
    'claude-code',
    'cursor',
    'mcp',
    'workflow',
    'phased-development',
    'viper',
  ],
  homepage: 'https://github.com/syncrea/viper-ai#readme',
  bugs: { url: 'https://github.com/syncrea/viper-ai/issues' },
  repository: {
    type: 'git',
    url: 'git+https://github.com/syncrea/viper-ai.git',
    directory: path.dirname(app.entry),
  },
  author: 'Gion Kunz <gion@syncrea.ch>',
  license: 'MIT',
  bin: app.bin,
  main: 'main.js',
  files: ['main.js', 'templates'],
  engines: { node: '>=20' },
  dependencies: {
    ...app.runtimeDependencies,
  },
};

await fs.writeFile(
  path.join(outDir, 'package.json'),
  JSON.stringify(publishPkg, null, 2) + '\n',
);

const readmeSrc = path.join(repoRoot, 'README.md');
try {
  await fs.copyFile(readmeSrc, path.join(outDir, 'README.md'));
} catch {
  /* optional */
}

console.log(`\n✓ ${app.publishName} at ${app.outDir}`);
console.log(`  npm link --prefix ${app.outDir}`);
