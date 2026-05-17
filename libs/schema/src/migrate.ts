import { CURRENT_SCHEMA_VERSION } from './frontmatter';
import type { ValidationError } from './errors';

export type Migrator = (input: unknown) => unknown;

/**
 * Each entry migrates FROM the keyed version to the next.
 * Empty for v1; future versions append here.
 */
const migrations: Record<number, Migrator> = {
  // 1: (input) => transformV1toV2(input),
};

export interface MigrateResult {
  ok: boolean;
  migrated: unknown;
  errors: ValidationError[];
}

function readSchemaVersion(raw: unknown): number | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const viper = (raw as { viper?: unknown }).viper;
  if (!viper || typeof viper !== 'object') return undefined;
  const schema = (viper as { schema?: unknown }).schema;
  return typeof schema === 'number' ? schema : undefined;
}

export function migrate(
  raw: unknown,
  path: string,
  targetVersion: number = CURRENT_SCHEMA_VERSION,
): MigrateResult {
  const errors: ValidationError[] = [];
  const version = readSchemaVersion(raw);

  if (version === undefined) {
    errors.push({
      code: 'SCHEMA_VERSION_UNKNOWN',
      path,
      message: 'Missing viper.schema version in frontmatter',
    });
    return { ok: false, migrated: raw, errors };
  }

  if (version > targetVersion) {
    errors.push({
      code: 'SCHEMA_VERSION_UNKNOWN',
      path,
      message: `Document schema v${version} is newer than CLI target v${targetVersion}`,
      hint: 'Upgrade the viper CLI',
    });
    return { ok: false, migrated: raw, errors };
  }

  let current: unknown = raw;
  for (let v = version; v < targetVersion; v++) {
    const fn = migrations[v];
    if (!fn) {
      errors.push({
        code: 'SCHEMA_VERSION_UNKNOWN',
        path,
        message: `No migrator registered for v${v} → v${v + 1}`,
      });
      return { ok: false, migrated: current, errors };
    }
    current = fn(current);
  }

  return { ok: true, migrated: current, errors };
}
