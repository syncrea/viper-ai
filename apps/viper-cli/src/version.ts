import { readPackageVersion } from '@viper-ai/core';

/** Resolved from apps/viper-cli/package.json, or apps/viper-cli/dist when packaged. */
export const CLI_VERSION = readPackageVersion(__dirname, [
  '@viper-ai/viper-cli',
  '@viper-ai/cli',
]);
