import { getPhase } from '@viper-ai/core';
import { PHASES } from '@viper-ai/schema';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

export const registerGetPhase: ToolRegistration = (server) => {
  server.registerTool(
    'viper_get_phase',
    {
      description:
        'Read a single phase doc and return its parsed frontmatter, sections, tasks (plan only), and validation issues.',
      inputSchema: {
        idea: z
          .string()
          .describe('idea directory name (e.g. "001-add-streaming")'),
        phase: z.enum(PHASES),
      },
    },
    async ({ idea, phase }) => {
      const result = await getPhase({
        root: process.cwd(),
        dirName: idea,
        phase,
      });
      return jsonContent({
        path: result.path,
        exists: result.exists,
        frontmatter: result.parsed?.frontmatter,
        sections: result.parsed?.sections,
        tasks: result.parsed?.tasks,
        errors: result.parsed?.errors ?? [],
        warnings: result.parsed?.warnings ?? [],
      });
    },
  );
};
