import { parseTargetList } from './targets';

describe('parseTargetList', () => {
  it('parses comma-separated valid ids', () => {
    expect(parseTargetList('claude-code,cursor')).toEqual([
      'claude-code',
      'cursor',
    ]);
  });

  it('deduplicates repeated ids', () => {
    expect(parseTargetList('claude-code,claude-code')).toEqual(['claude-code']);
  });

  it('rejects unknown ids', () => {
    expect(() => parseTargetList('foo')).toThrow(/unknown target id/);
  });

  it('rejects empty lists', () => {
    expect(() => parseTargetList('  ,  ')).toThrow(
      /--targets requires at least one/,
    );
  });
});
