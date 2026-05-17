import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { appendEvent, readEvents } from './events';
import { agentLog } from './paths';

async function mkIdea(): Promise<{ root: string; dirName: string }> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-test-'));
  const dirName = '001-test';
  await fs.mkdir(path.join(root, '.viper', dirName, '.viper-runtime'), {
    recursive: true,
  });
  return { root, dirName };
}

describe('events', () => {
  it('appends and reads back events', async () => {
    const { root, dirName } = await mkIdea();
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:00:00Z',
        agent: 1,
        event: 'task_start',
        task_id: 'T1.1.1',
      },
    });
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:05:00Z',
        agent: 1,
        event: 'task_done',
        task_id: 'T1.1.1',
        summary: 'done',
      },
    });
    const events = await readEvents({ root, dirName });
    expect(events).toHaveLength(2);
    expect(events[0].event).toBe('task_start');
    expect(events[1].event).toBe('task_done');
  });

  it('sorts events from multiple agent files by ts', async () => {
    const { root, dirName } = await mkIdea();
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:05:00Z',
        agent: 1,
        event: 'note',
        body: 'a1-late',
      },
    });
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:01:00Z',
        agent: 2,
        event: 'note',
        body: 'a2-early',
      },
    });
    const events = await readEvents({ root, dirName });
    expect(events.map((e) => (e.event === 'note' ? e.body : ''))).toEqual([
      'a2-early',
      'a1-late',
    ]);
  });

  it('returns [] when runtime dir missing', async () => {
    const { root } = await mkIdea();
    expect(await readEvents({ root, dirName: '999-missing' })).toEqual([]);
  });

  it('writes lines under PIPE_BUF safety budget', async () => {
    const { root, dirName } = await mkIdea();
    await appendEvent({
      root,
      dirName,
      event: {
        ts: '2026-05-17T10:00:00Z',
        agent: 1,
        event: 'note',
        body: 'x',
      },
    });
    const file = agentLog(root, dirName, 1);
    const stat = await fs.stat(file);
    expect(stat.size).toBeLessThan(4000);
  });
});
