import {
  assertRequiredPhases,
  createIdea,
  REQUIRED_PHASES,
  upstreamYamlForScaffold,
  type IdeaFileContext,
} from '@viper-ai/core';
import { PHASES, type Phase } from '@viper-ai/schema';
import { TEMPLATES, loadTemplate } from '@viper-ai/templates';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import type { CommandSpec } from '../command-spec';

const execAsync = promisify(exec);

interface NewOpts {
  nonInteractive?: boolean;
  phases?: string;
  author?: string;
}

async function gitUserEmail(cwd: string): Promise<string | undefined> {
  try {
    const { stdout } = await execAsync('git config user.email', { cwd });
    const email = stdout.trim();
    return email || undefined;
  } catch {
    return undefined;
  }
}

function parsePhasesFlag(raw: string | undefined): Phase[] {
  if (!raw) return [...REQUIRED_PHASES];
  const requested = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const valid: Phase[] = [];
  for (const p of requested) {
    if (PHASES.includes(p as Phase)) valid.push(p as Phase);
    else throw new Error(`Unknown phase "${p}"`);
  }
  assertRequiredPhases(valid);
  return valid;
}

function nextPhaseHint(phases: Phase[]): string {
  if (phases.includes('vision')) {
    return '/viper-1-vision';
  }
  return '/viper-2-investigate';
}

export const newCommand: CommandSpec = {
  name: 'new [slug]',
  describe: 'Create a new idea scaffold under .viper/',
  configure: (cmd) =>
    cmd
      .option('--non-interactive', 'skip the wizard and use defaults')
      .option(
        '--phases <list>',
        `comma-separated phases to scaffold (default: ${REQUIRED_PHASES.join(',')}; vision is optional)`,
      )
      .option(
        '--author <email>',
        'override the author email (default: git config user.email)',
      ),
  run: async (rawOpts, args, ctx) => {
    const opts = rawOpts as NewOpts;
    const slugInput = args[0];

    if (!opts.nonInteractive && ctx.isTTY) {
      const { runTui } = await import('@viper-ai/tui');
      const result = await runTui('new', {
        cwd: ctx.cwd,
        args,
        opts: rawOpts,
        stdout: ctx.stdout,
        stdin: process.stdin,
        stderr: ctx.stderr,
      });
      return result.exitCode;
    }

    if (!slugInput) {
      ctx.stderr.write('viper new requires a <slug> in non-interactive mode\n');
      return 1;
    }

    let phases: Phase[];
    try {
      phases = parsePhasesFlag(opts.phases);
    } catch (e) {
      ctx.stderr.write(`${(e as Error).message}\n`);
      return 1;
    }

    const author =
      opts.author ?? (await gitUserEmail(ctx.cwd)) ?? 'unknown@example.com';
    if (!opts.author && author === 'unknown@example.com') {
      ctx.stderr.write(
        'warning: could not derive author from git config; using unknown@example.com\n',
      );
    }

    const now = new Date().toISOString();
    const result = await createIdea({
      root: ctx.cwd,
      slug: slugInput,
      files: async (fileCtx: IdeaFileContext) => {
        const map: Record<string, string> = {};
        for (const phase of phases) {
          const rel = TEMPLATES.phases[phase];
          map[`${phase}.md`] = await loadTemplate(rel, {
            idea: fileCtx.dirName,
            created: now,
            updated: now,
            author,
            upstream: upstreamYamlForScaffold(fileCtx.dirName, phase, phases),
          });
        }
        return map;
      },
    });

    ctx.stdout.write(`Created ${result.dirName}\n`);
    for (const file of result.written) {
      ctx.stdout.write(`  + ${file}\n`);
    }
    ctx.stdout.write(
      `\nNext: ${nextPhaseHint(phases)}  (or)  viper validate ${result.path}\n`,
    );
    return 0;
  },
};
