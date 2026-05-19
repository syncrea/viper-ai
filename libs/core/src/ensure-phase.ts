import { type Phase } from '@viper-ai/schema';
import { TEMPLATES, loadTemplate } from '@viper-ai/templates';
import * as fs from 'node:fs/promises';
import { ideaDir, phaseFile } from './paths';
import { upstreamYamlForPhase } from './phase-upstream';

export interface EnsurePhaseOptions {
  root: string;
  dirName: string;
  phase: Phase;
  author?: string;
}

export interface EnsurePhaseResult {
  ok: boolean;
  path: string;
  created: boolean;
  errors: string[];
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
 * Ensure a phase doc exists, creating it from the template when missing.
 * Upstream links are derived from prior phase files that exist on disk —
 * so investigation can be bootstrapped without vision.md.
 */
export async function ensurePhaseDoc(
  opts: EnsurePhaseOptions,
): Promise<EnsurePhaseResult> {
  const toPath = phaseFile(opts.root, opts.dirName, opts.phase);
  if (await exists(toPath)) {
    return { ok: true, path: toPath, created: false, errors: [] };
  }

  const author = opts.author ?? 'unknown@example.com';
  const now = new Date().toISOString();
  const upstream = await upstreamYamlForPhase(
    opts.root,
    opts.dirName,
    opts.phase,
  );
  const content = await loadTemplate(TEMPLATES.phases[opts.phase], {
    idea: opts.dirName,
    created: now,
    updated: now,
    author,
    upstream,
  });
  await fs.mkdir(ideaDir(opts.root, opts.dirName), { recursive: true });
  await fs.writeFile(toPath, content, 'utf8');
  return { ok: true, path: toPath, created: true, errors: [] };
}
