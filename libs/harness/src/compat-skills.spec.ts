import {
  agentsCompatSkillWrites,
  loadViperBundle,
  shouldEmitAgentsCompatSkills,
} from './index';

describe('agents compat skills', () => {
  it('shouldEmitAgentsCompatSkills when claude-code and cursor are selected', () => {
    expect(shouldEmitAgentsCompatSkills(['claude-code', 'cursor'])).toBe(true);
    expect(shouldEmitAgentsCompatSkills(['claude-code'])).toBe(false);
    expect(shouldEmitAgentsCompatSkills(['cursor'])).toBe(false);
  });

  it('agentsCompatSkillWrites emits .agents/skills paths', async () => {
    const bundle = await loadViperBundle({});
    const writes = agentsCompatSkillWrites(bundle);
    expect(writes.length).toBeGreaterThan(0);
    expect(
      writes.every((w) => w.relativePath.startsWith('.agents/skills/')),
    ).toBe(true);
  });
});
