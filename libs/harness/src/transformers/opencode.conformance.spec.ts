import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { AGENT_IDS, SKILL_IDS } from '../test-helpers/manifest-ids';
import { applyTargetWrites } from '../apply-writes';
import { loadViperBundleForTests as loadViperBundle } from '../test-helpers/load-bundle-for-tests';
import { opencodeTransformer, vhfMcpToOpencodeFragment } from './opencode';

const GOLDEN_ROOT = path.join(__dirname, '__golden__', 'opencode');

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
  writes: ReturnType<typeof opencodeTransformer>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const w of writes) {
    map.set(w.relativePath, w.content);
  }
  return map;
}

describe('opencodeTransformer conformance', () => {
  it('matches golden OpenCode tree for default bundle (skills, agents, mcp)', async () => {
    const bundle = await loadViperBundle();
    const writes = opencodeTransformer(bundle, {
      root: '/tmp',
      target: 'opencode',
      force: false,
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
    const writes = opencodeTransformer(bundle, {
      root: '/tmp',
      target: 'opencode',
      force: false,
    });
    const paths = writes.map((w) => w.relativePath).sort();

    for (const id of SKILL_IDS) {
      expect(paths).toContain(`.opencode/skills/${id}/SKILL.md`);
    }
    for (const id of AGENT_IDS) {
      expect(paths).toContain(`.opencode/agents/${id}.md`);
    }
    expect(paths).toContain('opencode.json');
  });

  it('maps VHF viper MCP to OpenCode local command array', () => {
    const fragment = vhfMcpToOpencodeFragment(
      JSON.stringify({
        mcpServers: {
          viper: { command: 'viper-mcp', args: [] },
        },
      }),
    );
    const parsed = JSON.parse(fragment) as {
      mcp: { viper: { type: string; command: string[]; enabled: boolean } };
    };
    expect(parsed.mcp.viper).toEqual({
      type: 'local',
      command: ['viper-mcp'],
      enabled: true,
    });
  });

  it('merges viper MCP into existing opencode.json without clobbering other servers', async () => {
    const root = await fs.mkdtemp(
      path.join(os.tmpdir(), 'viper-opencode-mcp-'),
    );
    const existing = {
      model: 'test-model',
      mcp: {
        other: { type: 'local', command: ['other-mcp'], enabled: true },
      },
    };
    await fs.writeFile(
      path.join(root, 'opencode.json'),
      JSON.stringify(existing, null, 2) + '\n',
      'utf8',
    );

    const bundle = await loadViperBundle({ includeHooks: false });
    const mcpWrite = opencodeTransformer(bundle, {
      root,
      target: 'opencode',
      force: false,
    }).find((w) => w.relativePath === 'opencode.json');
    expect(mcpWrite?.merge).toBe('mcp-opencode');

    const applied = await applyTargetWrites(root, [mcpWrite!], false);
    expect(applied.warnings).toEqual([]);

    const merged = JSON.parse(
      await fs.readFile(path.join(root, 'opencode.json'), 'utf8'),
    ) as {
      model: string;
      mcp: Record<string, { command: string[] }>;
    };
    expect(merged.model).toBe('test-model');
    expect(merged.mcp.other.command).toEqual(['other-mcp']);
    expect(merged.mcp.viper.command).toEqual([
      'npx',
      '-y',
      '@viper-ai/mcp',
      'viper-mcp',
    ]);
  });
});
