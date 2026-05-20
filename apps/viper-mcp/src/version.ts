import { readPackageVersion } from '@viper-ai/core';

/** Resolved from apps/viper-mcp/package.json, or apps/viper-mcp/dist when packaged. */
export const VIPER_MCP_VERSION = readPackageVersion(__dirname, [
  '@viper-ai/viper-mcp',
  '@viper-ai/mcp',
]);
