import type { VhfMcp } from '../schema/mcp';
import type { HarnessArtifact } from '../types';
import type { TargetWrite, TransformContext, TransformFn } from '../transform';

/** OpenCode `opencode.json` MCP block for the viper stdio server. */
export function vhfMcpToOpencodeFragment(vhfJson: string): string {
  const vhf = JSON.parse(vhfJson) as VhfMcp;
  const viper = vhf.mcpServers.viper;
  if (!viper.command) {
    throw new Error('viper MCP entry requires command');
  }
  const command = [viper.command, ...(viper.args ?? [])];
  const entry: Record<string, unknown> = {
    type: 'local',
    command,
    enabled: true,
  };
  if (viper.env && Object.keys(viper.env).length > 0) {
    entry.environment = viper.env;
  }
  return JSON.stringify({ mcp: { viper: entry } }, null, 2) + '\n';
}

/**
 * Maps VHF bundle entries to OpenCode repo paths (`.opencode/` + `opencode.json`).
 */
export const opencodeTransformer: TransformFn = (
  artifacts: readonly HarnessArtifact[],
  ctx: TransformContext,
): readonly TargetWrite[] => {
  const writes: TargetWrite[] = [];

  for (const artifact of artifacts) {
    if (
      artifact.kind === 'skill' &&
      (!ctx.skillIds || ctx.skillIds.includes(artifact.id))
    ) {
      writes.push({
        relativePath: `.opencode/skills/${artifact.id}/SKILL.md`,
        content: artifact.content,
      });
    } else if (
      artifact.kind === 'subagent' &&
      (!ctx.agentIds || ctx.agentIds.includes(artifact.id))
    ) {
      writes.push({
        relativePath: `.opencode/agents/${artifact.id}.md`,
        content: artifact.content,
      });
    } else if (artifact.kind === 'mcp' && artifact.id === 'viper') {
      writes.push({
        relativePath: 'opencode.json',
        content: vhfMcpToOpencodeFragment(artifact.content),
        merge: 'mcp-opencode',
      });
    }
  }

  return writes;
};
