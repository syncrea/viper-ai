import {
  findIdea,
  getIdeaDetail,
  taskProgressPhase,
  type IdeaDetail,
} from '@viper-ai/core';
import { PHASES, type Phase } from '@viper-ai/schema';
import type { CommandSpec } from '../command-spec';

interface StatusOpts {
  json?: boolean;
  phase?: string;
}

function printJson(detail: IdeaDetail, stdout: NodeJS.WriteStream): void {
  stdout.write(JSON.stringify(detail, null, 2) + '\n');
}

function phaseSummary(detail: IdeaDetail, phase: Phase): string {
  const p = detail.phases[phase];
  if (!p.exists) return `${phase}: -`;
  const bits: string[] = [`${phase}: ${p.status ?? 'unknown'}`];
  if (phase === taskProgressPhase(detail) && p.taskTotal !== undefined) {
    bits.push(`tasks ${p.taskDone ?? 0}/${p.taskTotal}`);
  }
  if (p.errorCount) bits.push(`${p.errorCount} errors`);
  if (p.warningCount) bits.push(`${p.warningCount} warnings`);
  return `${bits.join('  ')}`;
}

function printText(detail: IdeaDetail, stdout: NodeJS.WriteStream): void {
  stdout.write(`${detail.dirName}\n`);
  stdout.write(`  path: ${detail.path}\n`);
  if (detail.currentPhase) {
    stdout.write(
      `  current: ${detail.currentPhase} (${detail.currentStatus ?? '?'})\n`,
    );
  }
  stdout.write('\n');
  for (const phase of PHASES) {
    stdout.write(`  ${phaseSummary(detail, phase)}\n`);
  }
  stdout.write('\n');
  stdout.write(
    `  events: ${detail.deviationCount} deviations · ${detail.noteCount} notes\n`,
  );
}

export const statusCommand: CommandSpec = {
  name: 'status <idea>',
  describe:
    'Show per-phase status, task progress, and event counts for one idea',
  configure: (cmd) =>
    cmd
      .option('--json', 'emit JSON instead of human-readable text')
      .option(
        '--phase <phase>',
        `restrict text output to one phase (${PHASES.join(' | ')})`,
      ),
  run: async (rawOpts, args, ctx) => {
    const opts = rawOpts as StatusOpts;
    const idOrSlug = args[0];
    if (!idOrSlug) {
      ctx.stderr.write('viper status requires an idea slug or number\n');
      return 1;
    }

    const forceJson = opts.json || !ctx.isTTY;
    if (!forceJson) {
      const { runTui } = await import('@viper-ai/tui');
      const result = await runTui('status', {
        cwd: ctx.cwd,
        args,
        opts: rawOpts,
        stdout: ctx.stdout,
        stdin: process.stdin,
        stderr: ctx.stderr,
      });
      return result.exitCode;
    }

    const found = await findIdea(ctx.cwd, idOrSlug);
    if (!found) {
      ctx.stderr.write(
        `No idea matched "${idOrSlug}". Try \`viper list\` to see candidates.\n`,
      );
      return 1;
    }
    const detail = await getIdeaDetail(ctx.cwd, found.dirName);
    if (opts.phase) {
      if (!PHASES.includes(opts.phase as Phase)) {
        ctx.stderr.write(
          `Invalid --phase "${opts.phase}". Use one of: ${PHASES.join(', ')}\n`,
        );
        return 1;
      }
      const filtered: IdeaDetail = {
        ...detail,
        phases: {
          [opts.phase]: detail.phases[opts.phase as Phase],
        } as IdeaDetail['phases'],
      };
      if (opts.json || !ctx.isTTY) printJson(filtered, ctx.stdout);
      else printText(filtered, ctx.stdout);
      return 0;
    }
    if (opts.json || !ctx.isTTY) {
      printJson(detail, ctx.stdout);
    } else {
      printText(detail, ctx.stdout);
    }
    return 0;
  },
};
