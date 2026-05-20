import { AGENT_TOOL_IDS, HARNESS_ARTIFACT_KINDS } from './types';

describe('harness types', () => {
  it('exposes four v1 agent tool ids', () => {
    expect(AGENT_TOOL_IDS).toEqual(['claude-code', 'cursor', 'opencode', 'pi']);
  });

  it('lists VHF artifact kinds', () => {
    expect(HARNESS_ARTIFACT_KINDS).toContain('skill');
    expect(HARNESS_ARTIFACT_KINDS).toContain('mcp');
    expect(HARNESS_ARTIFACT_KINDS.length).toBe(8);
  });
});
