import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { installViper } from './install';

async function mkTmp(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-install-'));
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

describe('installViper', () => {
  it('writes skills, agents, mcp config, state, and gitignore in a clean repo', async () => {
    const root = await mkTmp();
    const result = await installViper({ root });

    expect(await exists(path.join(root, '.claude/skills/viper/SKILL.md'))).toBe(
      true,
    );
    expect(
      await exists(path.join(root, '.claude/skills/viper-1-vision/SKILL.md')),
    ).toBe(true);
    expect(
      await exists(path.join(root, '.claude/agents/viper-ideator.md')),
    ).toBe(true);
    expect(await exists(path.join(root, '.mcp.json'))).toBe(true);
    expect(await exists(path.join(root, '.viper/.gitignore'))).toBe(true);
    expect(await exists(path.join(root, '.viper/.viper-state.json'))).toBe(
      true,
    );
    expect(result.warnings).toEqual([]);

    const mcp = JSON.parse(
      await fs.readFile(path.join(root, '.mcp.json'), 'utf8'),
    );
    expect(mcp.mcpServers.viper).toEqual({
      command: 'npx',
      args: ['-y', '@viper-ai/mcp', 'viper-mcp'],
    });
  });

  it('preserves existing keys in .mcp.json and adds viper', async () => {
    const root = await mkTmp();
    await fs.writeFile(
      path.join(root, '.mcp.json'),
      JSON.stringify({ mcpServers: { other: { command: 'foo' } } }),
      'utf8',
    );
    await installViper({ root });
    const mcp = JSON.parse(
      await fs.readFile(path.join(root, '.mcp.json'), 'utf8'),
    );
    expect(mcp.mcpServers.other.command).toBe('foo');
    expect(mcp.mcpServers.viper).toBeDefined();
  });

  it('refuses to overwrite a different viper entry without --force', async () => {
    const root = await mkTmp();
    await fs.writeFile(
      path.join(root, '.mcp.json'),
      JSON.stringify({
        mcpServers: { viper: { command: 'custom-viper' } },
      }),
      'utf8',
    );
    const result = await installViper({ root });
    expect(result.warnings.some((w) => w.includes('viper'))).toBe(true);
    const mcp = JSON.parse(
      await fs.readFile(path.join(root, '.mcp.json'), 'utf8'),
    );
    expect(mcp.mcpServers.viper.command).toBe('custom-viper');
  });

  it('overwrites a different viper entry when force=true', async () => {
    const root = await mkTmp();
    await fs.writeFile(
      path.join(root, '.mcp.json'),
      JSON.stringify({ mcpServers: { viper: { command: 'custom-viper' } } }),
      'utf8',
    );
    await installViper({ root, force: true });
    const mcp = JSON.parse(
      await fs.readFile(path.join(root, '.mcp.json'), 'utf8'),
    );
    expect(mcp.mcpServers.viper.command).toBe('npx');
    expect(mcp.mcpServers.viper.args).toEqual([
      '-y',
      '@viper-ai/mcp',
      'viper-mcp',
    ]);
  });

  it('appends to existing .gitignore without duplicating', async () => {
    const root = await mkTmp();
    await fs.writeFile(path.join(root, '.gitignore'), 'node_modules\n', 'utf8');
    await installViper({ root });
    let gi = await fs.readFile(path.join(root, '.gitignore'), 'utf8');
    expect(gi).toContain('node_modules');
    expect(gi).toContain('.viper/**/.viper-runtime/');
    // Idempotent: second install does not duplicate the line.
    await installViper({ root });
    gi = await fs.readFile(path.join(root, '.gitignore'), 'utf8');
    expect(gi.match(/\.viper\/\*\*\/\.viper-runtime\//g)?.length).toBe(1);
  });

  it('installs PostToolUse hook when --with-hooks', async () => {
    const root = await mkTmp();
    const result = await installViper({ root, withHooks: true });
    expect(await exists(path.join(root, '.claude/settings.local.json'))).toBe(
      true,
    );
    const settings = JSON.parse(
      await fs.readFile(path.join(root, '.claude/settings.local.json'), 'utf8'),
    );
    const cmd = settings.hooks.PostToolUse[0].hooks[0].command as string;
    expect(cmd).toMatch(/\|\| true$/);
    expect(result.warnings).toEqual([]);
  });

  it('strict-hooks replaces `|| true` with `; exit $?`', async () => {
    const root = await mkTmp();
    await installViper({ root, withHooks: true, strictHooks: true });
    const settings = JSON.parse(
      await fs.readFile(path.join(root, '.claude/settings.local.json'), 'utf8'),
    );
    const cmd = settings.hooks.PostToolUse[0].hooks[0].command as string;
    expect(cmd).toMatch(/; exit \$\?$/);
    expect(cmd).not.toMatch(/\|\| true/);
  });

  it('merges hook into existing settings.local.json', async () => {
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
    const settings = JSON.parse(
      await fs.readFile(path.join(root, '.claude/settings.local.json'), 'utf8'),
    );
    expect(settings.hooks.PostToolUse).toHaveLength(2);
  });

  it('skips existing skill files by default', async () => {
    const root = await mkTmp();
    const target = path.join(root, '.claude/skills/viper-1-vision/SKILL.md');
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, 'my custom skill', 'utf8');
    const result = await installViper({ root });
    expect(await fs.readFile(target, 'utf8')).toBe('my custom skill');
    expect(result.skipped).toContain(target);
  });

  it('force=true overwrites existing skill files', async () => {
    const root = await mkTmp();
    const target = path.join(root, '.claude/skills/viper-1-vision/SKILL.md');
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, 'stale content', 'utf8');
    const result = await installViper({ root, force: true });
    const after = await fs.readFile(target, 'utf8');
    expect(after).not.toBe('stale content');
    expect(after).toMatch(/^---\nname: viper-1-vision/);
    expect(result.merged).toContain(target);
  });

  it('respects --skills filter', async () => {
    const root = await mkTmp();
    await installViper({ root, skills: ['viper-1-vision'] });
    expect(
      await exists(path.join(root, '.claude/skills/viper-1-vision/SKILL.md')),
    ).toBe(true);
    expect(
      await exists(path.join(root, '.claude/skills/viper-3-plan/SKILL.md')),
    ).toBe(false);
  });
});
