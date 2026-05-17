import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { stateFile, viperDir } from './paths';

export interface ViperState {
  nextIdeaNumber?: string;
  lastWrittenAt?: string;
  [k: string]: unknown;
}

export async function readState(root: string): Promise<ViperState> {
  try {
    const raw = await fs.readFile(stateFile(root), 'utf8');
    return JSON.parse(raw) as ViperState;
  } catch {
    return {};
  }
}

/**
 * Atomic write via temp-file + rename.
 *
 * State is a write-through cache only — sources of truth are the directory
 * contents on disk. Callers should never trust a state value without
 * verifying against the filesystem.
 */
export async function writeState(
  root: string,
  state: ViperState,
): Promise<void> {
  const dir = viperDir(root);
  await fs.mkdir(dir, { recursive: true });
  const target = stateFile(root);
  const tmp = path.join(dir, `.viper-state.${process.pid}.${Date.now()}.tmp`);
  const payload = JSON.stringify(
    { ...state, lastWrittenAt: new Date().toISOString() },
    null,
    2,
  );
  await fs.writeFile(tmp, payload, 'utf8');
  await fs.rename(tmp, target);
}
