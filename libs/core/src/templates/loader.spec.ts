import { applyPlaceholders, loadTemplate, readTemplate } from './loader';
import { TEMPLATES } from './manifest';

describe('applyPlaceholders', () => {
  it('substitutes known keys', () => {
    expect(applyPlaceholders('hi {{name}}', { name: 'gion' })).toBe('hi gion');
  });
  it('leaves unknown keys untouched', () => {
    expect(applyPlaceholders('hi {{name}}', {})).toBe('hi {{name}}');
  });
  it('handles multiple substitutions', () => {
    expect(applyPlaceholders('{{a}} and {{b}}', { a: '1', b: '2' })).toBe(
      '1 and 2',
    );
  });
});

describe('readTemplate', () => {
  it('reads each catalogued skill template', async () => {
    for (const rel of Object.values(TEMPLATES.skills)) {
      const content = await readTemplate(rel);
      expect(content).toMatch(/^---\nname:/);
    }
  });

  it('reads each phase template', async () => {
    for (const rel of Object.values(TEMPLATES.phases)) {
      const content = await readTemplate(rel);
      expect(content).toMatch(/viper:\s*\n\s+schema: 1/);
      expect(content).toContain('{{idea}}');
    }
  });

  it('reads the hooks settings template', async () => {
    const content = await readTemplate(TEMPLATES.hooks.settings);
    expect(content).toMatch(/PostToolUse/);
  });

  it('reads the mcp config template', async () => {
    const content = await readTemplate(TEMPLATES.mcp.config);
    expect(content).toMatch(/mcpServers/);
  });
});

describe('loadTemplate', () => {
  it('substitutes placeholders in a phase template', async () => {
    const content = await loadTemplate(TEMPLATES.phases.investigation, {
      idea: '001-test',
      created: '2026-05-17T10:00:00Z',
      updated: '2026-05-17T10:00:00Z',
      author: 'gion@syncrea.ch',
      upstream: '  upstream: []',
    });
    expect(content).toContain('001-test');
    expect(content).not.toContain('{{');
  });
});
