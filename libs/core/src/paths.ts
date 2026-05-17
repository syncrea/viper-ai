import type { Phase } from '@viper-ai/schema';
import * as path from 'node:path';

export const VIPER_SUBDIR = '.viper';
export const RUNTIME_SUBDIR = '.viper-runtime';
export const STATE_FILE_NAME = '.viper-state.json';

export const viperDir = (root: string): string => path.join(root, '.viper');

export const ideaDir = (root: string, dirName: string): string =>
  path.join(viperDir(root), dirName);

export const phaseFile = (
  root: string,
  dirName: string,
  phase: Phase,
): string => path.join(ideaDir(root, dirName), `${phase}.md`);

export const runtimeDir = (root: string, dirName: string): string =>
  path.join(ideaDir(root, dirName), RUNTIME_SUBDIR);

export const agentLog = (
  root: string,
  dirName: string,
  agent: number,
): string => path.join(runtimeDir(root, dirName), `execution.${agent}.jsonl`);

export const stateFile = (root: string): string =>
  path.join(viperDir(root), STATE_FILE_NAME);
