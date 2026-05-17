import { summarizeIdeas, type IdeaSummary } from '@viper-ai/core';
import { type Status } from '@viper-ai/schema';
import type { CommandSpec } from '../command-spec';

interface ListOpts {
  json?: boolean;
  status?: string;
}

const STATUS_VALUES: Status[] = ['draft', 'in-progress', 'complete'];

function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && STATUS_VALUES.includes(value as Status);
}

function printJson(summaries: IdeaSummary[], stdout: NodeJS.WriteStream): void {
  stdout.write(JSON.stringify({ ideas: summaries }, null, 2) + '\n');
}

export const listCommand: CommandSpec = {
  name: 'list',
  describe: 'List ideas under .viper/ with their current phase status',
  configure: (cmd) =>
    cmd
      .option('--json', 'emit JSON instead of human-readable text')
      .option(
        '--status <status>',
        `filter by current-phase status (${STATUS_VALUES.join(' | ')})`,
      ),
  run: async (rawOpts, args, ctx) => {
    const opts = rawOpts as ListOpts;
    if (opts.status !== undefined && !isStatus(opts.status)) {
      ctx.stderr.write(
        `Invalid --status "${opts.status}". Use one of: ${STATUS_VALUES.join(', ')}\n`,
      );
      return 1;
    }

    const forceJson = opts.json || !ctx.isTTY;
    if (!forceJson) {
      const { runTui } = await import('@viper-ai/tui');
      const result = await runTui('list', {
        cwd: ctx.cwd,
        args,
        opts: rawOpts,
        stdout: ctx.stdout,
        stdin: process.stdin,
        stderr: ctx.stderr,
      });
      return result.exitCode;
    }

    const summaries = await summarizeIdeas({
      root: ctx.cwd,
      status: isStatus(opts.status) ? opts.status : undefined,
    });
    printJson(summaries, ctx.stdout);
    return 0;
  },
};
