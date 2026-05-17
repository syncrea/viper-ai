import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { createIdea } from './create-idea';

async function mkTmp(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-test-'));
}

describe('createIdea', () => {
  it('creates an idea dir with files', async () => {
    const tmp = await mkTmp();
    const result = await createIdea({
      root: tmp,
      slug: 'add-streaming',
      files: { 'vision.md': '# v\n', 'plan.md': '# p\n' },
    });
    expect(result.number).toBe('001');
    expect(result.dirName).toBe('001-add-streaming');
    const visionRead = await fs.readFile(
      path.join(result.path, 'vision.md'),
      'utf8',
    );
    expect(visionRead).toBe('# v\n');
  });

  it('numbers sequentially', async () => {
    const tmp = await mkTmp();
    await createIdea({ root: tmp, slug: 'first', files: { 'a.md': 'a' } });
    const second = await createIdea({
      root: tmp,
      slug: 'second',
      files: { 'a.md': 'a' },
    });
    expect(second.number).toBe('002');
  });

  it('refuses duplicate slugs', async () => {
    const tmp = await mkTmp();
    await createIdea({ root: tmp, slug: 'foo', files: { 'a.md': 'a' } });
    await expect(
      createIdea({ root: tmp, slug: 'foo', files: { 'a.md': 'a' } }),
    ).rejects.toThrow(/already in use/);
  });

  it('cleans up staging on failure', async () => {
    const tmp = await mkTmp();
    await expect(
      createIdea({ root: tmp, slug: '!!!', files: { 'a.md': 'a' } }),
    ).rejects.toThrow();
    const dir = await fs.readdir(path.join(tmp, '.viper')).catch(() => []);
    expect(dir.filter((n) => n.startsWith('.tmp-'))).toEqual([]);
  });
});
