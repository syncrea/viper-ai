import { z } from 'zod';

export const McpServerEntrySchema = z
  .object({
    command: z.string().optional(),
    args: z.array(z.string()).optional(),
    url: z.string().optional(),
    env: z.record(z.string(), z.string()).optional(),
  })
  .superRefine((entry, ctx) => {
    const hasCommand = Boolean(entry.command);
    const hasUrl = Boolean(entry.url);
    if (!hasCommand && !hasUrl) {
      ctx.addIssue({
        code: 'custom',
        message: 'MCP server entry requires command or url',
      });
    }
    if (hasCommand && hasUrl) {
      ctx.addIssue({
        code: 'custom',
        message: 'MCP server entry must not set both command and url',
      });
    }
  });

export type McpServerEntry = z.infer<typeof McpServerEntrySchema>;

/** Canonical VHF MCP artifact (`mcpServers` root per investigation). */
export const VhfMcpSchema = z.object({
  mcpServers: z
    .record(z.string(), McpServerEntrySchema)
    .refine(
      (servers) => Object.keys(servers).length > 0,
      'mcpServers must contain at least one server',
    ),
});

export type VhfMcp = z.infer<typeof VhfMcpSchema>;
