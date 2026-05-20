import type { HarnessArtifact } from '@viper-ai/harness';
import { readTemplate } from './loader';
import {
  AGENT_IDS,
  SKILL_IDS,
  TEMPLATES,
  type AgentId,
  type SkillId,
} from './manifest';

export interface LoadViperBundleOptions {
  /** Subset of skill IDs (default: all manifest skills). */
  readonly skills?: readonly SkillId[];
  /** Subset of subagent IDs (default: all manifest agents). */
  readonly agents?: readonly AgentId[];
  /** Include the viper MCP template (default: true). */
  readonly includeMcp?: boolean;
  /** Include the validate-on-edit hook template (default: false). */
  readonly includeHooks?: boolean;
}

/**
 * Load the bundled VIPER template tree into VHF-shaped artifacts for harness
 * transformers. Template content is app-specific; `@viper-ai/harness` only
 * defines schemas and per-tool mapping.
 */
export async function loadViperBundle(
  opts: LoadViperBundleOptions = {},
): Promise<HarnessArtifact[]> {
  const skills = opts.skills ?? SKILL_IDS;
  const agents = opts.agents ?? AGENT_IDS;
  const includeMcp = opts.includeMcp ?? true;
  const artifacts: HarnessArtifact[] = [];

  for (const id of skills) {
    const rel = TEMPLATES.skills[id];
    const content = await readTemplate(rel);
    artifacts.push({
      id,
      kind: 'skill',
      sourcePath: `artifacts/skills/${id}/SKILL.md`,
      content,
    });
  }

  for (const id of agents) {
    const rel = TEMPLATES.agents[id];
    const content = await readTemplate(rel);
    artifacts.push({
      id,
      kind: 'subagent',
      sourcePath: `artifacts/subagents/${id}.md`,
      content,
    });
  }

  if (includeMcp) {
    const content = await readTemplate(TEMPLATES.mcp.config);
    artifacts.push({
      id: 'viper',
      kind: 'mcp',
      sourcePath: 'artifacts/mcp/viper.json',
      content,
    });
  }

  if (opts.includeHooks) {
    const content = await readTemplate(TEMPLATES.hooks.settings);
    artifacts.push({
      id: 'validate-on-edit',
      kind: 'hook',
      sourcePath: 'artifacts/hooks/validate-on-edit.json',
      content,
    });
  }

  return artifacts;
}
