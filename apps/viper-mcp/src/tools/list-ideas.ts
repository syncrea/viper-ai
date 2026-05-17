import { summarizeIdeas } from '@viper-ai/core';
import { STATUSES } from '@viper-ai/schema';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

export const registerListIdeas: ToolRegistration = (server) => {
  server.registerTool(
    'viper_list_ideas',
    {
      description: 'List ideas under .viper/ with their per-phase status.',
      inputSchema: {
        status: z
          .enum(STATUSES)
          .optional()
          .describe('filter to ideas whose current-phase status matches'),
      },
    },
    async ({ status }) => {
      const ideas = await summarizeIdeas({ root: process.cwd(), status });
      return jsonContent({ ideas });
    },
  );
};
