import {describe, expect, it} from 'vitest';
import {toSafeFileName} from './file-name';

describe('toSafeFileName', () => {
  it('keeps ordinary device names readable', () => {
    expect(toSafeFileName('iPhone 15 Pro')).toBe('iPhone 15 Pro');
    expect(toSafeFileName('Galaxy S20/S21')).toBe('Galaxy S20-S21');
    expect(toSafeFileName('Nest Hub: Max')).toBe('Nest Hub- Max');
  });

  it('removes path separators and traversal', () => {
    const name = toSafeFileName('..\\..\\Windows\\evil');
    expect(name).not.toMatch(/[\\/]/);
    expect(name.startsWith('.')).toBe(false);
    expect(toSafeFileName('../../etc/passwd')).not.toContain('..');
  });

  it('replaces characters Windows forbids', () => {
    expect(toSafeFileName('a*b?c"d<e>f|g')).toBe('a-b-c-d-e-f-g');
  });

  it('avoids empty and reserved names', () => {
    expect(toSafeFileName('...')).toBe('device-screenshot');
    expect(toSafeFileName('CON')).toBe('device-CON');
  });

  it('caps the length', () => {
    expect(toSafeFileName('x'.repeat(500))).toHaveLength(100);
  });
});
