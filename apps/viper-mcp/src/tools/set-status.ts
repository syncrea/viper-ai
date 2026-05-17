import { setPhaseStatus } from '@viper-ai/core';
import { PHASES, STATUSES } from '@viper-ai/schema';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

export const registerSetStatus: ToolRegistration = (server) => {
  server.registerTool(
    'viper_set_status',
    {
      description:
        'Set the status of a phase doc (draft | in-progress | complete) and refresh its updated timestamp.',
      inputSchema: {
        idea: z.string().describe('idea directory name'),
        phase: z.enum(PHASES),
        status: z.enum(STATUSES),
      },
    },
    async ({ idea, phase, status }) => {
      const result = await setPhaseStatus({
        root: process.cwd(),
        dirName: idea,
        phase,
        status,
      });
      return jsonContent({
        ok: result.ok,
        path: result.path,
        previousStatus: result.previousStatus,
        warnings: result.warnings,
      });
    },
  );
};
