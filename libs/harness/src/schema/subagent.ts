import { z } from 'zod';
import { SKILL_NAME_RE } from './skill';
import {
  parseFrontmatterYaml,
  splitMarkdownFrontmatter,
} from './parse-frontmatter';

/** VHF subagent frontmatter (name + description; body is the system prompt). */
export const SubagentFrontmatterSchema = z.object({
  name: z
    .string()
    .regex(
      SKILL_NAME_RE,
      'name must be 1–64 lowercase letters, digits, or hyphens (no leading/trailing/consecutive hyphens)',
    ),
  description: z.string().min(1, 'description is required').max(1024),
  tools: z.union([z.string(), z.array(z.string())]).optional(),
  model: z.string().optional(),
});

export type SubagentFrontmatter = z.infer<typeof SubagentFrontmatterSchema>;

export const SubagentDocumentSchema = z.object({
  frontmatter: SubagentFrontmatterSchema,
  body: z.string().min(1, 'subagent body must not be empty'),
});

export type SubagentDocument = z.infer<typeof SubagentDocumentSchema>;

export interface ParseSubagentResult {
  readonly ok: boolean;
  readonly data?: SubagentDocument;
  readonly errors: readonly string[];
}

export function parseSubagentMarkdown(
  content: string,
  opts: { path?: string } = {},
): ParseSubagentResult {
  const path = opts.path ?? '<subagent>';
  const errors: string[] = [];
  const split = splitMarkdownFrontmatter(content);

  if (!split.frontmatterText) {
    return {
      ok: false,
      errors: [`${path}: subagent file must start with YAML frontmatter (---)`],
    };
  }

  const parsed = parseFrontmatterYaml(split.frontmatterText);
  if (!parsed.ok) {
    return {
      ok: false,
      errors: [`${path}: YAML parse error: ${parsed.message}`],
    };
  }

  const result = SubagentFrontmatterSchema.safeParse(parsed.value);
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(
        `${path}: ${issue.path.join('.') || '(root)'}: ${issue.message}`,
      );
    }
    return { ok: false, errors };
  }

  const doc = { frontmatter: result.data, body: split.body.trim() };
  const docResult = SubagentDocumentSchema.safeParse(doc);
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
