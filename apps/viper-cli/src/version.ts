import { readPackageVersion } from '@viper-ai/core';

/** Resolved from apps/viper-cli/package.json, or dist/publish when bundled. */
export const CLI_VERSION = readPackageVersion(__dirname, [
  '@viper-ai/viper-cli',
  '@viper-ai/cli',
]);
