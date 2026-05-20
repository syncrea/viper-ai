import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { VIPERRC_FILENAME } from '@viper-ai/harness';
import { installViper } from './install';
import { uninstallViper } from './uninstall';

async function mkTmp(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-uninstall-'));
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

describe('uninstallViper', () => {
  it('removes skills, agents, mcp viper entry, gitignore line, keeps docs by default', async () => {
    const root = await mkTmp();
    await installViper({ root, withHooks: true });
    await uninstallViper({ root });

    expect(await exists(path.join(root, '.claude/skills/viper-1-vision'))).toBe(
      false,
    );
    expect(
      await exists(path.join(root, '.claude/agents/viper-ideator.md')),
    ).toBe(false);
    const mcp = JSON.parse(
      await fs.readFile(path.join(root, '.mcp.json'), 'utf8').catch(() => '{}'),
    );
    if ('mcpServers' in mcp) expect(mcp.mcpServers.viper).toBeUndefined();
    const gi = await fs.readFile(path.join(root, '.gitignore'), 'utf8');
    expect(gi).not.toContain('.viper/**/.viper-runtime/');
    // .viper kept by default
    expect(await exists(path.join(root, '.viper'))).toBe(true);
  });

  it('preserves other mcp servers when removing viper', async () => {
    const root = await mkTmp();
    await fs.writeFile(
      path.join(root, '.mcp.json'),
      JSON.stringify({
        mcpServers: { other: { command: 'foo' }, viper: { command: 'npx' } },
      }),
      'utf8',
    );
    await uninstallViper({ root });
    const mcp = JSON.parse(
      await fs.readFile(path.join(root, '.mcp.json'), 'utf8'),
    );
    expect(mcp.mcpServers.other.command).toBe('foo');
    expect(mcp.mcpServers.viper).toBeUndefined();
  });

  it('removes the .mcp.json file when only viper was in it', async () => {
    const root = await mkTmp();
    await installViper({ root });
    await uninstallViper({ root });
    expect(await exists(path.join(root, '.mcp.json'))).toBe(false);
  });

  it('removes the validate hook from settings.local.json but preserves other hooks', async () => {
    const root = await mkTmp();
    await fs.mkdir(path.join(root, '.claude'), { recursive: true });
    await fs.writeFile(
      path.join(root, '.claude/settings.local.json'),
      JSON.stringify({
        hooks: {
          PostToolUse: [
            {
              matcher: 'Bash',
              hooks: [{ type: 'command', command: 'echo bash' }],
            },
          ],
        },
      }),
      'utf8',
    );
    await installViper({ root, withHooks: true });
    await uninstallViper({ root });
    const settings = JSON.parse(
      await fs.readFile(path.join(root, '.claude/settings.local.json'), 'utf8'),
    );
    expect(settings.hooks.PostToolUse).toHaveLength(1);
    expect(settings.hooks.PostToolUse[0].matcher).toBe('Bash');
  });

  it('deletes .viper when keepDocs is false', async () => {
    const root = await mkTmp();
    await installViper({ root });
    await uninstallViper({ root, keepDocs: false });
    expect(await exists(path.join(root, '.viper'))).toBe(false);
  });

  it('uninstalls from .viperrc.json manifest when present', async () => {
    const root = await mkTmp();
    await installViper({ root, targets: ['claude-code'], withHooks: true });
    expect(await exists(path.join(root, VIPERRC_FILENAME))).toBe(true);
    await uninstallViper({ root });

    expect(await exists(path.join(root, '.claude/skills/viper'))).toBe(false);
    expect(await exists(path.join(root, VIPERRC_FILENAME))).toBe(false);
    const gi = await fs.readFile(path.join(root, '.gitignore'), 'utf8');
    expect(gi).not.toContain('.viper/**/.viper-runtime/');
    expect(await exists(path.join(root, '.viper'))).toBe(true);
  });

  it('legacy uninstall sweeps all skill ids when manifest is absent', async () => {
    const root = await mkTmp();
    await installViper({ root });
    expect(await exists(path.join(root, VIPERRC_FILENAME))).toBe(false);
    await uninstallViper({ root });
    expect(await exists(path.join(root, '.claude/skills/viper-1-vision'))).toBe(
      false,
    );
  });
});
