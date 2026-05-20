/** v1 install targets (plan scope: four tools only). */
export const AGENT_TOOL_IDS = [
  'claude-code',
  'cursor',
  'opencode',
  'pi',
] as const;

export type AgentToolId = (typeof AGENT_TOOL_IDS)[number];

/** Canonical VHF artifact kinds (see investigation artifact catalog). */
export const HARNESS_ARTIFACT_KINDS = [
  'skill',
  'subagent',
  'rule',
  'instruction',
  'command',
  'hook',
  'mcp',
  'plugin',
] as const;

export type HarnessArtifactKind = (typeof HARNESS_ARTIFACT_KINDS)[number];

/** Loaded bundle entry before per-tool transform. */
export interface HarnessArtifact {
  readonly id: string;
  readonly kind: HarnessArtifactKind;
  /** Path relative to the VHF bundle root (e.g. `artifacts/skills/viper/SKILL.md`). */
  readonly sourcePath: string;
  readonly content: string;
}
