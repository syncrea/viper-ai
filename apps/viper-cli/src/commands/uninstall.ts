import { uninstallViper, type UninstallResult } from '@viper-ai/core';
import type { CommandSpec } from '../command-spec';

interface UninstallOpts {
  keepDocs?: boolean;
}

function summarize(result: UninstallResult, stdout: NodeJS.WriteStream): void {
  if (result.removed.length) {
    stdout.write(`Removed (${result.removed.length}):\n`);
    for (const f of result.removed) stdout.write(`  - ${f}\n`);
  }
  if (result.mutated.length) {
    stdout.write(`Mutated (${result.mutated.length}):\n`);
    for (const f of result.mutated) stdout.write(`  ~ ${f}\n`);
  }
  if (result.skipped.length) {
    stdout.write(`Skipped (${result.skipped.length}):\n`);
    for (const f of result.skipped) stdout.write(`  = ${f}\n`);
  }
  if (result.warnings.length) {
    stdout.write(`Warnings (${result.warnings.length}):\n`);
    for (const w of result.warnings) stdout.write(`  ! ${w}\n`);
  }
}

export const uninstallCommand: CommandSpec = {
  name: 'uninstall',
  describe:
    'Remove viper skills, agents, MCP entry, and hooks from the current project',
  configure: (cmd) =>
    cmd.option(
      '--keep-docs',
      'preserve .viper/ (default behavior; pass --no-keep-docs to delete)',
      true,
    ),
  run: async (rawOpts, _args, ctx) => {
    const opts = rawOpts as UninstallOpts;
    const result = await uninstallViper({
      root: ctx.cwd,
      keepDocs: opts.keepDocs,
    });
    summarize(result, ctx.stdout);
    return result.warnings.length > 0 ? 2 : 0;
  },
};
