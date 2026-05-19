import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { ensurePhaseDoc } from './ensure-phase';

async function setupIdea(
  withVision: boolean,
): Promise<{ root: string; dirName: string }> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-ensure-'));
  const dirName = '001-test';
  const ideaPath = path.join(root, '.viper', dirName);
  await fs.mkdir(ideaPath, { recursive: true });
  if (withVision) {
    await fs.writeFile(
      path.join(ideaPath, 'vision.md'),
      `---
viper:
  schema: 1
  phase: vision
  idea: 001-test
  status: complete
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---
`,
    );
  }
  return { root, dirName };
}

describe('ensurePhaseDoc', () => {
  it('creates investigation without vision upstream when vision is absent', async () => {
    const { root, dirName } = await setupIdea(false);
    const result = await ensurePhaseDoc({
      root,
      dirName,
      phase: 'investigation',
    });
    expect(result.ok).toBe(true);
    expect(result.created).toBe(true);
    const content = await fs.readFile(result.path, 'utf8');
    expect(content).toMatch(/phase: investigation/);
    expect(content).toMatch(/upstream: \[\]/);
  });

  it('links vision when it exists on disk', async () => {
    const { root, dirName } = await setupIdea(true);
    const result = await ensurePhaseDoc({
      root,
      dirName,
      phase: 'investigation',
    });
    expect(result.created).toBe(true);
    const content = await fs.readFile(result.path, 'utf8');
    expect(content).toContain('.viper/001-test/vision.md');
  });

  it('is a no-op when the phase file already exists', async () => {
    const { root, dirName } = await setupIdea(false);
    const invPath = path.join(root, '.viper', dirName, 'investigation.md');
    await fs.writeFile(invPath, '# existing\n');
    const result = await ensurePhaseDoc({
      root,
      dirName,
      phase: 'investigation',
    });
    expect(result.created).toBe(false);
    expect(await fs.readFile(invPath, 'utf8')).toBe('# existing\n');
  });
});
