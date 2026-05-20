import { AGENT_IDS, SKILL_IDS } from '@viper-ai/templates';
import { loadViperBundle } from './load-bundle';

describe('loadViperBundle', () => {
  it('loads all manifest skills and agents by default', async () => {
    const bundle = await loadViperBundle();
    const skillIds = bundle.filter((a) => a.kind === 'skill').map((a) => a.id);
    const agentIds = bundle
      .filter((a) => a.kind === 'subagent')
      .map((a) => a.id);

    expect(skillIds.sort()).toEqual([...SKILL_IDS].sort());
    expect(agentIds.sort()).toEqual([...AGENT_IDS].sort());
    expect(bundle.some((a) => a.kind === 'mcp' && a.id === 'viper')).toBe(true);
  });

  it('includes hooks only when requested', async () => {
    const without = await loadViperBundle();
    const withHooks = await loadViperBundle({ includeHooks: true });

    expect(without.some((a) => a.kind === 'hook')).toBe(false);
    expect(withHooks.some((a) => a.kind === 'hook')).toBe(true);
  });
});
