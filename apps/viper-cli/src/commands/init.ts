import {
  installViper,
  parseTargetList,
  type InstallResult,
} from '@viper-ai/core';
import type { CommandSpec } from '../command-spec';

interface InitOpts {
  nonInteractive?: boolean;
  withHooks?: boolean;
  strictHooks?: boolean;
  force?: boolean;
  targets?: string;
}

function summarize(result: InstallResult, stdout: NodeJS.WriteStream): void {
  if (result.created.length) {
    stdout.write(`Created (${result.created.length}):\n`);
    for (const f of result.created) stdout.write(`  + ${f}\n`);
  }
  if (result.merged.length) {
    stdout.write(`Merged (${result.merged.length}):\n`);
    for (const f of result.merged) stdout.write(`  ~ ${f}\n`);
  }
  if (result.skipped.length) {
    stdout.write(`Skipped (${result.skipped.length}):\n`);
    for (const f of result.skipped) stdout.write(`  = ${f}\n`);
  }
  if (result.warnings.length) {
    stdout.write(`Warnings (${result.warnings.length}):\n`);
    for (const w of result.warnings) stdout.write(`  ! ${w}\n`);
  }
  stdout.write('\nNext: try `viper new <slug> --non-interactive`\n');
}

export const initCommand: CommandSpec = {
  name: 'init',
  describe:
    'Install viper skills, agents, MCP server, and (optionally) hooks into the current project',
  configure: (cmd) =>
    cmd
      .option('--non-interactive', 'skip the wizard and use defaults')
      .option('--with-hooks', 'also install the PostToolUse validation hook')
      .option(
        '--strict-hooks',
        'make the validation hook block on errors (default: warn only)',
      )
      .option(
        '--force',
        'overwrite existing skill/agent files and a differing .mcp.json viper entry (use to refresh after a viper upgrade)',
      )
      .option(
        '--targets <ids>',
        'comma-separated agent tools (claude-code, cursor, opencode, pi); greenfield multi-target install',
      ),
  run: async (rawOpts, args, ctx) => {
    const opts = rawOpts as InitOpts;
    if (!opts.nonInteractive && ctx.isTTY) {
      const { runTui } = await import('@viper-ai/tui');
      const result = await runTui('init', {
        cwd: ctx.cwd,
        args,
        opts: rawOpts,
        stdout: ctx.stdout,
        stdin: process.stdin,
        stderr: ctx.stderr,
      });
      return result.exitCode;
    }
    const targets = opts.targets ? parseTargetList(opts.targets) : undefined;
    const result = await installViper({
      root: ctx.cwd,
      withHooks: opts.withHooks,
      strictHooks: opts.strictHooks,
      force: opts.force,
      targets,
    });
    summarize(result, ctx.stdout);
    return result.warnings.length > 0 ? 2 : 0;
  },
};
