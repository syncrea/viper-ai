import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  agentsCompatSkillWrites,
  applyTargetWrites,
  claudeCodeTransformer,
  VIPERRC_FILENAME,
  ViperRcSchema,
} from '@viper-ai/harness';
import { loadViperBundle, SKILL_IDS } from './templates';
import { installViper } from './install';

async function mkTmp(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-install-targets-'));
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

describe('installViper --targets', () => {
  it('does not write .viperrc.json on default install', async () => {
    const root = await mkTmp();
    await installViper({ root });
    expect(await exists(path.join(root, VIPERRC_FILENAME))).toBe(false);
  });

  it('writes .viperrc.json when targets are explicit', async () => {
    const root = await mkTmp();
    await installViper({ root, targets: ['claude-code'] });
    const raw = JSON.parse(
      await fs.readFile(path.join(root, VIPERRC_FILENAME), 'utf8'),
    );
    const manifest = ViperRcSchema.parse(raw);
    expect(manifest.targets).toEqual(['claude-code']);
    expect(manifest.artifacts.length).toBeGreaterThan(0);
  });

  it('installs Cursor paths when --targets cursor', async () => {
    const root = await mkTmp();
    await installViper({ root, targets: ['cursor'] });
    expect(await exists(path.join(root, '.cursor/skills/viper/SKILL.md'))).toBe(
      true,
    );
    expect(
      await exists(path.join(root, '.cursor/agents/viper-executor.md')),
    ).toBe(true);
    expect(await exists(path.join(root, '.cursor/mcp.json'))).toBe(true);
    const manifest = ViperRcSchema.parse(
      JSON.parse(await fs.readFile(path.join(root, VIPERRC_FILENAME), 'utf8')),
    );
    expect(manifest.targets).toEqual(['cursor']);
  });

  it('skips .cursor/skills when claude+cursor compat layer is used', async () => {
    const root = await mkTmp();
    await installViper({ root, targets: ['claude-code', 'cursor'] });
    expect(await exists(path.join(root, '.agents/skills/viper/SKILL.md'))).toBe(
      true,
    );
    expect(await exists(path.join(root, '.cursor/skills'))).toBe(false);
    expect(
      await exists(path.join(root, '.cursor/agents/viper-executor.md')),
    ).toBe(true);
  });

  it('omits .agents/skills when pi or opencode are in the target set', async () => {
    const root = await mkTmp();
    await installViper({
      root,
      targets: ['claude-code', 'cursor', 'opencode', 'pi'],
    });
    expect(await exists(path.join(root, '.agents/skills'))).toBe(false);
    expect(await exists(path.join(root, '.claude/skills/viper/SKILL.md'))).toBe(
      true,
    );
    expect(await exists(path.join(root, '.cursor/skills/viper/SKILL.md'))).toBe(
      true,
    );
    expect(
      await exists(path.join(root, '.opencode/skills/viper/SKILL.md')),
    ).toBe(true);
    expect(await exists(path.join(root, '.pi/skills/viper/SKILL.md'))).toBe(
      true,
    );
  });

  it('writes .agents/skills compat tree when compat writes run before claude', async () => {
    const root = await mkTmp();
    const bundle = await loadViperBundle({});
    await applyTargetWrites(root, agentsCompatSkillWrites(bundle), false);
    await applyTargetWrites(
      root,
      claudeCodeTransformer(bundle, {
        root,
        target: 'claude-code',
        force: false,
      }),
      false,
    );
    expect(await exists(path.join(root, '.agents/skills/viper/SKILL.md'))).toBe(
      true,
    );
    expect(await exists(path.join(root, '.claude/skills/viper/SKILL.md'))).toBe(
      true,
    );
  });

  it('does not emit .agents/skills on default install', async () => {
    const root = await mkTmp();
    await installViper({ root });
    for (const id of SKILL_IDS) {
      expect(
        await exists(path.join(root, '.claude/skills', id, 'SKILL.md')),
      ).toBe(true);
    }
    expect(await exists(path.join(root, '.agents/skills'))).toBe(false);
  });
});
