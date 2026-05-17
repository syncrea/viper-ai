import {
  CURRENT_SCHEMA_VERSION,
  migrate,
  PHASES,
  type Phase,
} from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import { parse as parseYaml } from 'yaml';
import { listIdeaDirs } from './ideas';
import { phaseFile } from './paths';

export interface MigrationOutcome {
  path: string;
  /** Schema version found in the file, or undefined if frontmatter was unparseable. */
  fromVersion?: number;
  toVersion: number;
  changed: boolean;
  errors: string[];
}

export interface MigrateAllResult {
  files: MigrationOutcome[];
  totals: { ok: number; changed: number; errors: number };
}

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

interface FrontmatterSplit {
  text: string;
  bodyOffset: number;
}

function splitFrontmatter(raw: string): FrontmatterSplit | null {
  const m = FRONTMATTER_RE.exec(raw);
  if (!m) return null;
  return { text: m[1], bodyOffset: m[0].length };
}

function readVersion(parsed: unknown): number | undefined {
  if (!parsed || typeof parsed !== 'object') return undefined;
  const viper = (parsed as { viper?: unknown }).viper;
  if (!viper || typeof viper !== 'object') return undefined;
  const schema = (viper as { schema?: unknown }).schema;
  return typeof schema === 'number' ? schema : undefined;
}

async function processFile(
  filePath: string,
  dryRun: boolean,
): Promise<MigrationOutcome> {
  const outcome: MigrationOutcome = {
    path: filePath,
    toVersion: CURRENT_SCHEMA_VERSION,
    changed: false,
    errors: [],
  };
  let raw: string;
  try {
    raw = await fs.readFile(filePath, 'utf8');
  } catch (e) {
    outcome.errors.push(`Read failed: ${(e as Error).message}`);
    return outcome;
  }
  const split = splitFrontmatter(raw);
  if (!split) {
    outcome.errors.push('No YAML frontmatter found');
    return outcome;
  }
  let parsed: unknown;
  try {
    parsed = parseYaml(split.text);
  } catch (e) {
    outcome.errors.push(`YAML parse error: ${(e as Error).message}`);
    return outcome;
  }
  outcome.fromVersion = readVersion(parsed);

  const result = migrate(parsed, filePath);
  if (!result.ok) {
    for (const err of result.errors) outcome.errors.push(err.message);
    return outcome;
  }

  // v1 is current and migrate is a passthrough — no rewrite needed.
  // When v2+ ships and migrate transforms content, this is where we'd
  // re-serialize the frontmatter (preserving the body) and write back.
  if (outcome.fromVersion === CURRENT_SCHEMA_VERSION) {
    return outcome;
  }

  outcome.changed = true;
  if (!dryRun) {
    // Placeholder: write-back would happen here for v2+. For v1 we never
    // reach this branch because fromVersion === CURRENT_SCHEMA_VERSION.
    outcome.errors.push(
      `Migration from v${outcome.fromVersion} → v${CURRENT_SCHEMA_VERSION} is recognized but no writer is registered yet`,
    );
    outcome.changed = false;
  }
  return outcome;
}

export interface MigrateAllOptions {
  root: string;
  dryRun?: boolean;
}

export async function migrateAll(
  opts: MigrateAllOptions,
): Promise<MigrateAllResult> {
  const ideas = await listIdeaDirs(opts.root);
  const files: MigrationOutcome[] = [];
  for (const idea of ideas) {
    for (const phase of PHASES) {
      const p = phaseFile(opts.root, idea.dirName, phase as Phase);
      try {
        await fs.access(p);
      } catch {
        continue;
      }
      files.push(await processFile(p, opts.dryRun ?? false));
    }
  }
  const totals = {
    ok: files.filter((f) => !f.errors.length && !f.changed).length,
    changed: files.filter((f) => f.changed).length,
    errors: files.filter((f) => f.errors.length).length,
  };
  return { files, totals };
}
