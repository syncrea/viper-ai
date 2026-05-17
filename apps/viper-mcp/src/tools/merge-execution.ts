import { mergeIntoExecutionMd } from '@viper-ai/core';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

export const registerMergeExecution: ToolRegistration = (server) => {
  server.registerTool(
    'viper_merge_execution',
    {
      description:
        'Re-project all per-agent JSONL events into the canonical execution.md (Status, Plan Deviations, Notes sections). Idempotent.',
      inputSchema: {
        idea: z.string().describe('idea directory name'),
      },
    },
    async ({ idea }) => {
      const result = await mergeIntoExecutionMd({
        root: process.cwd(),
        dirName: idea,
      });
      return jsonContent({
        ok: result.ok,
        updated: result.updated,
        warnings: result.warnings,
      });
    },
  );
};
