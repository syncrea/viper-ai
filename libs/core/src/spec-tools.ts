import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export interface SpecToolDetection {
  openspec?: string;
  speckit?: string;
  gsd?: string;
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function firstMatchingFile(
  root: string,
  candidates: string[],
): Promise<string | undefined> {
  for (const rel of candidates) {
    const full = path.join(root, rel);
    if (await exists(full)) return full;
  }
  return undefined;
}

export async function detectSpecTools(
  root: string,
): Promise<SpecToolDetection> {
  const result: SpecToolDetection = {};

  const openspecDir = path.join(root, 'openspec');
  if (await exists(openspecDir)) result.openspec = openspecDir;

  const speckit = await firstMatchingFile(root, [
    '.speckit',
    'speckit.config.json',
    'speckit.config.yaml',
    'speckit.config.yml',
    'speckit.config.ts',
    'speckit.config.js',
  ]);
  if (speckit) result.speckit = speckit;

  const gsd = await firstMatchingFile(root, [
    'gsd',
    'gsd.config.json',
    'gsd.config.yaml',
    'gsd.config.yml',
    'gsd.config.ts',
    'gsd.config.js',
  ]);
  if (gsd) result.gsd = gsd;

  return result;
}
