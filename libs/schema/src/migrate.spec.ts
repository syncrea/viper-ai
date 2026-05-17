import { migrate } from './migrate';

describe('migrate', () => {
  it('passes through valid v1 input', () => {
    const input = { viper: { schema: 1, phase: 'vision' } };
    const result = migrate(input, 'doc.md');
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.migrated).toEqual(input);
  });

  it('rejects missing version', () => {
    const result = migrate({ viper: {} }, 'doc.md');
    expect(result.ok).toBe(false);
    expect(result.errors[0].code).toBe('SCHEMA_VERSION_UNKNOWN');
  });

  it('rejects future version', () => {
    const result = migrate({ viper: { schema: 99 } }, 'doc.md');
    expect(result.ok).toBe(false);
    expect(result.errors[0].code).toBe('SCHEMA_VERSION_UNKNOWN');
  });

  it('rejects non-object input', () => {
    const result = migrate(null, 'doc.md');
    expect(result.ok).toBe(false);
  });
});
