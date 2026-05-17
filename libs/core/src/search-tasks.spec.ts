import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { searchTasks } from './search-tasks';

const PLAN = (idea: string) => `---
viper:
  schema: 1
  phase: plan
  idea: ${idea}
  status: in-progress
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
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
- [ ] **T1.1.1**: add streaming support — agent:1
- [x] **T1.1.2**: write tests — agent:1 depends:T1.1.1
- [ ] **T2.1.1**: docs — agent:2
## Parallel Execution Map
m
## Acceptance Criteria
a
`;

async function setup(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-search-'));
  for (const dir of ['001-stream', '002-docs']) {
    const d = path.join(root, '.viper', dir);
    await fs.mkdir(d, { recursive: true });
    await fs.writeFile(path.join(d, 'plan.md'), PLAN(dir));
  }
  return root;
}

describe('searchTasks', () => {
  it('returns all tasks across all ideas when no filter', async () => {
    const root = await setup();
    const results = await searchTasks({ root });
    expect(results).toHaveLength(6);
  });

  it('filters by idea', async () => {
    const root = await setup();
    const results = await searchTasks({ root, idea: '001-stream' });
    expect(results).toHaveLength(3);
    expect(results.every((r) => r.idea === '001-stream')).toBe(true);
  });

  it('filters by query (title substring)', async () => {
    const root = await setup();
    const results = await searchTasks({ root, query: 'stream' });
    expect(
      results.every((r) => r.task.title.toLowerCase().includes('stream')),
    ).toBe(true);
  });

  it('filters by agent', async () => {
    const root = await setup();
    const results = await searchTasks({ root, agent: 2 });
    expect(results).toHaveLength(2);
  });

  it('filters by dependsOn', async () => {
    const root = await setup();
    const results = await searchTasks({ root, dependsOn: 'T1.1.1' });
    expect(results.every((r) => r.task.id === 'T1.1.2')).toBe(true);
  });

  it('filters by status=done', async () => {
    const root = await setup();
    const results = await searchTasks({ root, status: 'done' });
    expect(results.every((r) => r.task.done)).toBe(true);
  });

  it('filters by status=todo', async () => {
    const root = await setup();
    const results = await searchTasks({ root, status: 'todo' });
    expect(results.every((r) => !r.task.done)).toBe(true);
  });
});
