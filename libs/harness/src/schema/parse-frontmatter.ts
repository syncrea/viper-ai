import { parse as parseYaml } from 'yaml';

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export interface SplitMarkdownResult {
  readonly frontmatterText?: string;
  readonly body: string;
}

export function splitMarkdownFrontmatter(raw: string): SplitMarkdownResult {
  const match = FRONTMATTER_RE.exec(raw);
  if (!match) {
    return { body: raw };
  }
  const consumed = match[0];
  return {
    frontmatterText: match[1],
    body: raw.slice(consumed.length),
  };
}

export function parseFrontmatterYaml(
  frontmatterText: string,
): { ok: true; value: unknown } | { ok: false; message: string } {
  try {
    const value = parseYaml(frontmatterText);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return { ok: false, message: 'frontmatter must be a YAML mapping' };
    }
    return { ok: true, value };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
