import type { HarnessArtifact } from '../types';
import type { TargetWrite, TransformContext, TransformFn } from '../transform';

interface HooksTemplate {
  hooks?: {
    PostToolUse?: Array<{
      hooks?: Array<{ type: string; command: string }>;
    }>;
  };
}

function applyStrictHookContent(content: string): string {
  const parsed = JSON.parse(content) as HooksTemplate;
  const cmd = parsed.hooks?.PostToolUse?.[0]?.hooks?.[0]?.command;
  if (!cmd) return content;
  const strict = cmd.replace(/ \|\| true$/, '; exit $?');
  if (strict === cmd) return content;
  const next = structuredClone(parsed);
  const hook = next.hooks?.PostToolUse?.[0]?.hooks?.[0];
  if (hook) hook.command = strict;
  return JSON.stringify(next, null, 2) + '\n';
}

/**
 * Maps VHF bundle entries to Claude Code repo paths (parity with legacy `install.ts`).
 */
export const claudeCodeTransformer: TransformFn = (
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
        relativePath: `.claude/skills/${artifact.id}/SKILL.md`,
        content: artifact.content,
      });
    } else if (
      artifact.kind === 'subagent' &&
      (!ctx.agentIds || ctx.agentIds.includes(artifact.id))
    ) {
      writes.push({
        relativePath: `.claude/agents/${artifact.id}.md`,
        content: artifact.content,
      });
    } else if (artifact.kind === 'mcp' && artifact.id === 'viper') {
      writes.push({
        relativePath: '.mcp.json',
        content: artifact.content,
        merge: 'mcp-viper',
      });
    } else if (
      artifact.kind === 'hook' &&
      ctx.withHooks &&
      artifact.id === 'validate-on-edit'
    ) {
      let content = artifact.content;
      if (ctx.strictHooks) {
        content = applyStrictHookContent(content);
      }
      writes.push({
        relativePath: '.claude/settings.local.json',
        content,
        merge: 'claude-post-tool-use',
      });
    }
  }

  return writes;
};
