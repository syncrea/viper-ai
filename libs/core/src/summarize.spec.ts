import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { summarizeIdeas } from './summarize';

const VALID = (phase: string, idea: string, status: string) => `---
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

async function mkRoot(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-summarize-'));
}

async function writePhase(
  root: string,
  dirName: string,
  phase: string,
  content: string,
): Promise<void> {
  const dir = path.join(root, '.viper', dirName);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${phase}.md`), content);
}

describe('summarizeIdeas', () => {
  it('returns empty array when no ideas', async () => {
    const root = await mkRoot();
    expect(await summarizeIdeas({ root })).toEqual([]);
  });

  it('summarizes a single idea with one phase', async () => {
    const root = await mkRoot();
    await writePhase(
      root,
      '001-a',
      'vision',
      VALID('vision', '001-a', 'draft'),
    );
    const result = await summarizeIdeas({ root });
    expect(result).toHaveLength(1);
    expect(result[0].number).toBe('001');
    expect(result[0].currentPhase).toBe('vision');
    expect(result[0].currentStatus).toBe('draft');
    expect(result[0].phases.vision?.status).toBe('draft');
  });

  it('picks the latest phase that exists as current', async () => {
    const root = await mkRoot();
    await writePhase(
      root,
      '001-a',
      'vision',
      VALID('vision', '001-a', 'complete'),
    );
    await writePhase(
      root,
      '001-a',
      'investigation',
      VALID('investigation', '001-a', 'in-progress'),
    );
    const result = await summarizeIdeas({ root });
    expect(result[0].currentPhase).toBe('investigation');
    expect(result[0].currentStatus).toBe('in-progress');
  });

  it('filters by current status', async () => {
    const root = await mkRoot();
    await writePhase(
      root,
      '001-a',
      'vision',
      VALID('vision', '001-a', 'draft'),
    );
    await writePhase(
      root,
      '002-b',
      'vision',
      VALID('vision', '002-b', 'complete'),
    );
    const drafts = await summarizeIdeas({ root, status: 'draft' });
    expect(drafts.map((i) => i.dirName)).toEqual(['001-a']);
    const complete = await summarizeIdeas({ root, status: 'complete' });
    expect(complete.map((i) => i.dirName)).toEqual(['002-b']);
  });
});
