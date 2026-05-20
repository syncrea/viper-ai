import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { HarnessArtifact } from '../types';

const defaultTemplatesRoot = path.join(
  __dirname,
  '../../../core/src/templates/files',
);

async function readTemplateFile(
  templatesRoot: string,
  rel: string,
): Promise<string> {
  return fs.readFile(path.join(templatesRoot, rel), 'utf8');
}

/**
 * Test-only loader for VIPER template files on disk (avoids a package dependency
 * from harness → templates, which would cycle with templates → harness).
 */
export async function loadViperBundleForTests(
  opts: {
    readonly templatesRoot?: string;
    readonly includeHooks?: boolean;
  } = {},
): Promise<HarnessArtifact[]> {
  const root = opts.templatesRoot ?? defaultTemplatesRoot;
  const artifacts: HarnessArtifact[] = [];

  const skills = [
    'viper',
    'viper-1-vision',
    'viper-2-investigate',
    'viper-3-plan',
    'viper-4-execute',
    'viper-5-review',
  ] as const;

  for (const id of skills) {
    const content = await readTemplateFile(root, `skills/${id}/SKILL.md`);
    artifacts.push({
      id,
      kind: 'skill',
      sourcePath: `artifacts/skills/${id}/SKILL.md`,
      content,
    });
  }

  const agents = [
    'viper-ideator',
    'viper-investigator',
    'viper-executor',
  ] as const;

  for (const id of agents) {
    const content = await readTemplateFile(root, `agents/${id}.md`);
    artifacts.push({
      id,
      kind: 'subagent',
      sourcePath: `artifacts/subagents/${id}.md`,
      content,
    });
  }

  const mcp = await readTemplateFile(root, 'mcp/mcp.json');
  artifacts.push({
    id: 'viper',
    kind: 'mcp',
    sourcePath: 'artifacts/mcp/viper.json',
    content: mcp,
  });

  if (opts.includeHooks) {
    const hooks = await readTemplateFile(root, 'hooks/settings.local.json');
    artifacts.push({
      id: 'validate-on-edit',
      kind: 'hook',
      sourcePath: 'artifacts/hooks/validate-on-edit.json',
      content: hooks,
    });
  }

  return artifacts;
}
