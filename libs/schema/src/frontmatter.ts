import { z } from 'zod';

export const PHASES = [
  'vision',
  'investigation',
  'plan',
  'execution',
  'review',
] as const;
export const STATUSES = ['draft', 'in-progress', 'complete'] as const;

export const PhaseEnum = z.enum(PHASES);
export const StatusEnum = z.enum(STATUSES);

export type Phase = z.infer<typeof PhaseEnum>;
export type Status = z.infer<typeof StatusEnum>;

export const IDEA_SLUG_RE = /^\d{3}-[a-z0-9][a-z0-9-]*$/;

const ViperBlockV1 = z.object({
  schema: z.literal(1),
  phase: PhaseEnum,
  idea: z
    .string()
    .regex(IDEA_SLUG_RE, 'idea must match NNN-slug (3 digits, dash, kebab)'),
  status: StatusEnum,
  created: z.iso.datetime(),
  updated: z.iso.datetime(),
  authors: z.array(z.email()).min(1),
  related: z.array(z.string()).default([]),
  upstream: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});

export const ViperFrontmatterV1 = z.object({
  viper: ViperBlockV1,
});

export type ViperBlock = z.infer<typeof ViperBlockV1>;
export type ViperFrontmatter = z.infer<typeof ViperFrontmatterV1>;

export const CURRENT_SCHEMA_VERSION = 1 as const;
