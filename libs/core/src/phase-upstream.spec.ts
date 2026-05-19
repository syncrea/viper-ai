import {
  assertRequiredPhases,
  formatUpstreamYaml,
  upstreamYamlForScaffold,
} from './phase-upstream';

describe('formatUpstreamYaml', () => {
  it('returns empty upstream for no prior phases', () => {
    expect(formatUpstreamYaml('001-test', [])).toBe('  upstream: []');
  });

  it('lists prior phase paths', () => {
    expect(formatUpstreamYaml('001-test', ['vision', 'investigation']))
      .toBe(`  upstream:
    - .viper/001-test/vision.md
    - .viper/001-test/investigation.md`);
  });
});

describe('upstreamYamlForScaffold', () => {
  it('omits vision when not scaffolded', () => {
    expect(
      upstreamYamlForScaffold('001-test', 'plan', [
        'investigation',
        'plan',
        'execution',
        'review',
      ]),
    ).toBe(`  upstream:
    - .viper/001-test/investigation.md`);
  });

  it('includes vision when scaffolded', () => {
    expect(
      upstreamYamlForScaffold('001-test', 'investigation', [
        'vision',
        'investigation',
      ]),
    ).toBe(`  upstream:
    - .viper/001-test/vision.md`);
  });
});

describe('assertRequiredPhases', () => {
  it('throws when a required phase is missing', () => {
    expect(() =>
      assertRequiredPhases(['investigation', 'plan', 'execution']),
    ).toThrow(/review/);
  });

  it('allows vision to be omitted', () => {
    expect(() =>
      assertRequiredPhases(['investigation', 'plan', 'execution', 'review']),
    ).not.toThrow();
  });
});
