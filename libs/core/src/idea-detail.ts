import {
  PHASES,
  parsePhaseDoc,
  type Phase,
  type Status,
} from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import { readEvents } from './events';
import { listIdeaDirs, type IdeaDir } from './ideas';
import { phaseFile } from './paths';

export interface PhaseDetail {
  exists: boolean;
  status?: Status;
  updated?: string;
  errorCount: number;
  warningCount: number;
  taskTotal?: number;
  taskDone?: number;
}

export interface IdeaDetail {
  number: string;
  slug: string;
  dirName: string;
  path: string;
  phases: Record<Phase, PhaseDetail>;
  currentPhase?: Phase;
  currentStatus?: Status;
  deviationCount: number;
  noteCount: number;
}

/**
 * Resolve an idea by number ("001"), slug ("add-streaming"), or full
 * dirName ("001-add-streaming"). Returns null if no unique match.
 */
export async function findIdea(
  root: string,
  idOrSlug: string,
): Promise<IdeaDir | null> {
  const ideas = await listIdeaDirs(root);
  const exact = ideas.find((i) => i.dirName === idOrSlug);
  if (exact) return exact;
  const byNumber = ideas.filter((i) => i.number === idOrSlug.padStart(3, '0'));
  if (byNumber.length === 1) return byNumber[0];
  const bySlug = ideas.filter((i) => i.slug === idOrSlug);
  if (bySlug.length === 1) return bySlug[0];
  return null;
}

async function readPhase(
  root: string,
  dirName: string,
  phase: Phase,
): Promise<PhaseDetail> {
  const target = phaseFile(root, dirName, phase);
  let content: string;
  try {
    content = await fs.readFile(target, 'utf8');
  } catch {
    return { exists: false, errorCount: 0, warningCount: 0 };
  }
  const parsed = parsePhaseDoc(content, { path: target });
  const detail: PhaseDetail = {
    exists: true,
    status: parsed.frontmatter?.viper.status,
    updated: parsed.frontmatter?.viper.updated,
    errorCount: parsed.errors.length,
    warningCount: parsed.warnings.length,
  };
  if ((phase === 'plan' || phase === 'execution') && parsed.tasks) {
    detail.taskTotal = parsed.tasks.length;
    detail.taskDone = parsed.tasks.filter((t) => t.done).length;
  }
  return detail;
}

/** Phase whose task checklist drives the status progress bar, if any. */
export function taskProgressPhase(detail: IdeaDetail): Phase | undefined {
  const execution = detail.phases.execution;
  if (execution.exists && execution.taskTotal && execution.taskTotal > 0) {
    return 'execution';
  }
  const plan = detail.phases.plan;
  if (plan.exists && plan.taskTotal && plan.taskTotal > 0) {
    return 'plan';
  }
  return undefined;
}

export async function getIdeaDetail(
  root: string,
  dirName: string,
): Promise<IdeaDetail> {
  const dirs = await listIdeaDirs(root);
  const ideaDir = dirs.find((i) => i.dirName === dirName);
  if (!ideaDir) {
    throw new Error(`Idea "${dirName}" not found under .viper/`);
  }

  const phases = {} as Record<Phase, PhaseDetail>;
  let currentPhase: Phase | undefined;
  let currentStatus: Status | undefined;
  for (const phase of PHASES) {
    const detail = await readPhase(root, dirName, phase);
    phases[phase] = detail;
    if (detail.exists) {
      currentPhase = phase;
      currentStatus = detail.status;
    }
  }

  const events = await readEvents({ root, dirName });
  const deviationCount = events.filter((e) => e.event === 'deviation').length;
  const noteCount = events.filter((e) => e.event === 'note').length;

  return {
    number: ideaDir.number,
    slug: ideaDir.slug,
    dirName: ideaDir.dirName,
    path: ideaDir.path,
    phases,
    currentPhase,
    currentStatus,
    deviationCount,
    noteCount,
  };
}
