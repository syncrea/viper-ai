import { claudeHookToCursorV1, mcpContentForCursor } from './cursor';

describe('cursor hook and mcp helpers', () => {
  const claudeHooks = JSON.stringify({
    hooks: {
      PostToolUse: [
        {
          matcher: 'Write|Edit',
          hooks: [
            {
              type: 'command',
              command:
                'test "${CLAUDE_TOOL_INPUT_file_path#*.viper/}" != "$CLAUDE_TOOL_INPUT_file_path" && npx -y @viper-ai/cli validate "$CLAUDE_TOOL_INPUT_file_path" 2>&1 | grep -E \'^(ERROR|WARN)\' || true',
            },
          ],
        },
      ],
    },
  });

  it('claudeHookToCursorV1 maps PostToolUse to postToolUse with Write matcher', () => {
    const out = claudeHookToCursorV1(claudeHooks, false);
    const parsed = JSON.parse(out) as {
      version: number;
      hooks: { postToolUse: Array<{ matcher: string; command: string }> };
    };
    expect(parsed.version).toBe(1);
    expect(parsed.hooks.postToolUse[0].matcher).toBe('Write');
    expect(parsed.hooks.postToolUse[0].command).toContain('jq');
  });

  it('claudeHookToCursorV1 strict mode omits advisory || true suffix', () => {
    const out = claudeHookToCursorV1(claudeHooks, true);
    const parsed = JSON.parse(out) as {
      hooks: { postToolUse: Array<{ command: string }> };
    };
    expect(parsed.hooks.postToolUse[0].command).toContain('; exit $?');
    expect(parsed.hooks.postToolUse[0].command).not.toContain('|| true');
  });

  it('mcpContentForCursor keeps mcpServers root key', () => {
    const out = mcpContentForCursor(
      JSON.stringify({
        mcpServers: { viper: { command: 'viper-mcp', args: [] } },
        extra: true,
      }),
    );
    const parsed = JSON.parse(out) as { mcpServers?: unknown; extra?: unknown };
    expect(parsed.mcpServers).toBeDefined();
    expect(parsed.extra).toBeUndefined();
  });
});
