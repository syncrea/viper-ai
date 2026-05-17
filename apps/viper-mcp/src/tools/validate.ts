import { validatePath } from '@viper-ai/core';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

export const registerValidate: ToolRegistration = (server) => {
  server.registerTool(
    'viper_validate',
    {
      description:
        'Validate one phase doc, an idea directory, or the whole .viper tree. Same engine as `viper validate`.',
      inputSchema: {
        path: z
          .string()
          .optional()
          .describe(
            'relative path to a phase file or idea dir; omit for whole tree',
          ),
        strict: z
          .boolean()
          .optional()
          .describe('treat warnings as failures in the result.ok flag'),
      },
    },
    async ({ path, strict }) => {
      const result = await validatePath({ root: process.cwd(), target: path });
      const ok = strict ? result.ok && result.totals.warnings === 0 : result.ok;
      return jsonContent({
        ok,
        totals: result.totals,
        files: result.files,
      });
    },
  );
};
