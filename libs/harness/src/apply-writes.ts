import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import {
  PI_AGENTS_MD_MARKER_END,
  PI_AGENTS_MD_MARKER_START,
} from './transformers/pi';
import type { TargetWrite } from './transform';

export interface ApplyWritesResult {
  readonly created: string[];
  readonly merged: string[];
  readonly skipped: string[];
  readonly warnings: string[];
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function writeReplace(
  target: string,
  content: string,
  result: ApplyWritesResult,
  force: boolean,
): Promise<void> {
  const exists = await pathExists(target);
  if (exists && !force) {
    result.skipped.push(target);
    return;
  }
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content, 'utf8');
  if (exists) {
    result.merged.push(target);
  } else {
    result.created.push(target);
  }
}

interface McpServer {
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

interface McpConfig {
  mcpServers?: Record<string, McpServer>;
  [k: string]: unknown;
}

function sameMcpEntry(a: McpServer | undefined, b: McpServer): boolean {
  if (!a) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

interface OpencodeMcpServer {
  type: string;
  command?: string[];
  url?: string;
  enabled?: boolean;
  environment?: Record<string, string>;
}

interface OpencodeConfig {
  mcp?: Record<string, OpencodeMcpServer>;
  [k: string]: unknown;
}

function sameOpencodeMcpEntry(
  a: OpencodeMcpServer | undefined,
  b: OpencodeMcpServer,
): boolean {
  if (!a) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

async function mergeMcpOpencode(
  target: string,
  templateContent: string,
  force: boolean,
  result: ApplyWritesResult,
): Promise<void> {
  const template = JSON.parse(templateContent) as OpencodeConfig;
  const viperEntry = template.mcp?.viper;
  if (!viperEntry) {
    result.warnings.push('opencode mcp template missing viper entry');
    return;
  }
  let existing: OpencodeConfig = {};
  let isNew = true;
  if (await pathExists(target)) {
    isNew = false;
    try {
      existing = JSON.parse(
        await fs.readFile(target, 'utf8'),
      ) as OpencodeConfig;
    } catch (e) {
      result.warnings.push(
        `opencode.json could not be parsed (${(e as Error).message}); leaving it alone`,
      );
      return;
    }
  }
  existing.mcp ??= {};
  const current = existing.mcp.viper;
  if (current && !sameOpencodeMcpEntry(current, viperEntry) && !force) {
    result.warnings.push(
      'opencode.json already has a "viper" MCP server with different config — pass --force to overwrite',
    );
    return;
  }
  existing.mcp.viper = viperEntry;
  await fs.writeFile(target, JSON.stringify(existing, null, 2) + '\n', 'utf8');
  (isNew ? result.created : result.merged).push(target);
}

async function mergeMcpViper(
  target: string,
  templateContent: string,
  force: boolean,
  result: ApplyWritesResult,
): Promise<void> {
  const template = JSON.parse(templateContent) as McpConfig;
  const viperEntry = template.mcpServers?.viper;
  if (!viperEntry) {
    result.warnings.push('mcp template missing viper entry');
    return;
  }
  let existing: McpConfig = {};
  let isNew = true;
  if (await pathExists(target)) {
    isNew = false;
    try {
      existing = JSON.parse(await fs.readFile(target, 'utf8')) as McpConfig;
    } catch (e) {
      result.warnings.push(
        `.mcp.json could not be parsed (${(e as Error).message}); leaving it alone`,
      );
      return;
    }
  }
  existing.mcpServers ??= {};
  const current = existing.mcpServers.viper;
  if (current && !sameMcpEntry(current, viperEntry) && !force) {
    result.warnings.push(
      '.mcp.json already has a "viper" server with a different command — pass --force to overwrite',
    );
    return;
  }
  existing.mcpServers.viper = viperEntry;
  await fs.writeFile(target, JSON.stringify(existing, null, 2) + '\n', 'utf8');
  (isNew ? result.created : result.merged).push(target);
}

interface HooksFile {
  hooks?: {
    PostToolUse?: Array<{
      matcher?: string;
      hooks?: Array<{ type: string; command: string }>;
    }>;
    [k: string]: unknown;
  };
  [k: string]: unknown;
}

async function mergeClaudePostToolUse(
  target: string,
  templateContent: string,
  result: ApplyWritesResult,
): Promise<void> {
  const templateJson = JSON.parse(templateContent) as HooksFile;
  const templateBlock = templateJson.hooks?.PostToolUse?.[0];
  if (!templateBlock?.hooks?.[0]) {
    result.warnings.push('hooks template malformed; skipping');
    return;
  }

  let existing: HooksFile = {};
  let isNew = true;
  if (await pathExists(target)) {
    isNew = false;
    try {
      existing = JSON.parse(await fs.readFile(target, 'utf8')) as HooksFile;
    } catch (e) {
      result.warnings.push(
        `${target} could not be parsed (${(e as Error).message}); leaving it alone`,
      );
      return;
    }
  }

  existing.hooks ??= {};
  existing.hooks.PostToolUse ??= [];
  const block = templateBlock;
  const matcher = block.matcher;
  const templateHooks = block.hooks ?? [];
  const hookCommand = templateHooks[0].command;

  const existingBlock = existing.hooks.PostToolUse.find(
    (b) => b.matcher === matcher,
  );
  if (existingBlock) {
    existingBlock.hooks ??= [];
    const already = existingBlock.hooks.some((h) => h.command === hookCommand);
    if (!already) {
      existingBlock.hooks.push({ type: 'command', command: hookCommand });
    }
  } else {
    existing.hooks.PostToolUse.push(block);
  }

  await fs.writeFile(target, JSON.stringify(existing, null, 2) + '\n', 'utf8');
  (isNew ? result.created : result.merged).push(target);
}

interface CursorHooksFile {
  version?: number;
  hooks?: {
    postToolUse?: Array<{
      matcher?: string;
      command?: string;
      type?: string;
    }>;
    [k: string]: unknown;
  };
  [k: string]: unknown;
}

async function mergeCursorPostToolUse(
  target: string,
  templateContent: string,
  result: ApplyWritesResult,
): Promise<void> {
  const templateJson = JSON.parse(templateContent) as CursorHooksFile;
  const templateHooks = templateJson.hooks?.postToolUse;
  if (!templateHooks?.length || !templateHooks[0].command) {
    result.warnings.push('cursor hooks template malformed; skipping');
    return;
  }

  let existing: CursorHooksFile = { version: 1, hooks: {} };
  let isNew = true;
  if (await pathExists(target)) {
    isNew = false;
    try {
      existing = JSON.parse(
        await fs.readFile(target, 'utf8'),
      ) as CursorHooksFile;
    } catch (e) {
      result.warnings.push(
        `${target} could not be parsed (${(e as Error).message}); leaving it alone`,
      );
      return;
    }
  }

  existing.version = 1;
  existing.hooks ??= {};
  existing.hooks.postToolUse ??= [];

  for (const tpl of templateHooks) {
    const hookCommand = tpl.command;
    if (!hookCommand) continue;
    const matcher = tpl.matcher;
    const already = existing.hooks.postToolUse.some(
      (h) =>
        h.command === hookCommand ||
        (h.command?.includes('@viper-ai/cli') &&
          hookCommand.includes('@viper-ai/cli')),
    );
    if (!already) {
      existing.hooks.postToolUse.push({
        command: hookCommand,
        type: tpl.type ?? 'command',
        ...(matcher !== undefined ? { matcher } : {}),
      });
    }
  }

  await fs.writeFile(target, JSON.stringify(existing, null, 2) + '\n', 'utf8');
  (isNew ? result.created : result.merged).push(target);
}

function mergeAgentsMdBlock(existing: string, block: string): string {
  const start = existing.indexOf(PI_AGENTS_MD_MARKER_START);
  const end = existing.indexOf(PI_AGENTS_MD_MARKER_END);
  if (start !== -1 && end !== -1 && end > start) {
    const before = existing.slice(0, start);
    const after = existing.slice(end + PI_AGENTS_MD_MARKER_END.length);
    return `${before}${block.trimEnd()}\n${after}`.replace(/\n{3,}/g, '\n\n');
  }
  const trimmed = existing.trimEnd();
  if (!trimmed) return `${block.trimEnd()}\n`;
  return `${trimmed}\n\n${block.trimEnd()}\n`;
}

async function mergeAgentsMdViper(
  target: string,
  templateContent: string,
  force: boolean,
  result: ApplyWritesResult,
): Promise<void> {
  const block = templateContent.includes(PI_AGENTS_MD_MARKER_START)
    ? templateContent
    : `${PI_AGENTS_MD_MARKER_START}\n${templateContent.trim()}\n${PI_AGENTS_MD_MARKER_END}\n`;

  let isNew = true;
  let next = block;
  if (await pathExists(target)) {
    isNew = false;
    const existing = await fs.readFile(target, 'utf8');
    if (existing.includes(PI_AGENTS_MD_MARKER_START) && !force) {
      result.skipped.push(target);
      return;
    }
    next = mergeAgentsMdBlock(existing, block);
  }

  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, next, 'utf8');
  (isNew ? result.created : result.merged).push(target);
}

/**
 * Apply transformer output to `root`, honoring skip/force and JSON merge policies.
 */
export async function applyTargetWrites(
  root: string,
  writes: readonly TargetWrite[],
  force: boolean,
): Promise<ApplyWritesResult> {
  const result: ApplyWritesResult = {
    created: [],
    merged: [],
    skipped: [],
    warnings: [],
  };

  for (const write of writes) {
    const target = path.join(root, write.relativePath);
    if (write.merge === 'mcp-viper') {
      await mergeMcpViper(target, write.content, force, result);
    } else if (write.merge === 'mcp-opencode') {
      await mergeMcpOpencode(target, write.content, force, result);
    } else if (write.merge === 'claude-post-tool-use') {
      await mergeClaudePostToolUse(target, write.content, result);
    } else if (write.merge === 'cursor-post-tool-use') {
      await mergeCursorPostToolUse(target, write.content, result);
    } else if (write.merge === 'agents-md-viper') {
      await mergeAgentsMdViper(target, write.content, force, result);
    } else {
      await writeReplace(target, write.content, result, force);
    }
  }

  return result;
}
