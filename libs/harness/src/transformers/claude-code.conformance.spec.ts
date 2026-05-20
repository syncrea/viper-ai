import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { AGENT_IDS, SKILL_IDS } from '../test-helpers/manifest-ids';
import { loadViperBundleForTests as loadViperBundle } from '../test-helpers/load-bundle-for-tests';
import { claudeCodeTransformer } from './claude-code';

const GOLDEN_ROOT = path.join(__dirname, '__golden__', 'claude-code');

async function readGoldenTree(): Promise<Map<string, string>> {
  const files = new Map<string, string>();

  async function walk(dir: string, prefix: string): Promise<void> {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full, rel);
      } else {
        files.set(rel, await fs.readFile(full, 'utf8'));
      }
    }
  }

  await walk(GOLDEN_ROOT, '');
  return files;
}

function writesToMap(
  writes: ReturnType<typeof claudeCodeTransformer>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const w of writes) {
    map.set(w.relativePath, w.content);
  }
  return map;
}

describe('claudeCodeTransformer conformance', () => {
  it('matches golden Claude tree for default bundle (skills, agents, mcp, hooks)', async () => {
    const bundle = await loadViperBundle({ includeHooks: true });
    const writes = claudeCodeTransformer(bundle, {
      root: '/tmp',
      target: 'claude-code',
      force: false,
      withHooks: true,
    });
    const actual = writesToMap(writes);
    const golden = await readGoldenTree();

    expect([...actual.keys()].sort()).toEqual([...golden.keys()].sort());

    for (const [rel, expected] of golden) {
      expect(actual.get(rel)).toBe(expected);
    }
  });

  it('emits expected skill and agent paths for full manifest IDs', async () => {
    const bundle = await loadViperBundle();
    const writes = claudeCodeTransformer(bundle, {
      root: '/tmp',
      target: 'claude-code',
      force: false,
    });
    const paths = writes.map((w) => w.relativePath).sort();

    for (const id of SKILL_IDS) {
      expect(paths).toContain(`.claude/skills/${id}/SKILL.md`);
    }
    for (const id of AGENT_IDS) {
      expect(paths).toContain(`.claude/agents/${id}.md`);
    }
    expect(paths).toContain('.mcp.json');
    expect(paths).not.toContain('.claude/settings.local.json');
  });
});
