import {
  validatePath,
  type FileValidation,
  type ValidateResult,
} from '@viper-ai/core';
import type { ValidationError, ValidationWarning } from '@viper-ai/schema';
import * as path from 'node:path';
import type { CommandSpec } from '../command-spec';

interface ValidateOpts {
  json?: boolean;
  strict?: boolean;
}

function formatRange(issue: ValidationError | ValidationWarning): string {
  if (!issue.range) return '';
  return `:${issue.range.line}`;
}

function relPath(absOrRel: string, cwd: string): string {
  if (path.isAbsolute(absOrRel)) {
    const rel = path.relative(cwd, absOrRel);
    return rel.startsWith('..') ? absOrRel : rel;
  }
  return absOrRel;
}

function printText(
  result: ValidateResult,
  cwd: string,
  stdout: NodeJS.WriteStream,
): void {
  for (const file of result.files) {
    const display = relPath(file.path, cwd);
    if (!file.errors.length && !file.warnings.length) {
      stdout.write(`OK     ${display}\n`);
      continue;
    }
    for (const e of file.errors) {
      stdout.write(
        `ERROR  ${display}${formatRange(e)}  ${e.code}  ${e.message}\n`,
      );
    }
    for (const w of file.warnings) {
      stdout.write(
        `WARN   ${display}${formatRange(w)}  ${w.code}  ${w.message}\n`,
      );
    }
  }
}

function printJson(
  result: ValidateResult,
  cwd: string,
  stdout: NodeJS.WriteStream,
): void {
  const payload = {
    ok: result.ok,
    totals: result.totals,
    files: result.files.map((f: FileValidation) => ({
      path: relPath(f.path, cwd),
      errors: f.errors,
      warnings: f.warnings,
    })),
    errors: result.files.flatMap((f) => f.errors),
    warnings: result.files.flatMap((f) => f.warnings),
  };
  stdout.write(JSON.stringify(payload, null, 2) + '\n');
}

export const validateCommand: CommandSpec = {
  name: 'validate [path]',
  describe:
    'Validate one phase doc, an idea directory, or the whole .viper tree',
  configure: (cmd) =>
    cmd
      .option('--json', 'emit JSON result instead of human-readable text')
      .option(
        '--strict',
        'exit non-zero on warnings (default: warnings do not affect exit code)',
      ),
  run: async (rawOpts, args, ctx) => {
    const opts = rawOpts as ValidateOpts;
    const target = args[0];
    const result = await validatePath({ root: ctx.cwd, target });

    if (opts.json) {
      printJson(result, ctx.cwd, ctx.stdout);
    } else {
      printText(result, ctx.cwd, ctx.stdout);
    }

    if (!result.ok) return 1;
    if (opts.strict && result.totals.warnings > 0) return 2;
    return 0;
  },
};
