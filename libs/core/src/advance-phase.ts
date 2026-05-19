import { PHASES, parsePhaseDoc, type Phase } from '@viper-ai/schema';
import { TEMPLATES, loadTemplate } from '@viper-ai/templates';
import * as fs from 'node:fs/promises';
import { ideaDir, phaseFile } from './paths';
import { upstreamYamlForPhase } from './phase-upstream';

export interface AdvancePhaseOptions {
  root: string;
  dirName: string;
  from: Phase;
  to: Phase;
  /** Email to put on the new phase doc; falls back to upstream's first author. */
  author?: string;
}

export interface AdvancePhaseResult {
  ok: boolean;
  fromPath: string;
  toPath: string;
  created: boolean;
  errors: string[];
}

function phaseIndex(p: Phase): number {
  return PHASES.indexOf(p);
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates that `from` is complete and that `to` is the next phase, then
 * ensures `to.md` exists (creating it from the template if missing).
 *
 * Does NOT mark from as complete — call setPhaseStatus first if needed.
 */
export async function advancePhase(
  opts: AdvancePhaseOptions,
): Promise<AdvancePhaseResult> {
  const errors: string[] = [];
  const fromPath = phaseFile(opts.root, opts.dirName, opts.from);
  const toPath = phaseFile(opts.root, opts.dirName, opts.to);

  if (phaseIndex(opts.to) !== phaseIndex(opts.from) + 1) {
    errors.push(
      `to phase "${opts.to}" must immediately follow from phase "${opts.from}"`,
    );
    return { ok: false, fromPath, toPath, created: false, errors };
  }

  let fromRaw: string;
  try {
    fromRaw = await fs.readFile(fromPath, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      errors.push(`Source phase file missing: ${fromPath}`);
      return { ok: false, fromPath, toPath, created: false, errors };
    }
    throw e;
  }

  const fromParsed = parsePhaseDoc(fromRaw, { path: fromPath });
  if (!fromParsed.frontmatter) {
    errors.push(`Source phase has invalid frontmatter`);
    return { ok: false, fromPath, toPath, created: false, errors };
  }
  if (fromParsed.frontmatter.viper.status !== 'complete') {
    errors.push(
      `Source phase status is "${fromParsed.frontmatter.viper.status}"; must be "complete" to advance`,
    );
    return { ok: false, fromPath, toPath, created: false, errors };
  }

  if (await exists(toPath)) {
    return { ok: true, fromPath, toPath, created: false, errors };
  }

  const author =
    opts.author ??
    fromParsed.frontmatter.viper.authors[0] ??
    'unknown@example.com';
  const now = new Date().toISOString();
  const upstream = await upstreamYamlForPhase(opts.root, opts.dirName, opts.to);
  const content = await loadTemplate(TEMPLATES.phases[opts.to], {
    idea: opts.dirName,
    created: now,
    updated: now,
    author,
    upstream,
  });
  await fs.mkdir(ideaDir(opts.root, opts.dirName), { recursive: true });
  await fs.writeFile(toPath, content, 'utf8');
  return { ok: true, fromPath, toPath, created: true, errors };
}
