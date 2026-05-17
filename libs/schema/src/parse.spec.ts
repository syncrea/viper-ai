import { parsePhaseDoc } from './parse';

const VALID_VISION = `---
viper:
  schema: 1
  phase: vision
  idea: 001-add-streaming
  status: draft
  created: 2026-05-17T10:30:00Z
  updated: 2026-05-17T11:45:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---

## Summary
A streaming API.

## Problem & Motivation
Users wait too long.

## Explored Variants
A, B, C.

## Selected Direction
Variant B.

## Key Decisions
- Use SSE.

## Open Questions for Next Phase
- Reconnect behavior?

## References
- RFC 1234
`;

describe('parsePhaseDoc', () => {
  it('parses a valid vision doc with no errors or warnings', () => {
    const result = parsePhaseDoc(VALID_VISION, { path: 'vision.md' });
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.frontmatter?.viper.phase).toBe('vision');
    expect(result.frontmatter?.viper.idea).toBe('001-add-streaming');
    expect(Object.keys(result.sections)).toContain('Summary');
  });

  it('reports FRONTMATTER_MISSING when no leading ---', () => {
    const result = parsePhaseDoc('# Hello\n');
    expect(result.errors[0]?.code).toBe('FRONTMATTER_MISSING');
  });

  it('reports SCHEMA_VERSION_UNKNOWN for future schemas', () => {
    const doc = VALID_VISION.replace('schema: 1', 'schema: 99');
    const result = parsePhaseDoc(doc, { path: 'v.md' });
    expect(result.errors.some((e) => e.code === 'SCHEMA_VERSION_UNKNOWN')).toBe(
      true,
    );
  });

  it('reports FRONTMATTER_INVALID for bad phase', () => {
    const doc = VALID_VISION.replace('phase: vision', 'phase: bogus');
    const result = parsePhaseDoc(doc, { path: 'v.md' });
    expect(result.errors.some((e) => e.code === 'FRONTMATTER_INVALID')).toBe(
      true,
    );
  });

  it('reports FRONTMATTER_INVALID for bad idea slug', () => {
    const doc = VALID_VISION.replace('001-add-streaming', 'BAD_SLUG');
    const result = parsePhaseDoc(doc, { path: 'v.md' });
    expect(result.errors.some((e) => e.code === 'FRONTMATTER_INVALID')).toBe(
      true,
    );
  });

  it('reports SECTION_MISSING when required section absent', () => {
    const doc = VALID_VISION.replace('## References\n- RFC 1234\n', '');
    const result = parsePhaseDoc(doc, { path: 'v.md' });
    expect(result.errors.some((e) => e.code === 'SECTION_MISSING')).toBe(true);
  });

  it('reports SECTION_EMPTY as a warning, not an error', () => {
    const doc = VALID_VISION.replace(
      '## Open Questions for Next Phase\n- Reconnect behavior?\n',
      '## Open Questions for Next Phase\n\n',
    );
    const result = parsePhaseDoc(doc, { path: 'v.md' });
    expect(result.errors).toEqual([]);
    expect(result.warnings.some((w) => w.code === 'SECTION_EMPTY')).toBe(true);
  });
});

const VALID_PLAN = `---
viper:
  schema: 1
  phase: plan
  idea: 001-add-streaming
  status: draft
  created: 2026-05-17T10:30:00Z
  updated: 2026-05-17T11:45:00Z
  authors: [gion@syncrea.ch]
  related: []
  upstream: []
  tags: []
---

## Scope
S

## Strategy
S

## Backwards Compatibility & Migration
N/A

## Feature Flags / Isolation
None

## Features
- [ ] **T1.1.1**: first task — agent:1
- [x] **T1.1.2**: second task — agent:1 depends:T1.1.1
- [ ] **T1.2.1**: parallel task — agent:2 depends:T1.1.1 est:30m tags:io,perf

## Parallel Execution Map
m

## Acceptance Criteria
a
`;

describe('parsePhaseDoc — plan tasks', () => {
  it('extracts tasks with full metadata', () => {
    const result = parsePhaseDoc(VALID_PLAN, { path: 'plan.md' });
    expect(result.errors).toEqual([]);
    expect(result.tasks).toHaveLength(3);
    const t = result.tasks ?? [];
    expect(t[0].id).toBe('T1.1.1');
    expect(t[0].agent).toBe(1);
    expect(t[1].done).toBe(true);
    expect(t[1].depends).toEqual(['T1.1.1']);
    expect(t[2].est).toBe('30m');
    expect(t[2].tags).toEqual(['io', 'perf']);
  });

  it('detects DAG cycles', () => {
    const doc = VALID_PLAN.replace(
      '- [ ] **T1.1.1**: first task — agent:1\n- [x] **T1.1.2**: second task — agent:1 depends:T1.1.1',
      '- [ ] **T1.1.1**: first task — agent:1 depends:T1.1.2\n- [x] **T1.1.2**: second task — agent:1 depends:T1.1.1',
    );
    const result = parsePhaseDoc(doc, { path: 'plan.md' });
    expect(result.errors.some((e) => e.code === 'TASK_DAG_CYCLE')).toBe(true);
  });

  it('detects self-loop cycles', () => {
    const doc = VALID_PLAN.replace(
      '- [ ] **T1.1.1**: first task — agent:1\n',
      '- [ ] **T1.1.1**: first task — agent:1 depends:T1.1.1\n',
    );
    const result = parsePhaseDoc(doc, { path: 'plan.md' });
    expect(result.errors.some((e) => e.code === 'TASK_DAG_CYCLE')).toBe(true);
  });

  it('flags duplicate task ids', () => {
    const doc = VALID_PLAN.replace(
      '- [ ] **T1.2.1**: parallel task — agent:2 depends:T1.1.1 est:30m tags:io,perf',
      '- [ ] **T1.1.1**: dupe — agent:2',
    );
    const result = parsePhaseDoc(doc, { path: 'plan.md' });
    expect(result.errors.some((e) => e.code === 'TASK_ID_DUP')).toBe(true);
  });

  it('flags unknown dependency targets', () => {
    const doc = VALID_PLAN.replace('depends:T1.1.1 est', 'depends:T9.9.9 est');
    const result = parsePhaseDoc(doc, { path: 'plan.md' });
    expect(
      result.errors.some(
        (e) => e.code === 'TASK_PARSE' && e.message.includes('T9.9.9'),
      ),
    ).toBe(true);
  });
});
