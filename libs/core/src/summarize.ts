import {
  PHASES,
  parsePhaseDoc,
  type Phase,
  type Status,
} from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import { listIdeaDirs } from './ideas';
import { phaseFile } from './paths';

export interface PhaseSummary {
  status: Status;
  updated: string;
  errorCount: number;
  warningCount: number;
}

export interface IdeaSummary {
  number: string;
  slug: string;
  dirName: string;
  path: string;
  phases: Partial<Record<Phase, PhaseSummary>>;
  currentPhase?: Phase;
  currentStatus?: Status;
}

export interface SummarizeOptions {
  root: string;
  /** Filter to only ideas whose current-phase status matches. */
  status?: Status;
}

async function summarizePhase(
  root: string,
  dirName: string,
  phase: Phase,
): Promise<PhaseSummary | undefined> {
  const file = phaseFile(root, dirName, phase);
  let content: string;
  try {
    content = await fs.readFile(file, 'utf8');
  } catch {
    return undefined;
  }
  const parsed = parsePhaseDoc(content, { path: file });
  const fm = parsed.frontmatter;
  if (!fm) {
    return {
      status: 'draft',
      updated: '',
      errorCount: parsed.errors.length,
      warningCount: parsed.warnings.length,
    };
  }
  return {
    status: fm.viper.status,
    updated: fm.viper.updated,
    errorCount: parsed.errors.length,
    warningCount: parsed.warnings.length,
  };
}

export async function summarizeIdeas(
  opts: SummarizeOptions,
): Promise<IdeaSummary[]> {
  const ideas = await listIdeaDirs(opts.root);
  const summaries: IdeaSummary[] = [];

  for (const idea of ideas) {
    const phases: Partial<Record<Phase, PhaseSummary>> = {};
    let currentPhase: Phase | undefined;
    let currentStatus: Status | undefined;
    for (const phase of PHASES) {
      const summary = await summarizePhase(opts.root, idea.dirName, phase);
      if (summary) {
        phases[phase] = summary;
        currentPhase = phase;
        currentStatus = summary.status;
      }
    }
    summaries.push({
      number: idea.number,
      slug: idea.slug,
      dirName: idea.dirName,
      path: idea.path,
      phases,
      currentPhase,
      currentStatus,
    });
  }

  if (opts.status) {
    return summaries.filter((s) => s.currentStatus === opts.status);
  }
  return summaries;
}
