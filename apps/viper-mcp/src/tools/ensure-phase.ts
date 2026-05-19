import { ensurePhaseDoc } from '@viper-ai/core';
import { PHASES } from '@viper-ai/schema';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

export const registerEnsurePhase: ToolRegistration = (server) => {
  server.registerTool(
    'viper_ensure_phase',
    {
      description:
        'Ensure a phase doc exists for an idea, creating it from a template when missing. Upstream links are derived from prior phase files on disk (supports starting at Investigate without Vision).',
      inputSchema: {
        idea: z.string().describe('idea directory name'),
        phase: z.enum(PHASES),
        author: z
          .string()
          .optional()
          .describe('author email for a newly created phase doc'),
      },
    },
    async ({ idea, phase, author }) => {
      const result = await ensurePhaseDoc({
        root: process.cwd(),
        dirName: idea,
        phase,
        author,
      });
      return jsonContent({
        ok: result.ok,
        path: result.path,
        created: result.created,
        errors: result.errors,
      });
    },
  );
};
