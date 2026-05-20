import type {
  ApplyWritesResult,
  TargetWrite,
  ViperRcArtifact,
  ViperRcUninstallKind,
} from '@viper-ai/harness';
import * as path from 'node:path';

function skillDirFromSkillFile(relativePath: string): string | undefined {
  const m = relativePath.match(/^(.+\/skills\/[^/]+)\/SKILL\.md$/);
  return m?.[1];
}

function artifactFromWrite(write: TargetWrite): ViperRcArtifact {
  let uninstall: ViperRcUninstallKind;
  let recordPath = write.relativePath;

  if (write.merge === 'mcp-viper') {
    uninstall = 'mcp-viper';
  } else if (write.merge === 'claude-post-tool-use') {
    uninstall = 'claude-post-tool-use';
  } else if (write.merge === 'cursor-post-tool-use') {
    uninstall = 'cursor-post-tool-use';
  } else {
    const skillDir = skillDirFromSkillFile(write.relativePath);
    if (skillDir) {
      recordPath = skillDir;
      uninstall = 'directory';
    } else {
      uninstall = 'file';
    }
  }

  return { path: recordPath, uninstall };
}

function relPath(root: string, absolute: string): string {
  return path.relative(root, absolute).split(path.sep).join('/');
}

/**
 * Build manifest artifact entries for writes that were created or merged (not skipped).
 */
export function manifestArtifactsFromWrites(
  root: string,
  writes: readonly TargetWrite[],
  applied: ApplyWritesResult,
): ViperRcArtifact[] {
  const touched = new Set(
    [...applied.created, ...applied.merged].map((p) => relPath(root, p)),
  );
  const out: ViperRcArtifact[] = [];
  const seen = new Set<string>();

  for (const write of writes) {
    const rel = write.relativePath;
    const skillDir = skillDirFromSkillFile(rel);
    const wasApplied =
      touched.has(rel) ||
      (skillDir !== undefined && touched.has(skillDir)) ||
      (skillDir !== undefined &&
        [...touched].some((t) => t.startsWith(`${skillDir}/`)));
    if (!wasApplied) continue;

    const artifact = artifactFromWrite(write);
    const key = `${artifact.uninstall}:${artifact.path}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(artifact);
  }

  return out;
}

export function dedupeManifestArtifacts(
  artifacts: readonly ViperRcArtifact[],
): ViperRcArtifact[] {
  const seen = new Set<string>();
  const out: ViperRcArtifact[] = [];
  for (const artifact of artifacts) {
    const key = `${artifact.uninstall}:${artifact.path}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(artifact);
  }
  return out;
}

/** Relative paths touched by apply (created or merged). */
export function relativeTouchedPaths(
  root: string,
  applied: ApplyWritesResult,
): string[] {
  return [...applied.created, ...applied.merged].map((p) => relPath(root, p));
}
