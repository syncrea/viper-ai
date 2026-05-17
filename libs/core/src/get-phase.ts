import { parsePhaseDoc, type ParsedDoc, type Phase } from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import { phaseFile } from './paths';

export interface GetPhaseOptions {
  root: string;
  dirName: string;
  phase: Phase;
}

export interface GetPhaseResult {
  path: string;
  exists: boolean;
  parsed?: ParsedDoc;
}

export async function getPhase(opts: GetPhaseOptions): Promise<GetPhaseResult> {
  const target = phaseFile(opts.root, opts.dirName, opts.phase);
  let raw: string;
  try {
    raw = await fs.readFile(target, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      return { path: target, exists: false };
    }
    throw e;
  }
  return {
    path: target,
    exists: true,
    parsed: parsePhaseDoc(raw, { path: target }),
  };
}
