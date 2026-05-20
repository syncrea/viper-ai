import type { HarnessArtifact } from './types';
import type { TargetWrite } from './transform';
import type { AgentToolId } from './types';

/**
 * When both Claude Code and Cursor are selected, emit skills once under
 * `.agents/skills/` so Cursor does not need a duplicate compat tree later.
 */
export function shouldEmitAgentsCompatSkills(
  targets: readonly AgentToolId[],
): boolean {
  const set = new Set(targets);
  return set.has('claude-code') && set.has('cursor');
}

/** Skill writes for the shared `.agents/skills/<id>/SKILL.md` compat layer. */
export function agentsCompatSkillWrites(
  artifacts: readonly HarnessArtifact[],
  skillIds?: readonly string[],
): readonly TargetWrite[] {
  const writes: TargetWrite[] = [];
  for (const artifact of artifacts) {
    if (
      artifact.kind === 'skill' &&
      (!skillIds || skillIds.includes(artifact.id))
    ) {
      writes.push({
        relativePath: `.agents/skills/${artifact.id}/SKILL.md`,
        content: artifact.content,
      });
    }
  }
  return writes;
}
