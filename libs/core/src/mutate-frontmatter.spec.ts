import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { setPhaseStatus } from './mutate-frontmatter';

const VISION = `---
viper:
  schema: 1
  phase: vision
  idea: 001-test
  status: draft
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---

## Summary
S
`;

async function setup(): Promise<{ root: string; dirName: string }> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-mutate-'));
  const dirName = '001-test';
  await fs.mkdir(path.join(root, '.viper', dirName), { recursive: true });
  await fs.writeFile(path.join(root, '.viper', dirName, 'vision.md'), VISION);
  return { root, dirName };
}

describe('setPhaseStatus', () => {
  it('updates status and updated timestamp', async () => {
    const { root, dirName } = await setup();
    const result = await setPhaseStatus({
      root,
      dirName,
      phase: 'vision',
      status: 'complete',
    });
    expect(result.ok).toBe(true);
    expect(result.previousStatus).toBe('draft');
    const after = await fs.readFile(result.path, 'utf8');
    expect(after).toMatch(/status: complete/);
    expect(after).not.toMatch(/updated: 2026-05-17T10:00:00Z/);
  });

  it('returns ok false when file missing', async () => {
    const { root } = await setup();
    const result = await setPhaseStatus({
      root,
      dirName: '999-missing',
      phase: 'vision',
      status: 'complete',
    });
    expect(result.ok).toBe(false);
  });

  it('preserves other frontmatter fields', async () => {
    const { root, dirName } = await setup();
    await setPhaseStatus({
      root,
      dirName,
      phase: 'vision',
      status: 'in-progress',
    });
    const after = await fs.readFile(
      path.join(root, '.viper', dirName, 'vision.md'),
      'utf8',
    );
    expect(after).toMatch(/idea: 001-test/);
    expect(after).toMatch(/authors: \[gion@syncrea.ch\]/);
    expect(after).toMatch(/## Summary/);
  });
});
