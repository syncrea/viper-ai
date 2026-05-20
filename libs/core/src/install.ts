import {
  agentsCompatSkillWrites,
  applyTargetWrites,
  claudeCodeTransformer,
  getTransformerForTarget,
  shouldEmitAgentsCompatSkills,
  VIPERRC_FILENAME,
  ViperRcSchema,
  type AgentToolId,
  type ApplyWritesResult,
  type ViperRcArtifact,
} from '@viper-ai/harness';
import type { AgentId, SkillId } from '@viper-ai/templates';
import { loadViperBundle } from '@viper-ai/templates';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import {
  dedupeManifestArtifacts,
  manifestArtifactsFromWrites,
  relativeTouchedPaths,
} from './install-manifest';
import { viperDir } from './paths';
import { writeState } from './state';
import { assertTransformersAvailable } from './targets';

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
  /**
   * Explicit agent tools to install (greenfield multi-target).
   * Omit for legacy Claude-only default (no `.viperrc.json`).
   */
  targets?: AgentToolId[];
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

function mergeApplyResult(
  target: InstallResult,
  source: ApplyWritesResult,
): void {
  target.created.push(...source.created);
  target.merged.push(...source.merged);
  target.skipped.push(...source.skipped);
  target.warnings.push(...source.warnings);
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

async function writeViperRc(
  root: string,
  targets: AgentToolId[],
  artifacts: ViperRcArtifact[],
  compatPaths: string[] | undefined,
  result: InstallResult,
): Promise<void> {
  const manifest = ViperRcSchema.parse({
    schema: 1,
    targets,
    installedAt: new Date().toISOString(),
    compatPaths: compatPaths?.length ? compatPaths : undefined,
    artifacts,
  });
  const target = path.join(root, VIPERRC_FILENAME);
  const exists = await pathExists(target);
  await fs.writeFile(target, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  if (exists) {
    result.merged.push(target);
  } else {
    result.created.push(target);
  }
}

async function installClaudeOnly(opts: InstallOptions): Promise<InstallResult> {
  const result: InstallResult = {
    created: [],
    merged: [],
    skipped: [],
    warnings: [],
  };
  const force = opts.force ?? false;

  const bundle = await loadViperBundle({
    skills: opts.skills,
    agents: opts.agents,
    includeHooks: opts.withHooks ?? false,
  });
  const writes = claudeCodeTransformer(bundle, {
    root: opts.root,
    target: 'claude-code',
    force,
    withHooks: opts.withHooks,
    strictHooks: opts.strictHooks,
    skillIds: opts.skills,
    agentIds: opts.agents,
  });
  mergeApplyResult(result, await applyTargetWrites(opts.root, writes, force));

  await installViperState(opts.root, result, force);
  await appendRootGitignore(opts.root, result);

  return result;
}

function multiTargetOverlapWarnings(
  targets: readonly AgentToolId[],
): string[] {
  const set = new Set(targets);
  if (set.size <= 1) return [];

  const warnings: string[] = [];

  if (set.has('opencode')) {
    warnings.push(
      'OpenCode discovers skills from `.opencode/skills/`, `.claude/skills/`, and `.agents/skills/` along the repo tree. VIPER phase skills appear in the skill tool (/skills), not as `/name` slash commands unless you add `.opencode/commands/*.md`.',
    );
  }

  if (set.has('pi') && (set.has('claude-code') || set.has('cursor'))) {
    warnings.push(
      'Pi and the Claude+Cursor compat layer both use overlapping skill discovery paths. Compat `.agents/skills/` is omitted when Pi or OpenCode is selected; each tool gets its own skill tree.',
    );
  }

  if (set.has('claude-code')) {
    warnings.push(
      'Claude Code discovers `.claude/skills/` from the current directory up to the git root. A VIPER install in a subfolder (e.g. tmp/) can stack with skills already installed at the repo root — use one install root or uninstall the other copy.',
    );
  }

  return warnings;
}

async function installWithTargets(
  opts: InstallOptions & { targets: AgentToolId[] },
): Promise<InstallResult> {
  const { targets } = opts;
  assertTransformersAvailable(targets);

  const result: InstallResult = {
    created: [],
    merged: [],
    skipped: [],
    warnings: [...multiTargetOverlapWarnings(targets)],
  };
  const force = opts.force ?? false;
  const manifestArtifacts: ViperRcArtifact[] = [];
  let compatPaths: string[] | undefined;

  const bundle = await loadViperBundle({
    skills: opts.skills,
    agents: opts.agents,
    includeHooks: opts.withHooks ?? false,
  });

  const compatSkillEmit = shouldEmitAgentsCompatSkills(targets);

  if (compatSkillEmit) {
    const compatWrites = agentsCompatSkillWrites(bundle, opts.skills);
    const applied = await applyTargetWrites(opts.root, compatWrites, force);
    mergeApplyResult(result, applied);
    compatPaths = relativeTouchedPaths(opts.root, applied);
    manifestArtifacts.push(
      ...manifestArtifactsFromWrites(opts.root, compatWrites, applied),
    );
  }

  for (const target of targets) {
    const transformer = getTransformerForTarget(target);
    const writes = transformer(bundle, {
      root: opts.root,
      target,
      force,
      withHooks: opts.withHooks,
      strictHooks: opts.strictHooks,
      skillIds: opts.skills,
      agentIds: opts.agents,
      skipSkillEmit: compatSkillEmit && target === 'cursor',
    });
    const applied = await applyTargetWrites(opts.root, writes, force);
    mergeApplyResult(result, applied);
    manifestArtifacts.push(
      ...manifestArtifactsFromWrites(opts.root, writes, applied),
    );
  }

  await installViperState(opts.root, result, force);
  await appendRootGitignore(opts.root, result);
  await writeViperRc(
    opts.root,
    targets,
    dedupeManifestArtifacts(manifestArtifacts),
    compatPaths,
    result,
  );

  return result;
}

export async function installViper(
  opts: InstallOptions,
): Promise<InstallResult> {
  const targets = opts.targets;
  if (targets && targets.length > 0) {
    return installWithTargets({ ...opts, targets });
  }
  return installClaudeOnly(opts);
}
