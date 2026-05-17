import { appendEvent, type AgentEvent } from '@viper-ai/core';
import { z } from 'zod';
import { jsonContent, type ToolRegistration } from './types';

const EVENT_KINDS = ['task_start', 'task_done', 'deviation', 'note'] as const;
const CHANGE_KINDS = ['created', 'modified', 'deleted'] as const;

export const registerRecordEvent: ToolRegistration = (server) => {
  server.registerTool(
    'viper_record_event',
    {
      description:
        'Append an agent event to the per-agent JSONL log (used by viper-executor subagents). Required fields depend on event kind: task_start→task_id; task_done→task_id+summary (also accepts optional files, verified, spike for the Change Log); deviation→task_id+note; note→body.',
      inputSchema: {
        idea: z.string().describe('idea directory name'),
        agent: z
          .number()
          .int()
          .positive()
          .describe('agent slot writing the event'),
        event: z.enum(EVENT_KINDS),
        task_id: z.string().optional(),
        summary: z.string().optional(),
        note: z.string().optional(),
        body: z.string().optional(),
        files: z
          .array(
            z.object({
              path: z.string(),
              change: z.enum(CHANGE_KINDS),
            }),
          )
          .optional()
          .describe(
            'task_done only: files this task touched, with created/modified/deleted markers',
          ),
        verified: z
          .array(z.string())
          .optional()
          .describe(
            'task_done only: verification gates this task ran clean — e.g. ["tests","lint","build"]',
          ),
        spike: z
          .string()
          .optional()
          .describe(
            'task_done only: path to throwaway spike dir used during this task (.viper/<idea>/spikes/<T-id>/)',
          ),
      },
    },
    async ({
      idea,
      agent,
      event,
      task_id,
      summary,
      note,
      body,
      files,
      verified,
      spike,
    }) => {
      const ts = new Date().toISOString();
      const errors: string[] = [];
      let payload: AgentEvent | null = null;
      switch (event) {
        case 'task_start':
          if (!task_id) errors.push('task_start requires task_id');
          else payload = { ts, agent, event: 'task_start', task_id };
          break;
        case 'task_done':
          if (!task_id) errors.push('task_done requires task_id');
          else if (!summary) errors.push('task_done requires summary');
          else {
            payload = { ts, agent, event: 'task_done', task_id, summary };
            if (files) payload.files = files;
            if (verified) payload.verified = verified;
            if (spike) payload.spike = spike;
          }
          break;
        case 'deviation':
          if (!task_id) errors.push('deviation requires task_id');
          else if (!note) errors.push('deviation requires note');
          else payload = { ts, agent, event: 'deviation', task_id, note };
          break;
        case 'note':
          if (!body) errors.push('note requires body');
          else payload = { ts, agent, event: 'note', body };
          break;
      }
      if (!payload) {
        return jsonContent({ ok: false, errors });
      }
      await appendEvent({ root: process.cwd(), dirName: idea, event: payload });
      return jsonContent({ ok: true, errors: [] });
    },
  );
};
