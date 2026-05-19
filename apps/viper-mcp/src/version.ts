import { readPackageVersion } from '@viper-ai/core';

/** Resolved from apps/viper-mcp/package.json, or dist/publish when bundled. */
export const VIPER_MCP_VERSION = readPackageVersion(__dirname, [
  '@viper-ai/viper-mcp',
  '@viper-ai/cli',
]);
