import { z } from 'zod';

/** Canonical VHF hook events (map to tool-specific names in transformers). */
export const VHF_HOOK_EVENTS = [
  'postToolUse',
  'preToolUse',
  'sessionStart',
] as const;

export const VhfHookEventSchema = z.enum(VHF_HOOK_EVENTS);

export const VhfHookHandlerSchema = z
  .object({
    type: z.enum(['command', 'prompt']),
    command: z.string().min(1).optional(),
    prompt: z.string().min(1).optional(),
    matcher: z.string().optional(),
  })
  .superRefine((handler, ctx) => {
    if (handler.type === 'command' && !handler.command) {
      ctx.addIssue({
        code: 'custom',
        message: 'command handler requires command',
        path: ['command'],
      });
    }
    if (handler.type === 'prompt' && !handler.prompt) {
      ctx.addIssue({
        code: 'custom',
        message: 'prompt handler requires prompt',
        path: ['prompt'],
      });
    }
  });

export const VhfHookSchema = z
  .object({
    event: VhfHookEventSchema,
    type: z.enum(['command', 'prompt']),
    matcher: z.string().optional(),
    command: z.string().min(1).optional(),
    prompt: z.string().min(1).optional(),
  })
  .superRefine((hook, ctx) => {
    if (hook.type === 'command' && !hook.command) {
      ctx.addIssue({
        code: 'custom',
        message: 'command hook requires command',
        path: ['command'],
      });
    }
    if (hook.type === 'prompt' && !hook.prompt) {
      ctx.addIssue({
        code: 'custom',
        message: 'prompt hook requires prompt',
        path: ['prompt'],
      });
    }
  });

export type VhfHook = z.infer<typeof VhfHookSchema>;

/** Claude-shaped hook bundle (VIPER ships today). */
export const ClaudeHookBundleSchema = z.object({
  hooks: z.record(
    z.string(),
    z.array(
      z.object({
        matcher: z.string().optional(),
        hooks: z.array(VhfHookHandlerSchema).min(1),
      }),
    ),
  ),
});

export type ClaudeHookBundle = z.infer<typeof ClaudeHookBundleSchema>;
