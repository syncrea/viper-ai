import { V1 } from './v1';

export const VERSIONS = {
  1: V1,
} as const;

export type SupportedVersion = keyof typeof VERSIONS;

export const SUPPORTED_VERSIONS: SupportedVersion[] = (
  Object.keys(VERSIONS) as unknown as SupportedVersion[]
).map((k) => Number(k) as SupportedVersion);
