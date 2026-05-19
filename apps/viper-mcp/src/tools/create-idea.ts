import {
  assertRequiredPhases,
  createIdea,
  REQUIRED_PHASES,
  upstreamYamlForScaffold,
} from '@viper-ai/core';
import { PHASES, type Phase } from '@viper-ai/schema';
import { TEMPLATES, loadTemplate } from '@viper-ai/templates';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

const execAsync = promisify(exec);

async function gitUserEmail(cwd: string): Promise<string | undefined> {
  try {
    const { stdout } = await execAsync('git config user.email', { cwd });
    const email = stdout.trim();
    return email || undefined;
  } catch {
    return undefined;
  }
}

export const registerCreateIdea: ToolRegistration = (server) => {
  server.registerTool(
    'viper_create_idea',
    {
      description:
        'Create a new idea scaffold under .viper/NNN-<slug>/. Atomically allocates the next idea number and writes templated phase docs.',
      inputSchema: {
        slug: z.string().describe('human-readable slug; will be normalized'),
        phases: z
          .array(z.enum(PHASES))
          .optional()
          .describe(
            'subset of phases to scaffold (default: investigation, plan, execution, review; vision is optional)',
          ),
        author: z
          .string()
          .optional()
          .describe(
            'author email (default: git config user.email, else unknown@example.com)',
          ),
      },
    },
    async ({ slug, phases, author }) => {
      const cwd = process.cwd();
      const selectedPhases: Phase[] = phases?.length
        ? phases
        : [...REQUIRED_PHASES];
      assertRequiredPhases(selectedPhases);
      const resolvedAuthor =
        author ?? (await gitUserEmail(cwd)) ?? 'unknown@example.com';
      const now = new Date().toISOString();
      const result = await createIdea({
        root: cwd,
        slug,
        files: async ({ dirName }) => {
          const map: Record<string, string> = {};
          for (const phase of selectedPhases) {
            const rel = TEMPLATES.phases[phase];
            map[`${phase}.md`] = await loadTemplate(rel, {
              idea: dirName,
              created: now,
              updated: now,
              author: resolvedAuthor,
              upstream: upstreamYamlForScaffold(dirName, phase, selectedPhases),
            });
          }
          return map;
        },
      });
      return jsonContent({
        idea: result.dirName,
        number: result.number,
        slug: result.slug,
        path: result.path,
        files: result.written,
      });
    },
  );
};
