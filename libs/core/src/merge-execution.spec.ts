import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { appendEvent } from './events';
import { mergeIntoExecutionMd } from './merge-execution';
import { phaseFile } from './paths';

const PLAN_DOC = `---
viper:
  schema: 1
  phase: plan
  idea: 001-test
  status: in-progress
  created: 2026-05-17T10:30:00Z
  updated: 2026-05-17T11:45:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---

## Scope
S

## Strategy
S

## Backwards Compatibility & Migration
N/A

## Feature Flags / Isolation
None

## Features

### Feature F1: Frontmatter validator

#### Story F1.1: Schema
- [ ] **T1.1.1**: first — agent:1
- [ ] **T1.1.2**: second — agent:1 depends:T1.1.1

### Feature F2: Hook integration

#### Story F2.1: Wire it up
- [ ] **T2.1.1**: third — agent:2

## Parallel Execution Map
m

## Acceptance Criteria
a
`;

async function setupIdea(): Promise<{ root: string; dirName: string }> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-merge-'));
  const dirName = '001-test';
  const dir = path.join(root, '.viper', dirName);
  await fs.mkdir(path.join(dir, '.viper-runtime'), { recursive: true });
  await fs.writeFile(phaseFile(root, dirName, 'plan'), PLAN_DOC);
  return { root, dirName };
}

describe('mergeIntoExecutionMd', () => {
  it('renders Status with task tree and event-derived completion', async () => {
    const { root, dirName } = await setupIdea();
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:00:00Z',
        agent: 1,
        event: 'task_done',
        task_id: 'T1.1.1',
        summary: 'ok',
      },
    });
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:05:00Z',
        agent: 1,
        event: 'task_start',
        task_id: 'T1.1.2',
      },
    });
    const result = await mergeIntoExecutionMd({ root, dirName });
    const content = await fs.readFile(result.updated, 'utf8');
    expect(content).toMatch(/## Status[\s\S]*\[x\] \*\*T1\.1\.1\*\*/);
    expect(content).toMatch(/\[~\] \*\*T1\.1\.2\*\*/);
  });

  it('renders Plan Deviations from deviation events', async () => {
    const { root, dirName } = await setupIdea();
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:00:00Z',
        agent: 2,
        event: 'deviation',
        task_id: 'T1.1.1',
        note: 'renamed field',
      },
    });
    const result = await mergeIntoExecutionMd({ root, dirName });
    const content = await fs.readFile(result.updated, 'utf8');
    expect(content).toMatch(
      /## Plan Deviations[\s\S]*\*\*T1\.1\.1\*\*.*renamed field/,
    );
  });

  it('is idempotent', async () => {
    const { root, dirName } = await setupIdea();
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:00:00Z',
        agent: 1,
        event: 'task_done',
        task_id: 'T1.1.1',
        summary: 'ok',
      },
    });
    const r1 = await mergeIntoExecutionMd({ root, dirName });
    const a = await fs.readFile(r1.updated, 'utf8');
    const r2 = await mergeIntoExecutionMd({ root, dirName });
    const b = await fs.readFile(r2.updated, 'utf8');
    expect(b).toBe(a);
  });

  it('creates execution.md skeleton if missing', async () => {
    const { root, dirName } = await setupIdea();
    const execPath = phaseFile(root, dirName, 'execution');
    await fs.rm(execPath, { force: true });
    const result = await mergeIntoExecutionMd({ root, dirName });
    const content = await fs.readFile(result.updated, 'utf8');
    expect(content).toMatch(/## Status/);
    expect(content).toMatch(/## Change Log/);
    expect(content).toMatch(/## Plan Deviations/);
    expect(content).toMatch(/## Notes/);
  });

  it('renders Change Log grouped by Feature with files/verified/spike/deviation', async () => {
    const { root, dirName } = await setupIdea();
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:00:00Z',
        agent: 1,
        event: 'task_done',
        task_id: 'T1.1.1',
        summary: 'Added Zod schema',
        files: [
          { path: 'libs/schema/src/frontmatter.ts', change: 'created' },
          { path: 'libs/schema/src/index.ts', change: 'modified' },
        ],
        verified: ['tests', 'lint'],
        spike: '.viper/001-test/spikes/T1.1.1/',
      },
    });
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:05:00Z',
        agent: 2,
        event: 'task_done',
        task_id: 'T2.1.1',
        summary: 'Wired hook',
        files: [
          { path: 'libs/core/src/install.ts', change: 'modified' },
          { path: 'libs/core/src/old.ts', change: 'deleted' },
        ],
      },
    });
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:10:00Z',
        agent: 2,
        event: 'deviation',
        task_id: 'T2.1.1',
        note: 'plan said edit X but renamed prior task',
      },
    });
    const result = await mergeIntoExecutionMd({ root, dirName });
    const content = await fs.readFile(result.updated, 'utf8');

    // Feature headers (with titles parsed from plan)
    expect(content).toMatch(/### Feature 1 — Frontmatter validator/);
    expect(content).toMatch(/### Feature 2 — Hook integration/);

    // T1.1.1 entry: heading + files + verified + spike
    expect(content).toMatch(/#### T1\.1\.1 — Added Zod schema/);
    expect(content).toMatch(/\+ libs\/schema\/src\/frontmatter\.ts/);
    expect(content).toMatch(/~ libs\/schema\/src\/index\.ts/);
    expect(content).toMatch(/Verified: tests, lint/);
    expect(content).toMatch(/Spike: `\.viper\/001-test\/spikes\/T1\.1\.1\/`/);

    // T2.1.1 entry: deletion marker + per-task deviation surfaced inline
    expect(content).toMatch(/#### T2\.1\.1 — Wired hook/);
    expect(content).toMatch(/- libs\/core\/src\/old\.ts/);
    expect(content).toMatch(/Deviation: plan said edit X/);
  });

  it('Change Log shows placeholder when no tasks done', async () => {
    const { root, dirName } = await setupIdea();
    const result = await mergeIntoExecutionMd({ root, dirName });
    const content = await fs.readFile(result.updated, 'utf8');
    expect(content).toMatch(/## Change Log[\s\S]*No tasks completed yet/);
  });
});
