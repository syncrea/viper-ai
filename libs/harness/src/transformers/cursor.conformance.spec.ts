import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { AGENT_IDS, SKILL_IDS } from '../test-helpers/manifest-ids';
import { loadViperBundleForTests as loadViperBundle } from '../test-helpers/load-bundle-for-tests';
import { cursorTransformer } from './cursor';

const GOLDEN_ROOT = path.join(__dirname, '__golden__', 'cursor');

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
  writes: ReturnType<typeof cursorTransformer>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const w of writes) {
    map.set(w.relativePath, w.content);
  }
  return map;
}

describe('cursorTransformer conformance', () => {
  it('matches golden Cursor tree for default bundle (skills, agents, mcp, hooks)', async () => {
    const bundle = await loadViperBundle({ includeHooks: true });
    const writes = cursorTransformer(bundle, {
      root: '/tmp',
      target: 'cursor',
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
    const writes = cursorTransformer(bundle, {
      root: '/tmp',
      target: 'cursor',
      force: false,
    });
    const paths = writes.map((w) => w.relativePath).sort();

    for (const id of SKILL_IDS) {
      expect(paths).toContain(`.cursor/skills/${id}/SKILL.md`);
    }
    for (const id of AGENT_IDS) {
      expect(paths).toContain(`.cursor/agents/${id}.md`);
    }
    expect(paths).toContain('.cursor/mcp.json');
    expect(paths).not.toContain('.cursor/hooks.json');
  });

  it('skips skill paths when skipSkillEmit is set (compat layer)', async () => {
    const bundle = await loadViperBundle();
    const writes = cursorTransformer(bundle, {
      root: '/tmp',
      target: 'cursor',
      force: false,
      skipSkillEmit: true,
    });
    const paths = writes.map((w) => w.relativePath);

    expect(paths.some((p) => p.startsWith('.cursor/skills/'))).toBe(false);
    expect(paths.some((p) => p.startsWith('.cursor/agents/'))).toBe(true);
  });

  it('writes mcp to .cursor/mcp.json with mcpServers root key', async () => {
    const bundle = await loadViperBundle();
    const writes = cursorTransformer(bundle, {
      root: '/tmp',
      target: 'cursor',
      force: false,
    });
    const mcp = writes.find((w) => w.relativePath === '.cursor/mcp.json');
    expect(mcp).toBeDefined();
    expect(mcp?.merge).toBe('mcp-viper');
    const parsed = JSON.parse(mcp?.content ?? '{}') as {
      mcpServers?: { viper?: unknown };
    };
    expect(parsed.mcpServers?.viper).toBeDefined();
  });

  it('transforms validate hook to Cursor hooks.json v1 postToolUse', async () => {
    const bundle = await loadViperBundle({ includeHooks: true });
    const writes = cursorTransformer(bundle, {
      root: '/tmp',
      target: 'cursor',
      force: false,
      withHooks: true,
    });
    const hooks = writes.find((w) => w.relativePath === '.cursor/hooks.json');
    expect(hooks?.merge).toBe('cursor-post-tool-use');
    const parsed = JSON.parse(hooks?.content ?? '{}') as {
      version: number;
      hooks: { postToolUse?: Array<{ matcher?: string; command?: string }> };
    };
    expect(parsed.version).toBe(1);
    expect(parsed.hooks.postToolUse?.[0]?.matcher).toBe('Write');
    expect(parsed.hooks.postToolUse?.[0]?.command).toContain('jq');
    expect(parsed.hooks.postToolUse?.[0]?.command).not.toContain(
      'CLAUDE_TOOL_INPUT',
    );
  });
});
