import { migrateAll, type MigrateAllResult } from '@viper-ai/core';
import * as path from 'node:path';
import type { CommandSpec } from '../command-spec';

interface MigrateOpts {
  dryRun?: boolean;
  json?: boolean;
}

function relPath(p: string, cwd: string): string {
  if (path.isAbsolute(p)) {
    const rel = path.relative(cwd, p);
    return rel.startsWith('..') ? p : rel;
  }
  return p;
}

function printText(
  result: MigrateAllResult,
  cwd: string,
  dryRun: boolean,
  stdout: NodeJS.WriteStream,
): void {
  const label = dryRun ? 'WOULD' : 'OK';
  for (const file of result.files) {
    const p = relPath(file.path, cwd);
    if (file.errors.length) {
      stdout.write(`ERROR  ${p}  ${file.errors.join('; ')}\n`);
    } else if (file.changed) {
      stdout.write(
        `${label}   ${p}  migrate v${file.fromVersion ?? '?'} → v${file.toVersion}\n`,
      );
    } else {
      stdout.write(`OK     ${p}  already at v${file.toVersion}\n`);
    }
  }
  stdout.write(
    `\n${result.totals.ok} ok · ${result.totals.changed} ${dryRun ? 'would change' : 'changed'} · ${result.totals.errors} errors\n`,
  );
}

export const migrateCommand: CommandSpec = {
  name: 'migrate',
  describe:
    'Upgrade .viper artifacts to the current schema version (passthrough for v1; framework wired for future versions)',
  configure: (cmd) =>
    cmd
      .option('--dry-run', 'report what would change without writing')
      .option('--json', 'emit JSON result'),
  run: async (rawOpts, _args, ctx) => {
    const opts = rawOpts as MigrateOpts;
    const result = await migrateAll({
      root: ctx.cwd,
      dryRun: opts.dryRun,
    });
    if (opts.json) {
      ctx.stdout.write(JSON.stringify(result, null, 2) + '\n');
    } else {
      printText(result, ctx.cwd, opts.dryRun ?? false, ctx.stdout);
    }
    return result.totals.errors > 0 ? 1 : 0;
  },
};
