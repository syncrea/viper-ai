import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import {
  ClaudeHookBundleSchema,
  parseSkillMarkdown,
  parseSubagentMarkdown,
  VhfHookSchema,
  VhfMcpSchema,
} from './index';

const FIXTURES = path.join(__dirname, '__fixtures__');

async function readFixture(name: string): Promise<string> {
  return fs.readFile(path.join(FIXTURES, name), 'utf8');
}

describe('skill schema', () => {
  it('accepts agentskills.io-aligned VIPER skill', async () => {
    const content = await readFixture('valid-skill.md');
    const result = parseSkillMarkdown(content, { path: 'valid-skill.md' });
    expect(result.ok).toBe(true);
    expect(result.data?.frontmatter.name).toBe('viper');
    expect(result.data?.body).toContain('five-phase');
  });

  it('rejects missing frontmatter', () => {
    const result = parseSkillMarkdown('# no frontmatter\n', {
      path: 'bad.md',
    });
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toContain('frontmatter');
  });

  it('rejects invalid skill name', async () => {
    const content = await readFixture('invalid-skill-name.md');
    const result = parseSkillMarkdown(content);
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/name/);
  });

  it('rejects empty description', async () => {
    const content = await readFixture('invalid-skill-description.md');
    const result = parseSkillMarkdown(content);
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/description/);
  });
});

describe('subagent schema', () => {
  it('accepts VIPER subagent frontmatter and body', async () => {
    const content = await readFixture('valid-subagent.md');
    const result = parseSubagentMarkdown(content);
    expect(result.ok).toBe(true);
    expect(result.data?.frontmatter.name).toBe('viper-executor');
    expect(result.data?.body.length).toBeGreaterThan(0);
  });

  it('rejects empty body', async () => {
    const content = await readFixture('invalid-subagent-empty-body.md');
    const result = parseSubagentMarkdown(content);
    expect(result.ok).toBe(false);
  });
});

describe('hook schema', () => {
  it('accepts canonical VHF hook', async () => {
    const raw = await readFixture('valid-vhf-hook.json');
    const parsed = VhfHookSchema.safeParse(JSON.parse(raw));
    expect(parsed.success).toBe(true);
  });

  it('accepts Claude hook bundle shape', async () => {
    const raw = await readFixture('valid-claude-hooks.json');
    const parsed = ClaudeHookBundleSchema.safeParse(JSON.parse(raw));
    expect(parsed.success).toBe(true);
  });

  it('rejects command handler without command', () => {
    const parsed = VhfHookSchema.safeParse({
      event: 'postToolUse',
      type: 'command',
    });
    expect(parsed.success).toBe(false);
  });
});

describe('mcp schema', () => {
  it('accepts viper MCP template', async () => {
    const raw = await readFixture('valid-mcp.json');
    const parsed = VhfMcpSchema.safeParse(JSON.parse(raw));
    expect(parsed.success).toBe(true);
    expect(parsed.data?.mcpServers.viper.command).toBe('viper-mcp');
  });

  it('rejects empty mcpServers', () => {
    const parsed = VhfMcpSchema.safeParse({ mcpServers: {} });
    expect(parsed.success).toBe(false);
  });

  it('rejects server with neither command nor url', () => {
    const parsed = VhfMcpSchema.safeParse({
      mcpServers: { bad: { args: [] } },
    });
    expect(parsed.success).toBe(false);
  });
});
