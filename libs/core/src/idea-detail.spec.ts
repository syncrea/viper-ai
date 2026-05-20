import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { findIdea, getIdeaDetail, taskProgressPhase } from './idea-detail';
import { appendEvent } from './events';

const FM = (phase: string, idea: string, status = 'draft') => `---
viper:
  schema: 1
  phase: ${phase}
  idea: ${idea}
  status: ${status}
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---
`;

const PLAN_BODY = `
## Scope
S
## Strategy
S
## Backwards Compatibility & Migration
N/A
## Feature Flags / Isolation
None
## Features
- [x] **T1.1.1**: done one
- [x] **T1.1.2**: done two
- [ ] **T1.2.1**: pending
## Parallel Execution Map
m
## Acceptance Criteria
a
`;

async function setup(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-detail-'));
  const dir = path.join(root, '.viper/001-add-streaming');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    path.join(dir, 'vision.md'),
    FM('vision', '001-add-streaming', 'complete'),
  );
  await fs.writeFile(
    path.join(dir, 'plan.md'),
    FM('plan', '001-add-streaming', 'in-progress') + PLAN_BODY,
  );
  return root;
}

describe('findIdea', () => {
  it('matches full dirName', async () => {
    const root = await setup();
    const result = await findIdea(root, '001-add-streaming');
    expect(result?.dirName).toBe('001-add-streaming');
  });

  it('matches by number with leading zeros', async () => {
    const root = await setup();
    expect((await findIdea(root, '001'))?.dirName).toBe('001-add-streaming');
    expect((await findIdea(root, '1'))?.dirName).toBe('001-add-streaming');
  });

  it('matches by slug', async () => {
    const root = await setup();
    expect((await findIdea(root, 'add-streaming'))?.dirName).toBe(
      '001-add-streaming',
    );
  });

  it('returns null for no match', async () => {
    const root = await setup();
    expect(await findIdea(root, 'unknown')).toBeNull();
  });
});

describe('getIdeaDetail', () => {
  it('returns per-phase detail with task counts', async () => {
    const root = await setup();
    const detail = await getIdeaDetail(root, '001-add-streaming');
    expect(detail.number).toBe('001');
    expect(detail.slug).toBe('add-streaming');
    expect(detail.currentPhase).toBe('plan');
    expect(detail.phases.vision.exists).toBe(true);
    expect(detail.phases.vision.status).toBe('complete');
    expect(detail.phases.plan.exists).toBe(true);
    expect(detail.phases.plan.taskTotal).toBe(3);
    expect(detail.phases.plan.taskDone).toBe(2);
    expect(detail.phases.investigation.exists).toBe(false);
  });

  it('counts deviations and notes from events', async () => {
    const root = await setup();
    await appendEvent({
      root,
      dirName: '001-add-streaming',
      event: {
        ts: '2026-05-17T10:00:00Z',
        agent: 1,
        event: 'deviation',
        task_id: 'T1.1.1',
        note: 'renamed',
      },
    });
    await appendEvent({
      root,
      dirName: '001-add-streaming',
      event: {
        ts: '2026-05-17T10:01:00Z',
        agent: 1,
        event: 'note',
        body: 'fyi',
      },
    });
    const detail = await getIdeaDetail(root, '001-add-streaming');
    expect(detail.deviationCount).toBe(1);
    expect(detail.noteCount).toBe(1);
  });

  it('throws when idea not found', async () => {
    const root = await setup();
    await expect(getIdeaDetail(root, '999-nope')).rejects.toThrow();
  });

  it('reads task progress from execution status when present', async () => {
    const root = await setup();
    const dir = path.join(root, '.viper/001-add-streaming');
    const execBody = `
## Status
- [x] **T1.1.1**: done one — agent:1
- [x] **T1.1.2**: done two — agent:1
- [~] **T1.2.1**: in flight — agent:1
- [ ] **T1.2.2**: pending — agent:1
## Change Log
_No tasks completed yet._
## Plan Deviations
_None._
## Notes
_None._
`;
    await fs.writeFile(
      path.join(dir, 'execution.md'),
      FM('execution', '001-add-streaming', 'in-progress') + execBody,
    );
    const detail = await getIdeaDetail(root, '001-add-streaming');
    expect(detail.phases.plan.taskDone).toBe(2);
    expect(detail.phases.execution.taskTotal).toBe(4);
    expect(detail.phases.execution.taskDone).toBe(2);
    expect(taskProgressPhase(detail)).toBe('execution');
  });

  it('prefers plan for progress when execution has no status tasks', async () => {
    const root = await setup();
    const detail = await getIdeaDetail(root, '001-add-streaming');
    expect(taskProgressPhase(detail)).toBe('plan');
  });
});
