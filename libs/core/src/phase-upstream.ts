import { PHASES, type Phase } from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import { phaseFile } from './paths';

/** Phases after Vision that every idea must include. */
export const REQUIRED_PHASES: Phase[] = [
  'investigation',
  'plan',
  'execution',
  'review',
];

export function assertRequiredPhases(phases: Phase[]): void {
  for (const required of REQUIRED_PHASES) {
    if (!phases.includes(required)) {
      throw new Error(`Phase "${required}" is required`);
    }
  }
}

export function formatUpstreamYaml(
  dirName: string,
  priorPhases: Phase[],
): string {
  if (priorPhases.length === 0) return '  upstream: []';
  const lines = priorPhases.map((p) => `    - .viper/${dirName}/${p}.md`);
  return `  upstream:\n${lines.join('\n')}`;
}

/** Prior phases that exist on disk before `phase`. */
export async function existingPriorPhases(
  root: string,
  dirName: string,
  phase: Phase,
): Promise<Phase[]> {
  const idx = PHASES.indexOf(phase);
  const found: Phase[] = [];
  for (let i = 0; i < idx; i++) {
    const p = PHASES[i];
    try {
      await fs.access(phaseFile(root, dirName, p));
      found.push(p);
    } catch {
      // prior phase file not scaffolded
    }
  }
  return found;
}

/** Upstream YAML for a phase being scaffolded alongside a known phase set. */
export function upstreamYamlForScaffold(
  dirName: string,
  phase: Phase,
  scaffolded: Phase[],
): string {
  const idx = PHASES.indexOf(phase);
  const prior = PHASES.slice(0, idx).filter((p) => scaffolded.includes(p));
  return formatUpstreamYaml(dirName, prior);
}

export async function upstreamYamlForPhase(
  root: string,
  dirName: string,
  phase: Phase,
): Promise<string> {
  const prior = await existingPriorPhases(root, dirName, phase);
  return formatUpstreamYaml(dirName, prior);
}
