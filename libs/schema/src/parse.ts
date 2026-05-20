import { parse as parseYaml } from 'yaml';
import { ZodError } from 'zod';
import {
  ViperFrontmatterV1,
  type Phase,
  type ViperFrontmatter,
} from './frontmatter';
import { SECTIONS } from './sections';
import { parseTasks, validateTaskDag, type ParsedTask } from './tasks';
import type { ValidationError, ValidationWarning } from './errors';
import { migrate } from './migrate';

export interface ParsedSection {
  body: string;
  startLine: number;
}

export interface ParsedDoc {
  raw: string;
  frontmatter?: ViperFrontmatter;
  sections: Record<string, ParsedSection>;
  tasks?: ParsedTask[];
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

interface SplitResult {
  frontmatterText?: string;
  body: string;
  bodyStartLine: number;
}

function splitFrontmatter(raw: string): SplitResult {
  const match = FRONTMATTER_RE.exec(raw);
  if (!match) {
    return { body: raw, bodyStartLine: 1 };
  }
  const consumed = match[0];
  const fmText = match[1];
  const body = raw.slice(consumed.length);
  const consumedLines = consumed.split('\n').length;
  return { frontmatterText: fmText, body, bodyStartLine: consumedLines };
}

function walkSections(
  body: string,
  bodyStartLine: number,
): Record<string, ParsedSection> {
  const sections: Record<string, ParsedSection> = {};
  const lines = body.split('\n');
  let current: { heading: string; lineIdx: number; buf: string[] } | null =
    null;

  const flush = () => {
    if (current) {
      sections[current.heading] = {
        body: current.buf.join('\n').replace(/^\s+|\s+$/g, ''),
        startLine: bodyStartLine + current.lineIdx,
      };
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = /^##\s+(.+?)\s*$/.exec(line);
    if (m) {
      flush();
      current = { heading: m[1].trim(), lineIdx: i, buf: [] };
    } else if (current) {
      current.buf.push(line);
    }
  }
  flush();
  return sections;
}

function zodErrorsToValidation(err: ZodError, path: string): ValidationError[] {
  return err.issues.map((issue) => ({
    code: 'FRONTMATTER_INVALID' as const,
    path,
    message: `${issue.path.join('.') || '(root)'}: ${issue.message}`,
  }));
}

export interface ParseOptions {
  /** Source path for error reporting; defaults to '<input>'. */
  path?: string;
}

export function parsePhaseDoc(
  content: string,
  opts: ParseOptions = {},
): ParsedDoc {
  const path = opts.path ?? '<input>';
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  const split = splitFrontmatter(content);
  if (!split.frontmatterText) {
    errors.push({
      code: 'FRONTMATTER_MISSING',
      path,
      message: 'Document is missing YAML frontmatter (must start with `---`)',
      range: { line: 1, col: 1 },
    });
    return {
      raw: content,
      sections: walkSections(split.body, split.bodyStartLine),
      errors,
      warnings,
    };
  }

  let parsedYaml: unknown;
  try {
    parsedYaml = parseYaml(split.frontmatterText);
  } catch (e) {
    errors.push({
      code: 'FRONTMATTER_INVALID',
      path,
      message: `YAML parse error: ${(e as Error).message}`,
      range: { line: 1, col: 1 },
    });
    return {
      raw: content,
      sections: walkSections(split.body, split.bodyStartLine),
      errors,
      warnings,
    };
  }

  const migrated = migrate(parsedYaml, path);
  errors.push(...migrated.errors);
  if (!migrated.ok) {
    return {
      raw: content,
      sections: walkSections(split.body, split.bodyStartLine),
      errors,
      warnings,
    };
  }

  const parseResult = ViperFrontmatterV1.safeParse(migrated.migrated);
  const sections = walkSections(split.body, split.bodyStartLine);
  if (!parseResult.success) {
    errors.push(...zodErrorsToValidation(parseResult.error, path));
    return { raw: content, sections, errors, warnings };
  }

  const frontmatter = parseResult.data;
  const phase = frontmatter.viper.phase as Phase;

  for (const heading of SECTIONS[phase]) {
    const section = sections[heading];
    if (!section) {
      errors.push({
        code: 'SECTION_MISSING',
        path,
        message: `Required section "${heading}" is missing`,
        hint: `Phase "${phase}" requires sections: ${SECTIONS[phase].join(', ')}`,
      });
      continue;
    }
    if (!section.body) {
      warnings.push({
        code: 'SECTION_EMPTY',
        path,
        message: `"${heading}" is empty`,
        range: { line: section.startLine, col: 1 },
      });
    }
  }

  let tasks: ParsedTask[] | undefined;
  if (phase === 'plan') {
    const features = sections['Features'];
    if (features) {
      const taskParse = parseTasks(features.body, path, features.startLine);
      errors.push(...taskParse.errors);
      tasks = taskParse.tasks;
      errors.push(...validateTaskDag(tasks, path));
    }
  } else if (phase === 'execution') {
    const status = sections['Status'];
    if (status) {
      const taskParse = parseTasks(status.body, path, status.startLine);
      errors.push(...taskParse.errors);
      tasks = taskParse.tasks;
    }
  }

  return { raw: content, frontmatter, sections, tasks, errors, warnings };
}
