import type { HarnessArtifact } from '../types';
import type { TargetWrite, TransformContext, TransformFn } from '../transform';

/** Markers for idempotent AGENTS.md instruction merge (Pi reads AGENTS.md / SYSTEM.md). */
export const PI_AGENTS_MD_MARKER_START = '<!-- viper:harness:start -->';
export const PI_AGENTS_MD_MARKER_END = '<!-- viper:harness:end -->';

/** Block appended or updated in repo-root `AGENTS.md` when targeting Pi. */
export const PI_AGENTS_MD_BLOCK = `${PI_AGENTS_MD_MARKER_START}
## VIPER

Phase skills are installed under \`.pi/skills/\`. Use \`/viper\` and \`/viper-1-vision\` through \`/viper-5-review\` for the phased workflow.
${PI_AGENTS_MD_MARKER_END}
`;

/**
 * Maps VHF skills to Pi paths. Subagents and MCP are skipped (no native Pi repo artifacts).
 * Repo instructions merge into `AGENTS.md` per investigation emit table.
 */
export const piTransformer: TransformFn = (
  artifacts: readonly HarnessArtifact[],
  ctx: TransformContext,
): readonly TargetWrite[] => {
  const writes: TargetWrite[] = [];

  for (const artifact of artifacts) {
    if (
      artifact.kind === 'skill' &&
      (!ctx.skillIds || ctx.skillIds.includes(artifact.id))
    ) {
      writes.push({
        relativePath: `.pi/skills/${artifact.id}/SKILL.md`,
        content: artifact.content,
      });
    } else if (artifact.kind === 'instruction') {
      writes.push({
        relativePath: 'AGENTS.md',
        content: artifact.content,
        merge: 'agents-md-viper',
      });
    }
  }

  if (!writes.some((w) => w.relativePath === 'AGENTS.md')) {
    writes.push({
      relativePath: 'AGENTS.md',
      content: PI_AGENTS_MD_BLOCK,
      merge: 'agents-md-viper',
    });
  }

  return writes;
};
