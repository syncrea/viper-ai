import type { ValidationError } from './errors';

export interface ParsedTask {
  id: string;
  title: string;
  done: boolean;
  agent?: number;
  depends: string[];
  est?: string;
  tags: string[];
  line: number;
}

const TASK_LINE_RE =
  /^- \[(?<done>[ x~])\] \*\*(?<id>T\d+(?:\.\d+)+)\*\*: (?<title>[^—]+?)(?:\s+—\s+(?<meta>.*))?$/;

const META_TOKEN_RE = /^(?<key>[a-z]+):(?<value>.+)$/;

export interface ParseTasksResult {
  tasks: ParsedTask[];
  errors: ValidationError[];
}

export function parseTasks(
  body: string,
  path: string,
  lineOffset = 0,
): ParseTasksResult {
  const tasks: ParsedTask[] = [];
  const errors: ValidationError[] = [];
  const seenIds = new Set<string>();
  const lines = body.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.replace(/\s+$/, '');
    if (!trimmed.startsWith('- [')) continue;
    const line = lineOffset + i + 1;
    const match = TASK_LINE_RE.exec(trimmed);
    if (!match || !match.groups) {
      errors.push({
        code: 'TASK_PARSE',
        path,
        message: `Task line does not match expected format`,
        range: { line, col: 1 },
        hint: 'Expected: - [ ] **T1.2.3**: title — agent:N depends:T... est:Nm tags:a,b',
      });
      continue;
    }
    const { done, id, title, meta } = match.groups;
    if (seenIds.has(id)) {
      errors.push({
        code: 'TASK_ID_DUP',
        path,
        message: `Duplicate task id ${id}`,
        range: { line, col: 1 },
      });
      continue;
    }
    seenIds.add(id);

    const task: ParsedTask = {
      id,
      title: title.trim(),
      done: done === 'x',
      depends: [],
      tags: [],
      line,
    };

    if (meta) {
      for (const token of meta.trim().split(/\s+/)) {
        if (!token) continue;
        const m = META_TOKEN_RE.exec(token);
        if (!m || !m.groups) {
          errors.push({
            code: 'TASK_PARSE',
            path,
            message: `Unrecognized meta token "${token}"`,
            range: { line, col: 1 },
            hint: 'Use key:value with keys agent, depends, est, tags',
          });
          continue;
        }
        const { key, value } = m.groups;
        switch (key) {
          case 'agent': {
            const n = Number.parseInt(value, 10);
            if (!Number.isFinite(n) || n < 1) {
              errors.push({
                code: 'TASK_PARSE',
                path,
                message: `Invalid agent slot "${value}"`,
                range: { line, col: 1 },
              });
            } else {
              task.agent = n;
            }
            break;
          }
          case 'depends':
            task.depends = value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            break;
          case 'est':
            task.est = value;
            break;
          case 'tags':
            task.tags = value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            break;
          default:
            errors.push({
              code: 'TASK_PARSE',
              path,
              message: `Unknown meta key "${key}"`,
              range: { line, col: 1 },
            });
        }
      }
    }

    tasks.push(task);
  }

  return { tasks, errors };
}

/**
 * Tarjan's strongly-connected-components algorithm. Returns SCCs with size > 1
 * (true cycles) plus single-node SCCs that contain a self-loop.
 */
export function findCycles(tasks: ParsedTask[]): string[][] {
  const index = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const adj = new Map<string, string[]>();
  for (const t of tasks) adj.set(t.id, t.depends);

  let counter = 0;
  const sccs: string[][] = [];

  const strongConnect = (v: string): void => {
    const myIndex = counter++;
    let myLowlink = myIndex;
    index.set(v, myIndex);
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) ?? []) {
      if (!adj.has(w)) continue; // unknown dep — handled separately
      const wIndex = index.get(w);
      if (wIndex === undefined) {
        strongConnect(w);
        const wLow = lowlink.get(w) ?? wIndex;
        if (wLow !== undefined && wLow < myLowlink) myLowlink = wLow;
      } else if (onStack.has(w)) {
        if (wIndex < myLowlink) myLowlink = wIndex;
      }
    }

    lowlink.set(v, myLowlink);

    if (myLowlink === myIndex) {
      const component: string[] = [];
      for (;;) {
        const w = stack.pop();
        if (w === undefined) break;
        onStack.delete(w);
        component.push(w);
        if (w === v) break;
      }
      const selfLoop =
        component.length === 1 &&
        (adj.get(component[0]) ?? []).includes(component[0]);
      if (component.length > 1 || selfLoop) sccs.push(component);
    }
  };

  for (const t of tasks) {
    if (!index.has(t.id)) strongConnect(t.id);
  }

  return sccs;
}

export function validateTaskDag(
  tasks: ParsedTask[],
  path: string,
): ValidationError[] {
  const errors: ValidationError[] = [];
  const ids = new Set(tasks.map((t) => t.id));
  const byId = new Map(tasks.map((t) => [t.id, t]));

  for (const t of tasks) {
    for (const dep of t.depends) {
      if (!ids.has(dep)) {
        errors.push({
          code: 'TASK_PARSE',
          path,
          message: `Task ${t.id} depends on unknown task ${dep}`,
          range: { line: t.line, col: 1 },
        });
      }
    }
  }

  const cycles = findCycles(tasks);
  for (const cycle of cycles) {
    const sample = byId.get(cycle[0]);
    errors.push({
      code: 'TASK_DAG_CYCLE',
      path,
      message: `Dependency cycle: ${cycle.join(' → ')} → ${cycle[0]}`,
      range: sample ? { line: sample.line, col: 1 } : undefined,
    });
  }

  return errors;
}
