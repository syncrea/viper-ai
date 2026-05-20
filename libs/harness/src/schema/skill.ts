import { z } from 'zod';
import {
  parseFrontmatterYaml,
  splitMarkdownFrontmatter,
} from './parse-frontmatter';

/** agentskills.io `name` — lowercase, digits, hyphens; 1–64 chars; no edge/consecutive hyphens. */
export const SKILL_NAME_RE = /^(?=.{1,64}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const SkillFrontmatterSchema = z.object({
  name: z
    .string()
    .regex(
      SKILL_NAME_RE,
      'name must be 1–64 lowercase letters, digits, or hyphens (no leading/trailing/consecutive hyphens)',
    ),
  description: z
    .string()
    .min(1, 'description is required')
    .max(1024, 'description must be at most 1024 characters (agentskills.io)'),
  license: z.string().optional(),
  compatibility: z
    .string()
    .max(500, 'compatibility must be at most 500 characters')
    .optional(),
  metadata: z.record(z.string(), z.string()).optional(),
  'allowed-tools': z.string().optional(),
});

export type SkillFrontmatter = z.infer<typeof SkillFrontmatterSchema>;

export const SkillDocumentSchema = z.object({
  frontmatter: SkillFrontmatterSchema,
  body: z.string(),
});

export type SkillDocument = z.infer<typeof SkillDocumentSchema>;

export interface ParseSkillResult {
  readonly ok: boolean;
  readonly data?: SkillDocument;
  readonly errors: readonly string[];
}

export function parseSkillMarkdown(
  content: string,
  opts: { path?: string } = {},
): ParseSkillResult {
  const path = opts.path ?? '<skill>';
  const errors: string[] = [];
  const split = splitMarkdownFrontmatter(content);

  if (!split.frontmatterText) {
    return {
      ok: false,
      errors: [`${path}: SKILL.md must start with YAML frontmatter (---)`],
    };
  }

  const parsed = parseFrontmatterYaml(split.frontmatterText);
  if (!parsed.ok) {
    return {
      ok: false,
      errors: [`${path}: YAML parse error: ${parsed.message}`],
    };
  }

  const result = SkillFrontmatterSchema.safeParse(parsed.value);
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(
        `${path}: ${issue.path.join('.') || '(root)'}: ${issue.message}`,
      );
    }
    return { ok: false, errors };
  }

  const doc = { frontmatter: result.data, body: split.body };
  const docResult = SkillDocumentSchema.safeParse(doc);
  if (!docResult.success) {
    for (const issue of docResult.error.issues) {
      errors.push(
        `${path}: ${issue.path.join('.') || '(root)'}: ${issue.message}`,
      );
    }
    return { ok: false, errors };
  }

  return { ok: true, data: docResult.data, errors: [] };
}
