import { advancePhase } from '@viper-ai/core';
import { PHASES } from '@viper-ai/schema';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

export const registerAdvancePhase: ToolRegistration = (server) => {
  server.registerTool(
    'viper_advance_phase',
    {
      description:
        'Advance from one phase to the next. Requires `from` to be complete; creates the `to` phase doc from a template if it does not exist.',
      inputSchema: {
        idea: z.string().describe('idea directory name'),
        from: z.enum(PHASES),
        to: z.enum(PHASES),
        author: z
          .string()
          .optional()
          .describe(
            'author for the new phase doc (default: inherit from upstream)',
          ),
      },
    },
    async ({ idea, from, to, author }) => {
      const result = await advancePhase({
        root: process.cwd(),
        dirName: idea,
        from,
        to,
        author,
      });
      return jsonContent({
        ok: result.ok,
        fromPath: result.fromPath,
        toPath: result.toPath,
        created: result.created,
        errors: result.errors,
      });
    },
  );
};
