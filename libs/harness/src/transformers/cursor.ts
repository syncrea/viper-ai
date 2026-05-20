import type { ClaudeHookBundle } from '../schema/hook';
import type { VhfMcp } from '../schema/mcp';
import type { HarnessArtifact } from '../types';
import type { TargetWrite, TransformContext, TransformFn } from '../transform';

const CLAUDE_TO_CURSOR_HOOK_EVENTS: Readonly<Record<string, string>> = {
  PostToolUse: 'postToolUse',
  PreToolUse: 'preToolUse',
  SessionStart: 'sessionStart',
};

/** Claude `Write|Edit` → Cursor `Write` (Edit maps to Write per third-party hook docs). */
function remapClaudeMatcher(matcher: string | undefined): string | undefined {
  if (!matcher) return undefined;
  if (matcher === 'Write|Edit') return 'Write';
  return matcher.replace(/\bEdit\b/g, 'Write').replace(/\bBash\b/g, 'Shell');
}

/** postToolUse command: read file path from Cursor hook stdin JSON. */
function cursorValidateCommand(strict: boolean): string {
  const suffix = strict ? '; exit $?' : ' || true';
  return (
    'input=$(cat); file_path=$(echo "$input" | jq -r \'.tool_input.file_path // empty\'); ' +
    '[ -z "$file_path" ] && exit 0; ' +
    `case "$file_path" in *".viper/"*) npx -y @viper-ai/cli validate "$file_path" 2>&1 | grep -E '^(ERROR|WARN)'${suffix};; *) exit 0;; esac`
  );
}

function isClaudeValidateHookCommand(command: string): boolean {
  return command.includes('CLAUDE_TOOL_INPUT_file_path');
}

/** Map Claude-shaped hook bundle to `.cursor/hooks.json` v1. */
export function claudeHookToCursorV1(content: string, strict: boolean): string {
  const parsed = JSON.parse(content) as ClaudeHookBundle;
  const cursorHooks: Record<
    string,
    Array<{ command: string; type: string; matcher?: string }>
  > = {};

  for (const [claudeEvent, blocks] of Object.entries(parsed.hooks ?? {})) {
    const cursorEvent = CLAUDE_TO_CURSOR_HOOK_EVENTS[claudeEvent];
    if (!cursorEvent || !blocks?.length) continue;

    const entries: Array<{ command: string; type: string; matcher?: string }> =
      [];
    for (const block of blocks) {
      for (const handler of block.hooks ?? []) {
        if (handler.type !== 'command' || !handler.command) continue;
        const entry: { command: string; type: string; matcher?: string } = {
          command: isClaudeValidateHookCommand(handler.command)
            ? cursorValidateCommand(strict)
            : handler.command,
          type: 'command',
        };
        const matcher = remapClaudeMatcher(block.matcher);
        if (matcher) entry.matcher = matcher;
        entries.push(entry);
      }
    }
    if (entries.length > 0) {
      cursorHooks[cursorEvent] = entries;
    }
  }

  return JSON.stringify({ version: 1, hooks: cursorHooks }, null, 2) + '\n';
}

/** Cursor uses `mcpServers` (same as VHF); strip to the canonical root key only. */
export function mcpContentForCursor(vhfContent: string): string {
  const parsed = JSON.parse(vhfContent) as VhfMcp;
  return JSON.stringify({ mcpServers: parsed.mcpServers }, null, 2) + '\n';
}

/**
 * Maps VHF bundle entries to Cursor repo paths per Investigation emit table.
 * Skills skip when `.agents/skills/` compat layer was emitted (Claude + Cursor).
 */
export const cursorTransformer: TransformFn = (
  artifacts: readonly HarnessArtifact[],
  ctx: TransformContext,
): readonly TargetWrite[] => {
  const writes: TargetWrite[] = [];

  for (const artifact of artifacts) {
    if (
      artifact.kind === 'skill' &&
      !ctx.skipSkillEmit &&
      (!ctx.skillIds || ctx.skillIds.includes(artifact.id))
    ) {
      writes.push({
        relativePath: `.cursor/skills/${artifact.id}/SKILL.md`,
        content: artifact.content,
      });
    } else if (
      artifact.kind === 'subagent' &&
      (!ctx.agentIds || ctx.agentIds.includes(artifact.id))
    ) {
      writes.push({
        relativePath: `.cursor/agents/${artifact.id}.md`,
        content: artifact.content,
      });
    } else if (artifact.kind === 'mcp' && artifact.id === 'viper') {
      writes.push({
        relativePath: '.cursor/mcp.json',
        content: mcpContentForCursor(artifact.content),
        merge: 'mcp-viper',
      });
    } else if (
      artifact.kind === 'hook' &&
      ctx.withHooks &&
      artifact.id === 'validate-on-edit'
    ) {
      writes.push({
        relativePath: '.cursor/hooks.json',
        content: claudeHookToCursorV1(
          artifact.content,
          ctx.strictHooks ?? false,
        ),
        merge: 'cursor-post-tool-use',
      });
    }
  }

  return writes;
};
