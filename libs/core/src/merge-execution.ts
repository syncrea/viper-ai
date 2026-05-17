import { parsePhaseDoc, type ParsedTask } from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import { readEvents, type AgentEvent, type TaskDoneEvent } from './events';
import { phaseFile } from './paths';

interface TaskState {
  done: boolean;
  started: boolean;
}

interface SectionLocator {
  startLine: number;
  bodyStartLine: number;
  endLine: number;
}

type ManagedSection = 'Status' | 'Change Log' | 'Plan Deviations' | 'Notes';

function locateSection(
  lines: string[],
  heading: string,
): SectionLocator | null {
  const headingRe = new RegExp(`^##\\s+${escapeRe(heading)}\\s*$`);
  let startLine = -1;
  for (let i = 0; i < lines.length; i++) {
    if (headingRe.test(lines[i])) {
      startLine = i;
      break;
    }
  }
  if (startLine === -1) return null;
  let endLine = lines.length;
  for (let i = startLine + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) {
      endLine = i;
      break;
    }
  }
  return {
    startLine: startLine + 1,
    bodyStartLine: startLine + 2,
    endLine: endLine + 1,
  };
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderStatusBody(tasks: ParsedTask[], events: AgentEvent[]): string {
  if (!tasks.length) return '_No tasks parsed from plan._';
  const state = new Map<string, TaskState>();
  for (const t of tasks) state.set(t.id, { done: t.done, started: false });

  for (const ev of events) {
    if (ev.event === 'task_start') {
      const s = state.get(ev.task_id);
      if (s) s.started = true;
    } else if (ev.event === 'task_done') {
      const s = state.get(ev.task_id);
      if (s) {
        s.done = true;
        s.started = true;
      }
    }
  }

  const lines: string[] = [];
  for (const t of tasks) {
    const s = state.get(t.id) ?? { done: false, started: false };
    const box = s.done ? '[x]' : s.started ? '[~]' : '[ ]';
    const meta: string[] = [];
    if (t.agent !== undefined) meta.push(`agent:${t.agent}`);
    if (t.depends.length) meta.push(`depends:${t.depends.join(',')}`);
    const suffix = meta.length ? ` — ${meta.join(' ')}` : '';
    lines.push(`- ${box} **${t.id}**: ${t.title}${suffix}`);
  }
  return lines.join('\n');
}

function featureIdOf(taskId: string): string | null {
  const m = /^T(\d+)\./.exec(taskId);
  return m ? m[1] : null;
}

function extractFeatureTitles(planContent: string): Map<string, string> {
  // Matches:  ### Feature F1: <name>   (also tolerates ### F1: <name>)
  const re = /^#{2,4}\s+(?:Feature\s+)?F(\d+)\s*[:—-]\s*(.+?)\s*$/gm;
  const out = new Map<string, string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(planContent)) !== null) {
    if (!out.has(m[1])) out.set(m[1], m[2].trim());
  }
  return out;
}

function renderChangeLogBody(
  tasks: ParsedTask[],
  events: AgentEvent[],
  featureTitles: Map<string, string>,
): string {
  const doneByTask = new Map<string, TaskDoneEvent>();
  const deviationsByTask = new Map<string, string[]>();

  for (const ev of events) {
    if (ev.event === 'task_done') {
      doneByTask.set(ev.task_id, ev);
    } else if (ev.event === 'deviation') {
      const arr = deviationsByTask.get(ev.task_id) ?? [];
      arr.push(ev.note);
      deviationsByTask.set(ev.task_id, arr);
    }
  }

  if (doneByTask.size === 0) return '_No tasks completed yet._';

  // Group tasks by Feature ID, preserving plan order.
  const byFeature = new Map<string, ParsedTask[]>();
  const featureOrder: string[] = [];
  for (const t of tasks) {
    const fid = featureIdOf(t.id);
    if (fid === null) continue;
    if (!byFeature.has(fid)) {
      byFeature.set(fid, []);
      featureOrder.push(fid);
    }
    byFeature.get(fid)?.push(t);
  }

  // Include feature IDs that appear only via done events (e.g. plan re-parse missed them).
  for (const tid of doneByTask.keys()) {
    const fid = featureIdOf(tid);
    if (fid === null) continue;
    if (!byFeature.has(fid)) {
      byFeature.set(fid, []);
      featureOrder.push(fid);
    }
  }

  const out: string[] = [];
  for (const fid of featureOrder) {
    const planTasks = byFeature.get(fid) ?? [];
    const planIds = new Set(planTasks.map((t) => t.id));
    const orphans = [...doneByTask.keys()].filter(
      (tid) => featureIdOf(tid) === fid && !planIds.has(tid),
    );
    const allIds = [...planTasks.map((t) => t.id), ...orphans];
    const completedIds = allIds.filter((id) => doneByTask.has(id));
    if (completedIds.length === 0) continue;

    const title = featureTitles.get(fid);
    out.push(`### Feature ${fid}${title ? ` — ${title}` : ''}`);
    out.push('');

    for (const tid of completedIds) {
      const ev = doneByTask.get(tid);
      if (!ev) continue;
      out.push(`#### ${tid} — ${ev.summary}`);
      if (ev.files && ev.files.length > 0) {
        for (const f of ev.files) {
          const marker =
            f.change === 'created' ? '+' : f.change === 'deleted' ? '-' : '~';
          out.push(`- \`${marker} ${f.path}\``);
        }
      }
      if (ev.verified && ev.verified.length > 0) {
        out.push(`- Verified: ${ev.verified.join(', ')}`);
      }
      if (ev.spike) {
        out.push(`- Spike: \`${ev.spike}\``);
      }
      const devs = deviationsByTask.get(tid);
      if (devs && devs.length > 0) {
        for (const note of devs) {
          out.push(`- Deviation: ${note}`);
        }
      }
      out.push('');
    }
  }

  // Trim trailing blank.
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return out.join('\n');
}

function renderDeviationsBody(events: AgentEvent[]): string {
  const dev = events.filter(
    (e): e is Extract<AgentEvent, { event: 'deviation' }> =>
      e.event === 'deviation',
  );
  if (!dev.length) return '_None._';
  return dev
    .map(
      (e) =>
        `- **${e.task_id}** (agent ${e.agent}, ${formatTs(e.ts)}): ${e.note}`,
    )
    .join('\n');
}

function renderNotesBody(events: AgentEvent[]): string {
  const notes = events.filter(
    (e): e is Extract<AgentEvent, { event: 'note' }> => e.event === 'note',
  );
  if (!notes.length) return '_None._';
  return notes
    .map((e) => `- (agent ${e.agent}, ${formatTs(e.ts)}): ${e.body}`)
    .join('\n');
}

function formatTs(ts: string): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function replaceSection(
  raw: string,
  heading: ManagedSection,
  body: string,
): string {
  const lines = raw.split('\n');
  const loc = locateSection(lines, heading);
  if (!loc) {
    const trimmed = raw.replace(/\n+$/, '');
    return `${trimmed}\n\n## ${heading}\n\n${body}\n`;
  }
  const before = lines.slice(0, loc.startLine).join('\n');
  const after = lines.slice(loc.endLine - 1).join('\n');
  const middle = `\n${body}\n${after ? '\n' : ''}`;
  return `${before}${middle}${after}`;
}

export interface MergeOptions {
  root: string;
  dirName: string;
}

export interface MergeResult {
  ok: boolean;
  updated: string;
  warnings: string[];
}

export async function mergeIntoExecutionMd(
  opts: MergeOptions,
): Promise<MergeResult> {
  const warnings: string[] = [];
  const planPath = phaseFile(opts.root, opts.dirName, 'plan');
  const execPath = phaseFile(opts.root, opts.dirName, 'execution');

  let planContent = '';
  try {
    planContent = await fs.readFile(planPath, 'utf8');
  } catch {
    warnings.push(`plan.md missing at ${planPath}; rendering empty status`);
  }
  const plan = planContent
    ? parsePhaseDoc(planContent, { path: planPath })
    : null;
  const tasks: ParsedTask[] = plan?.tasks ?? [];

  const events = await readEvents({ root: opts.root, dirName: opts.dirName });

  let execContent = '';
  try {
    execContent = await fs.readFile(execPath, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    warnings.push(`execution.md not found; creating skeleton`);
    execContent = buildSkeleton(opts.dirName);
  }

  const featureTitles = planContent
    ? extractFeatureTitles(planContent)
    : new Map<string, string>();

  let next = execContent;
  next = replaceSection(next, 'Status', renderStatusBody(tasks, events));
  next = replaceSection(
    next,
    'Change Log',
    renderChangeLogBody(tasks, events, featureTitles),
  );
  next = replaceSection(next, 'Plan Deviations', renderDeviationsBody(events));
  next = replaceSection(next, 'Notes', renderNotesBody(events));

  if (next !== execContent) {
    await fs.writeFile(execPath, next, 'utf8');
  }

  return { ok: true, updated: execPath, warnings };
}

function buildSkeleton(dirName: string): string {
  const now = new Date().toISOString();
  return `---
viper:
  schema: 1
  phase: execution
  idea: ${dirName}
  status: in-progress
  created: ${now}
  updated: ${now}
  authors: []
  related: []
  upstream: []
  tags: []
---

## Status

## Change Log

## Plan Deviations

## Notes
`;
}
