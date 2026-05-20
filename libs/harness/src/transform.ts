import type { AgentToolId } from './types';
import type { HarnessArtifact } from './types';

/** Runtime context passed to each target transformer. */
export interface TransformContext {
  readonly root: string;
  readonly target: AgentToolId;
  /** Overwrite existing files and merge keys when content differs. */
  readonly force: boolean;
  /** Claude Code: emit validate-on-edit hook merge. */
  readonly withHooks?: boolean;
  readonly strictHooks?: boolean;
  /** Subset of skill IDs to emit (default: all skills in the bundle). */
  readonly skillIds?: readonly string[];
  /** Subset of subagent IDs to emit (default: all agents in the bundle). */
  readonly agentIds?: readonly string[];
  /** When true, skills were emitted to `.agents/skills/` compat — skip per-tool skill paths. */
  readonly skipSkillEmit?: boolean;
}

/** JSON merge strategy when writing `relativePath`. */
export type TargetWriteMerge =
  | 'mcp-viper'
  | 'mcp-opencode'
  | 'claude-post-tool-use'
  | 'cursor-post-tool-use'
  | 'agents-md-viper';

/** One filesystem write (or merge) the transformer intends to perform. */
export interface TargetWrite {
  /** Path relative to `ctx.root`. */
  readonly relativePath: string;
  readonly content: string;
  /** Merge policy for JSON targets (omit for plain file replace). */
  readonly merge?: TargetWriteMerge;
}

export type TransformFn = (
  artifacts: readonly HarnessArtifact[],
  ctx: TransformContext,
) => readonly TargetWrite[];
