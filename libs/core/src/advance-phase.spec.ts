import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { advancePhase } from './advance-phase';

const VISION = (status: string) => `---
viper:
  schema: 1
  phase: vision
  idea: 001-test
  status: ${status}
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---
`;

async function setup(
  status = 'complete',
): Promise<{ root: string; dirName: string }> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-advance-'));
  const dirName = '001-test';
  await fs.mkdir(path.join(root, '.viper', dirName), { recursive: true });
  await fs.writeFile(
    path.join(root, '.viper', dirName, 'vision.md'),
    VISION(status),
  );
  return { root, dirName };
}

describe('advancePhase', () => {
  it('creates the next phase doc when from is complete', async () => {
    const { root, dirName } = await setup('complete');
    const result = await advancePhase({
      root,
      dirName,
      from: 'vision',
      to: 'investigation',
    });
    expect(result.ok).toBe(true);
    expect(result.created).toBe(true);
    const inv = await fs.readFile(
      path.join(root, '.viper', dirName, 'investigation.md'),
      'utf8',
    );
    expect(inv).toMatch(/phase: investigation/);
    expect(inv).toMatch(/idea: 001-test/);
    expect(inv).toMatch(/upstream:\n {4}- \.viper\/001-test\/vision\.md/);
  });

  it('refuses to advance when from is not complete', async () => {
    const { root, dirName } = await setup('draft');
    const result = await advancePhase({
      root,
      dirName,
      from: 'vision',
      to: 'investigation',
    });
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toMatch(/complete/);
  });

  it('refuses non-adjacent phase jumps', async () => {
    const { root, dirName } = await setup('complete');
    const result = await advancePhase({
      root,
      dirName,
      from: 'vision',
      to: 'plan',
    });
    expect(result.ok).toBe(false);
  });

  it('is a no-op when target phase already exists', async () => {
    const { root, dirName } = await setup('complete');
    const investigationPath = path.join(
      root,
      '.viper',
      dirName,
      'investigation.md',
    );
    await fs.writeFile(investigationPath, '# already here\n');
    const result = await advancePhase({
      root,
      dirName,
      from: 'vision',
      to: 'investigation',
    });
    expect(result.ok).toBe(true);
    expect(result.created).toBe(false);
    expect(await fs.readFile(investigationPath, 'utf8')).toBe(
      '# already here\n',
    );
  });
});
