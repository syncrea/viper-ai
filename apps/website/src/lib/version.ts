import { readPackageVersion } from '@viper-ai/core';

// Walks up from the build cwd (apps/website) to the workspace root and picks
// up @viper-ai/source's version, which is bumped in lockstep with the CLI release.
const raw = readPackageVersion(process.cwd(), [
  '@viper-ai/source',
  '@syncrea/viper-cli',
]);

export const SITE_VERSION = `v${raw}`;
