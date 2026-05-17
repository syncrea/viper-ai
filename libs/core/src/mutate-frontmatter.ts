import { parsePhaseDoc, type Phase, type Status } from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import { phaseFile } from './paths';

export interface SetStatusOptions {
  root: string;
  dirName: string;
  phase: Phase;
  status: Status;
}

export interface SetStatusResult {
  ok: boolean;
  path: string;
  previousStatus?: Status;
  warnings: string[];
}

const STATUS_LINE_RE = /^(\s+status:\s+)([a-z-]+)(\s*)$/m;
const UPDATED_LINE_RE = /^(\s+updated:\s+)("[^"]*"|[^\n]+?)(\s*)$/m;

/**
 * Update `viper.status` (and refresh `viper.updated`) on a phase doc by
 * surgical regex on the frontmatter block. Preserves YAML formatting,
 * comments, and field ordering — full reserialization would clobber those.
 */
export async function setPhaseStatus(
  opts: SetStatusOptions,
): Promise<SetStatusResult> {
  const target = phaseFile(opts.root, opts.dirName, opts.phase);
  const warnings: string[] = [];
  let raw: string;
  try {
    raw = await fs.readFile(target, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      return {
        ok: false,
        path: target,
        warnings: [`File not found: ${target}`],
      };
    }
    throw e;
  }

  const parsed = parsePhaseDoc(raw, { path: target });
  const previousStatus = parsed.frontmatter?.viper.status;

  if (!STATUS_LINE_RE.test(raw)) {
    return {
      ok: false,
      path: target,
      previousStatus,
      warnings: [`No 'status' line found in frontmatter`],
    };
  }

  const now = new Date().toISOString();
  let next = raw.replace(
    STATUS_LINE_RE,
    (_m, lead, _value, tail) => `${lead}${opts.status}${tail}`,
  );
  if (UPDATED_LINE_RE.test(next)) {
    next = next.replace(
      UPDATED_LINE_RE,
      (_m, lead, _value, tail) => `${lead}${now}${tail}`,
    );
  } else {
    warnings.push(`No 'updated' line found; timestamp not refreshed`);
  }

  if (next === raw) {
    return { ok: true, path: target, previousStatus, warnings };
  }
  await fs.writeFile(target, next, 'utf8');
  return { ok: true, path: target, previousStatus, warnings };
}
