import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { agentLog, runtimeDir } from './paths';

export type EventKind = 'task_start' | 'task_done' | 'deviation' | 'note';

interface BaseEvent {
  ts: string;
  agent: number;
}

export interface TaskStartEvent extends BaseEvent {
  event: 'task_start';
  task_id: string;
}

export type FileChangeKind = 'created' | 'modified' | 'deleted';

export interface FileChange {
  path: string;
  change: FileChangeKind;
}

export interface TaskDoneEvent extends BaseEvent {
  event: 'task_done';
  task_id: string;
  summary: string;
  files?: FileChange[];
  verified?: string[];
  spike?: string;
}

export interface DeviationEvent extends BaseEvent {
  event: 'deviation';
  task_id: string;
  note: string;
}

export interface NoteEvent extends BaseEvent {
  event: 'note';
  body: string;
}

export type AgentEvent =
  | TaskStartEvent
  | TaskDoneEvent
  | DeviationEvent
  | NoteEvent;

export interface AppendEventOptions {
  root: string;
  dirName: string;
  event: AgentEvent;
}

/**
 * Append a JSONL event for a given agent.
 *
 * POSIX guarantees atomic appends < PIPE_BUF (4 KiB) when O_APPEND is set, so
 * concurrent writers to *distinct* agent files are race-free without locking.
 * Concurrent writers to the *same* agent file are also race-free as long as
 * each line stays under PIPE_BUF, which agent events trivially do.
 */
export async function appendEvent(opts: AppendEventOptions): Promise<void> {
  const target = agentLog(opts.root, opts.dirName, opts.event.agent);
  await fs.mkdir(path.dirname(target), { recursive: true });
  const line = JSON.stringify(opts.event) + '\n';
  if (Buffer.byteLength(line, 'utf8') > 4000) {
    throw new Error('Event payload exceeds PIPE_BUF safety budget (4 KiB)');
  }
  await fs.appendFile(target, line, { encoding: 'utf8' });
}

export interface ReadEventsOptions {
  root: string;
  dirName: string;
}

/**
 * Read all events across all agent JSONL files for an idea, sorted by `ts`.
 */
export async function readEvents(
  opts: ReadEventsOptions,
): Promise<AgentEvent[]> {
  const dir = runtimeDir(opts.root, opts.dirName);
  let names: string[] = [];
  try {
    names = await fs.readdir(dir);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
  const events: AgentEvent[] = [];
  for (const name of names) {
    if (!/^execution\.\d+\.jsonl$/.test(name)) continue;
    const raw = await fs.readFile(path.join(dir, name), 'utf8');
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue;
      try {
        events.push(JSON.parse(line) as AgentEvent);
      } catch {
        // Skip malformed lines; merge stays best-effort.
      }
    }
  }
  events.sort((a, b) => a.ts.localeCompare(b.ts));
  return events;
}
