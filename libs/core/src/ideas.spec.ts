import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { listIdeaDirs, nextIdeaNumber, parseDirName, slugify } from './ideas';

async function mkTmp(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-test-'));
}

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('Add Streaming Support')).toBe('add-streaming-support');
  });
  it('strips punctuation', () => {
    expect(slugify('Hello, World!')).toBe('hello-world');
  });
  it('rejects empty input', () => {
    expect(() => slugify('!!!')).toThrow();
  });
  it('collapses runs of dashes', () => {
    expect(slugify('foo___bar/baz')).toBe('foo-bar-baz');
  });
});

describe('parseDirName', () => {
  it('parses valid idea dir', () => {
    expect(parseDirName('001-add-streaming')).toEqual({
      number: '001',
      slug: 'add-streaming',
    });
  });
  it('rejects malformed names', () => {
    expect(parseDirName('1-foo')).toBeNull();
    expect(parseDirName('001-Foo')).toBeNull();
    expect(parseDirName('001')).toBeNull();
  });
});

describe('listIdeaDirs / nextIdeaNumber', () => {
  it('returns empty for missing viper dir', async () => {
    const tmp = await mkTmp();
    expect(await listIdeaDirs(tmp)).toEqual([]);
    expect(await nextIdeaNumber(tmp)).toBe('001');
  });

  it('lists and sorts ideas', async () => {
    const tmp = await mkTmp();
    await fs.mkdir(path.join(tmp, '.viper/002-second'), {
      recursive: true,
    });
    await fs.mkdir(path.join(tmp, '.viper/001-first'), { recursive: true });
    await fs.mkdir(path.join(tmp, '.viper/.viper-runtime'), {
      recursive: true,
    });
    await fs.writeFile(path.join(tmp, '.viper/.viper-state.json'), '{}');
    const ideas = await listIdeaDirs(tmp);
    expect(ideas.map((i) => i.dirName)).toEqual(['001-first', '002-second']);
  });

  it('computes next number from max', async () => {
    const tmp = await mkTmp();
    await fs.mkdir(path.join(tmp, '.viper/001-a'), { recursive: true });
    await fs.mkdir(path.join(tmp, '.viper/007-b'), { recursive: true });
    expect(await nextIdeaNumber(tmp)).toBe('008');
  });
});
