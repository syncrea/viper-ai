import type { HarnessArtifact } from './types';
import type { TargetWrite } from './transform';
import type { AgentToolId } from './types';

/**
 * Emit a single `.agents/skills/` tree only for the Claude Code + Cursor pair.
 *
 * Pi and OpenCode also index `.agents/skills/` (and OpenCode walks `.claude/skills/`
 * too). Including compat when they are selected causes skill-ID collisions and
 * duplicate discovery — see harness README "Multi-target overlap".
 */
export function shouldEmitAgentsCompatSkills(
  targets: readonly AgentToolId[],
): boolean {
  const set = new Set(targets);
  if (!set.has('claude-code') || !set.has('cursor')) return false;
  if (set.has('pi') || set.has('opencode')) return false;
  return true;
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
