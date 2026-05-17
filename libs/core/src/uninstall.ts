import { AGENT_IDS, SKILL_IDS } from '@viper-ai/templates';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { viperDir } from './paths';

export interface UninstallOptions {
  root: string;
  /** Leave .viper/ on disk. Default true (don't delete artifacts). */
  keepDocs?: boolean;
  /** Also wipe the PostToolUse hook entry from settings.local.json. */
  withHooks?: boolean;
}

export interface UninstallResult {
  removed: string[];
  mutated: string[];
  skipped: string[];
  warnings: string[];
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function removeIfPresent(
  target: string,
  result: UninstallResult,
): Promise<void> {
  if (!(await pathExists(target))) {
    result.skipped.push(target);
    return;
  }
  await fs.rm(target, { recursive: true, force: true });
  result.removed.push(target);
}

interface McpConfig {
  mcpServers?: Record<string, unknown>;
  [k: string]: unknown;
}

async function removeMcpEntry(
  root: string,
  result: UninstallResult,
): Promise<void> {
  const target = path.join(root, '.mcp.json');
  if (!(await pathExists(target))) {
    result.skipped.push(target);
    return;
  }
  let parsed: McpConfig;
  try {
    parsed = JSON.parse(await fs.readFile(target, 'utf8')) as McpConfig;
  } catch (e) {
    result.warnings.push(
      `${target} could not be parsed (${(e as Error).message}); leaving it alone`,
    );
    return;
  }
  if (!parsed.mcpServers || !('viper' in parsed.mcpServers)) {
    result.skipped.push(target);
    return;
  }
  delete parsed.mcpServers.viper;
  if (Object.keys(parsed.mcpServers).length === 0) {
    delete parsed.mcpServers;
  }
  if (Object.keys(parsed).length === 0) {
    await fs.rm(target, { force: true });
    result.removed.push(target);
    return;
  }
  await fs.writeFile(target, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
  result.mutated.push(target);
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

async function removeHookEntry(
  root: string,
  result: UninstallResult,
): Promise<void> {
  const target = path.join(root, '.claude', 'settings.local.json');
  if (!(await pathExists(target))) {
    result.skipped.push(target);
    return;
  }
  let parsed: HooksFile;
  try {
    parsed = JSON.parse(await fs.readFile(target, 'utf8')) as HooksFile;
  } catch (e) {
    result.warnings.push(
      `${target} could not be parsed (${(e as Error).message}); leaving it alone`,
    );
    return;
  }
  const blocks = parsed.hooks?.PostToolUse;
  if (!blocks?.length) {
    result.skipped.push(target);
    return;
  }
  let changed = false;
  for (const block of blocks) {
    if (!block.hooks) continue;
    const before = block.hooks.length;
    block.hooks = block.hooks.filter(
      (h) => !h.command.includes('@viper-ai/cli'),
    );
    if (block.hooks.length !== before) changed = true;
  }
  const hooks = parsed.hooks ?? {};
  hooks.PostToolUse = blocks.filter((b) => (b.hooks?.length ?? 0) > 0);
  if (hooks.PostToolUse.length === 0) {
    delete hooks.PostToolUse;
    if (Object.keys(hooks).length === 0) delete parsed.hooks;
  }
  if (!changed) {
    result.skipped.push(target);
    return;
  }
  if (Object.keys(parsed).length === 0) {
    await fs.rm(target, { force: true });
    result.removed.push(target);
    return;
  }
  await fs.writeFile(target, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
  result.mutated.push(target);
}

async function stripGitignoreLine(
  root: string,
  result: UninstallResult,
): Promise<void> {
  const target = path.join(root, '.gitignore');
  if (!(await pathExists(target))) return;
  const raw = await fs.readFile(target, 'utf8');
  const wanted = '.viper/**/.viper-runtime/';
  const next = raw
    .split('\n')
    .filter((line) => line.trim() !== wanted)
    .join('\n');
  if (next === raw) return;
  await fs.writeFile(target, next, 'utf8');
  result.mutated.push(target);
}

export async function uninstallViper(
  opts: UninstallOptions,
): Promise<UninstallResult> {
  const result: UninstallResult = {
    removed: [],
    mutated: [],
    skipped: [],
    warnings: [],
  };

  for (const id of SKILL_IDS) {
    await removeIfPresent(
      path.join(opts.root, '.claude', 'skills', id),
      result,
    );
  }
  for (const id of AGENT_IDS) {
    await removeIfPresent(
      path.join(opts.root, '.claude', 'agents', `${id}.md`),
      result,
    );
  }
  await removeMcpEntry(opts.root, result);
  if (opts.withHooks !== false) {
    await removeHookEntry(opts.root, result);
  }
  await stripGitignoreLine(opts.root, result);

  if (opts.keepDocs === false) {
    await removeIfPresent(viperDir(opts.root), result);
  } else {
    result.skipped.push(
      `${viperDir(opts.root)} (kept; pass --no-keep-docs to delete)`,
    );
  }

  return result;
}
