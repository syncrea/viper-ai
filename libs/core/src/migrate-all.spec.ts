import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { migrateAll } from './migrate-all';

const V1_DOC = (phase: string, idea: string) => `---
viper:
  schema: 1
  phase: ${phase}
  idea: ${idea}
  status: draft
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---

## Summary
S
`;

const V99_DOC = `---
viper:
  schema: 99
  phase: vision
  idea: 002-future
  status: draft
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---
`;

async function setup(): Promise<string> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-migrate-'));
  const d1 = path.join(root, '.viper/001-clean');
  await fs.mkdir(d1, { recursive: true });
  await fs.writeFile(path.join(d1, 'vision.md'), V1_DOC('vision', '001-clean'));
  const d2 = path.join(root, '.viper/002-future');
  await fs.mkdir(d2, { recursive: true });
  await fs.writeFile(path.join(d2, 'vision.md'), V99_DOC);
  return root;
}

describe('migrateAll', () => {
  it('reports v1 docs as ok with no changes', async () => {
    const root = await setup();
    const result = await migrateAll({ root });
    const clean = result.files.find((f) => f.path.includes('001-clean'));
    expect(clean?.fromVersion).toBe(1);
    expect(clean?.changed).toBe(false);
    expect(clean?.errors).toEqual([]);
  });

  it('flags future-version docs as errors', async () => {
    const root = await setup();
    const result = await migrateAll({ root });
    const future = result.files.find((f) => f.path.includes('002-future'));
    expect(future?.errors.length).toBeGreaterThan(0);
    expect(future?.errors[0]).toMatch(/newer than CLI target/);
  });

  it('totals are consistent', async () => {
    const root = await setup();
    const result = await migrateAll({ root });
    expect(result.totals.ok).toBe(1);
    expect(result.totals.errors).toBe(1);
    expect(result.totals.changed).toBe(0);
  });

  it('returns empty totals when no ideas exist', async () => {
    const root = await fs.mkdtemp(
      path.join(os.tmpdir(), 'viper-migrate-empty-'),
    );
    const result = await migrateAll({ root });
    expect(result.files).toEqual([]);
    expect(result.totals.ok).toBe(0);
  });
});
