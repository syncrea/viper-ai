import { searchTasks } from '@viper-ai/core';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

export const registerSearchTasks: ToolRegistration = (server) => {
  server.registerTool(
    'viper_search_tasks',
    {
      description:
        'Search tasks across all plan.md files, with optional filters by query, agent slot, idea, dependency, or done status.',
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe('substring match on the task title'),
        agent: z
          .number()
          .int()
          .positive()
          .optional()
          .describe('limit to a specific agent slot'),
        idea: z
          .string()
          .optional()
          .describe('limit to a specific idea directory name'),
        depends_on: z
          .string()
          .optional()
          .describe('find tasks whose `depends` list contains this task id'),
        status: z
          .enum(['done', 'todo'])
          .optional()
          .describe('filter by done state'),
      },
    },
    async ({ query, agent, idea, depends_on, status }) => {
      const tasks = await searchTasks({
        root: process.cwd(),
        query,
        agent,
        idea,
        dependsOn: depends_on,
        status,
      });
      return jsonContent({ tasks });
    },
  );
};
