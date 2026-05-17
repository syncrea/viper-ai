import {
  AGENT_IDS,
  SKILL_IDS,
  TEMPLATES,
  readTemplate,
  type AgentId,
  type SkillId,
} from '@viper-ai/templates';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { viperDir } from './paths';
import { writeState } from './state';

export interface InstallOptions {
  root: string;
  /** Skills to install. Default: all known skills. */
  skills?: SkillId[];
  /** Agents to install. Default: all known agents. */
  agents?: AgentId[];
  /** Install the PostToolUse validation hook. */
  withHooks?: boolean;
  /** Make the hook block-on-error (replace `|| true` with `; exit $?`). */
  strictHooks?: boolean;
  /**
   * Overwrite existing files (skills, agents, .viper/.gitignore) and any
   * differing `.mcp.json` viper entry. Default: false (skip existing files).
   */
  force?: boolean;
}

export interface InstallResult {
  created: string[];
  merged: string[];
  skipped: string[];
  warnings: string[];
}

const GITIGNORE_LINE = '.viper/**/.viper-runtime/';
const DOCS_VIPER_GITIGNORE = `.viper-runtime/\n.cache/\nspikes/\n`;

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function writeFile(
  target: string,
  content: string,
  result: InstallResult,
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

async function installSkills(
  root: string,
  skills: SkillId[],
  result: InstallResult,
  force: boolean,
): Promise<void> {
  for (const id of skills) {
    const rel = TEMPLATES.skills[id];
    const content = await readTemplate(rel);
    const target = path.join(root, '.claude', 'skills', id, 'SKILL.md');
    await writeFile(target, content, result, force);
  }
}

async function installAgents(
  root: string,
  agents: AgentId[],
  result: InstallResult,
  force: boolean,
): Promise<void> {
  for (const id of agents) {
    const rel = TEMPLATES.agents[id];
    const content = await readTemplate(rel);
    const target = path.join(root, '.claude', 'agents', `${id}.md`);
    await writeFile(target, content, result, force);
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

async function mergeMcp(
  root: string,
  force: boolean,
  result: InstallResult,
): Promise<void> {
  const target = path.join(root, '.mcp.json');
  const template = JSON.parse(
    await readTemplate(TEMPLATES.mcp.config),
  ) as McpConfig;
  const viperEntry = template.mcpServers?.viper;
  if (!viperEntry) {
    result.warnings.push(`mcp template missing viper entry`);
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
      `.mcp.json already has a "viper" server with a different command — pass --force to overwrite`,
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

async function mergeHooks(
  root: string,
  strict: boolean,
  result: InstallResult,
): Promise<void> {
  const target = path.join(root, '.claude', 'settings.local.json');
  const raw = await readTemplate(TEMPLATES.hooks.settings);
  const templateJson = JSON.parse(raw) as HooksFile;
  const templateBlock = templateJson.hooks?.PostToolUse?.[0];
  if (!templateBlock?.hooks?.[0]) {
    result.warnings.push('hooks template malformed; skipping');
    return;
  }
  if (strict) {
    templateBlock.hooks[0].command = templateBlock.hooks[0].command.replace(
      / \|\| true$/,
      '; exit $?',
    );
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

  // Find an existing entry with the same matcher; if our command is already
  // present, no-op. Otherwise append our command into that block, or insert a
  // new block if the matcher isn't there yet.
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

async function appendRootGitignore(
  root: string,
  result: InstallResult,
): Promise<void> {
  const target = path.join(root, '.gitignore');
  let existing = '';
  if (await pathExists(target)) {
    existing = await fs.readFile(target, 'utf8');
  }
  if (existing.split('\n').some((l) => l.trim() === GITIGNORE_LINE)) {
    return;
  }
  const sep = existing.length === 0 || existing.endsWith('\n') ? '' : '\n';
  const next = `${existing}${sep}${GITIGNORE_LINE}\n`;
  await fs.writeFile(target, next, 'utf8');
  result.merged.push(target);
}

async function installViperState(
  root: string,
  result: InstallResult,
  force: boolean,
): Promise<void> {
  const target = path.join(viperDir(root), '.gitignore');
  await writeFile(target, DOCS_VIPER_GITIGNORE, result, force);
  await writeState(root, {});
  result.created.push(path.join(viperDir(root), '.viper-state.json'));
}

export async function installViper(
  opts: InstallOptions,
): Promise<InstallResult> {
  const result: InstallResult = {
    created: [],
    merged: [],
    skipped: [],
    warnings: [],
  };
  const skills = opts.skills ?? SKILL_IDS;
  const agents = opts.agents ?? AGENT_IDS;

  const force = opts.force ?? false;
  await installSkills(opts.root, skills, result, force);
  await installAgents(opts.root, agents, result, force);
  await mergeMcp(opts.root, force, result);
  if (opts.withHooks) {
    await mergeHooks(opts.root, opts.strictHooks ?? false, result);
  }
  await installViperState(opts.root, result, force);
  await appendRootGitignore(opts.root, result);

  return result;
}
