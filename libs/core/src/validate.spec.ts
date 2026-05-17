import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { validatePath } from './validate';
import { phaseFile } from './paths';

const VALID_VISION = (idea: string, status = 'complete') => `---
viper:
  schema: 1
  phase: vision
  idea: ${idea}
  status: ${status}
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---

## Summary
S
## Problem & Motivation
P
## Explored Variants
V
## Selected Direction
D
## Key Decisions
K
## Open Questions for Next Phase
Q
## References
R
`;

const VALID_INVESTIGATION = (idea: string) => `---
viper:
  schema: 1
  phase: investigation
  idea: ${idea}
  status: draft
  created: 2026-05-17T10:00:00Z
  updated: 2026-05-17T10:00:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream:
    - .viper/${idea}/vision.md
  tags: []
---

## Vocabulary
V
## Current State
C
## Constraints & Dependencies
D
## External Dependencies
E
## Risks & Unknowns
R
## Recommendations for Plan
P
`;

async function mkRoot(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-validate-'));
}

async function writeIdea(
  root: string,
  dirName: string,
  files: Record<string, string>,
): Promise<void> {
  const dir = path.join(root, '.viper', dirName);
  await fs.mkdir(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    await fs.writeFile(path.join(dir, name), content);
  }
}

describe('validatePath', () => {
  it('reports ok for a clean idea', async () => {
    const root = await mkRoot();
    await writeIdea(root, '001-clean', {
      'vision.md': VALID_VISION('001-clean'),
    });
    const result = await validatePath({ root });
    expect(result.ok).toBe(true);
    expect(result.totals.errors).toBe(0);
  });

  it('flags PHASE_DIR_MISMATCH when frontmatter.idea ≠ dir', async () => {
    const root = await mkRoot();
    await writeIdea(root, '001-actual', {
      'vision.md': VALID_VISION('001-different'),
    });
    const result = await validatePath({ root });
    expect(
      result.files.some((f) =>
        f.errors.some((e) => e.code === 'PHASE_DIR_MISMATCH'),
      ),
    ).toBe(true);
  });

  it('flags PHASE_DIR_MISMATCH when frontmatter.phase ≠ filename', async () => {
    const root = await mkRoot();
    await writeIdea(root, '001-test', {
      'plan.md': VALID_VISION('001-test'),
    });
    const result = await validatePath({ root });
    expect(
      result.files.some((f) =>
        f.errors.some((e) => e.code === 'PHASE_DIR_MISMATCH'),
      ),
    ).toBe(true);
  });

  it('flags UPSTREAM_NOT_FOUND when declared upstream is missing', async () => {
    const root = await mkRoot();
    await writeIdea(root, '001-test', {
      'investigation.md': VALID_INVESTIGATION('001-test'),
    });
    const result = await validatePath({ root });
    expect(
      result.files.some((f) =>
        f.errors.some((e) => e.code === 'UPSTREAM_NOT_FOUND'),
      ),
    ).toBe(true);
  });

  it('flags UPSTREAM_INCOMPLETE when upstream status != complete', async () => {
    const root = await mkRoot();
    await writeIdea(root, '001-test', {
      'vision.md': VALID_VISION('001-test', 'draft'),
      'investigation.md': VALID_INVESTIGATION('001-test'),
    });
    const result = await validatePath({ root });
    const issue = result.files
      .flatMap((f) => f.errors)
      .find((e) => e.code === 'UPSTREAM_INCOMPLETE');
    expect(issue).toBeDefined();
  });

  it('passes when upstream is complete', async () => {
    const root = await mkRoot();
    await writeIdea(root, '001-test', {
      'vision.md': VALID_VISION('001-test', 'complete'),
      'investigation.md': VALID_INVESTIGATION('001-test'),
    });
    const result = await validatePath({ root });
    expect(result.ok).toBe(true);
  });

  it('validates a single file when target points at one', async () => {
    const root = await mkRoot();
    await writeIdea(root, '001-test', {
      'vision.md': VALID_VISION('001-test'),
    });
    const result = await validatePath({
      root,
      target: phaseFile(root, '001-test', 'vision'),
    });
    expect(result.files).toHaveLength(1);
    expect(result.ok).toBe(true);
  });

  it('reports missing target', async () => {
    const root = await mkRoot();
    const result = await validatePath({ root, target: 'nope.md' });
    expect(result.ok).toBe(false);
  });
});
