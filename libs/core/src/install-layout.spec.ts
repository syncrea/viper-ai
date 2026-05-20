import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { AGENT_IDS, SKILL_IDS } from '@viper-ai/templates';
import { installViper } from './install';

const LAYOUT_PATHS = [
  ...SKILL_IDS.map((id) => `.claude/skills/${id}/SKILL.md`),
  ...AGENT_IDS.map((id) => `.claude/agents/${id}.md`),
  '.mcp.json',
  '.viper/.gitignore',
] as const;

async function mkTmp(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-layout-'));
}

async function readTree(
  root: string,
  relPaths: readonly string[],
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const rel of relPaths) {
    out[rel] = await fs.readFile(path.join(root, rel), 'utf8');
  }
  return out;
}

describe('installViper default layout (non-interactive parity)', () => {
  it('produces the same Claude skill/agent/mcp/state tree as before harness delegation', async () => {
    const root = await mkTmp();
    await installViper({ root });
    const layout = await readTree(root, LAYOUT_PATHS);

    for (const id of SKILL_IDS) {
      const rel = `.claude/skills/${id}/SKILL.md`;
      expect(layout[rel]).toMatch(new RegExp(`^---\\nname: ${id}`));
    }
    for (const id of AGENT_IDS) {
      const rel = `.claude/agents/${id}.md`;
      expect(layout[rel].length).toBeGreaterThan(0);
    }

    const mcp = JSON.parse(layout['.mcp.json']);
    expect(mcp.mcpServers.viper.command).toBe('npx');
    expect(mcp.mcpServers.viper.args).toEqual([
      '-y',
      '@viper-ai/mcp',
      'viper-mcp',
    ]);
    expect(layout['.viper/.gitignore']).toContain('.viper-runtime/');
    expect(
      await fs.readFile(path.join(root, '.viper/.viper-state.json'), 'utf8'),
    ).toMatch(/"lastWrittenAt":/);
  });

  it('is stable across two identical default installs', async () => {
    const a = await mkTmp();
    const b = await mkTmp();
    await installViper({ root: a });
    await installViper({ root: b });
    const layoutA = await readTree(a, LAYOUT_PATHS);
    const layoutB = await readTree(b, LAYOUT_PATHS);
    expect(layoutB).toEqual(layoutA);
  });
});
