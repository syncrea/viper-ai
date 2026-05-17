import { parsePhaseDoc, type ParsedTask } from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import { listIdeaDirs } from './ideas';
import { phaseFile } from './paths';

export type TaskStatusFilter = 'done' | 'todo';

export interface TaskSearchOptions {
  root: string;
  /** Substring match on the task title. */
  query?: string;
  /** Filter to a specific agent slot. */
  agent?: number;
  /** Limit to a specific idea dir name. */
  idea?: string;
  /** Find tasks whose `depends` list includes this task id. */
  dependsOn?: string;
  status?: TaskStatusFilter;
}

export interface TaskSearchResult {
  idea: string;
  planPath: string;
  task: ParsedTask;
}

export async function searchTasks(
  opts: TaskSearchOptions,
): Promise<TaskSearchResult[]> {
  const ideas = await listIdeaDirs(opts.root);
  const results: TaskSearchResult[] = [];
  for (const idea of ideas) {
    if (opts.idea && idea.dirName !== opts.idea) continue;
    const planPath = phaseFile(opts.root, idea.dirName, 'plan');
    let content: string;
    try {
      content = await fs.readFile(planPath, 'utf8');
    } catch {
      continue;
    }
    const parsed = parsePhaseDoc(content, { path: planPath });
    if (!parsed.tasks) continue;
    for (const task of parsed.tasks) {
      if (
        opts.query &&
        !task.title.toLowerCase().includes(opts.query.toLowerCase())
      ) {
        continue;
      }
      if (opts.agent !== undefined && task.agent !== opts.agent) continue;
      if (opts.dependsOn && !task.depends.includes(opts.dependsOn)) continue;
      if (opts.status === 'done' && !task.done) continue;
      if (opts.status === 'todo' && task.done) continue;
      results.push({ idea: idea.dirName, planPath, task });
    }
  }
  return results;
}
