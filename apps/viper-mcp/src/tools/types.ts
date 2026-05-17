import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export type ToolRegistration = (server: McpServer) => void;

export function jsonContent(value: unknown): {
  content: Array<{ type: 'text'; text: string }>;
  structuredContent?: Record<string, unknown>;
} {
  const text = JSON.stringify(value, null, 2);
  return {
    content: [{ type: 'text', text }],
    structuredContent:
      typeof value === 'object' && value !== null
        ? (value as Record<string, unknown>)
        : undefined,
  };
}
