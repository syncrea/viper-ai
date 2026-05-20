import { z } from 'zod';
import { AGENT_TOOL_IDS } from './types';

/** How `viper uninstall` should remove a recorded path. */
export const VIPERRC_UNINSTALL_KINDS = [
  'file',
  'directory',
  'mcp-viper',
  'claude-post-tool-use',
  'cursor-post-tool-use',
] as const;

export type ViperRcUninstallKind = (typeof VIPERRC_UNINSTALL_KINDS)[number];

export const ViperRcArtifactSchema = z.object({
  /** Path relative to the project root. */
  path: z.string().min(1),
  uninstall: z.enum(VIPERRC_UNINSTALL_KINDS),
});

export type ViperRcArtifact = z.infer<typeof ViperRcArtifactSchema>;

export const ViperRcSchema = z.object({
  schema: z.literal(1),
  targets: z.array(z.enum(AGENT_TOOL_IDS)).min(1),
  installedAt: z.string().datetime(),
  /** Shared `.agents/skills/` tree when Claude + Cursor are both targeted. */
  compatPaths: z.array(z.string().min(1)).optional(),
  artifacts: z.array(ViperRcArtifactSchema),
});

export type ViperRc = z.infer<typeof ViperRcSchema>;

export const VIPERRC_FILENAME = '.viperrc.json';
