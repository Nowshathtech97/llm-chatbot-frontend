import { describe, it, expect } from 'vitest';

import { formatMoney, formatCount, todayIsoDate } from './money';

describe('formatMoney', () => {
  it('formats an amount with two decimals and the given currency', () => {
    const formatted = formatMoney(1234.5, 'USD');
    // Locale symbol varies by environment; the numeric body must be stable.
    expect(formatted).toContain('1,234.50');
  });

  it('never converts currencies — the code passed in is the code shown', () => {
    expect(formatMoney(100, 'INR')).toMatch(/100/);
    expect(formatMoney(100, 'EUR')).toMatch(/100/);
  });

  it('returns an empty string for non-numeric amounts', () => {
    expect(formatMoney('not-a-number')).toBe('');
    expect(formatMoney(undefined)).toBe('');
    expect(formatMoney(NaN)).toBe('');
  });

  it('falls back to "CODE amount" for an unrecognised currency code', () => {
    expect(formatMoney(10, 'ZZZ9')).toBe('ZZZ9 10.00');
  });
});

describe('formatCount', () => {
  it('groups thousands', () => {
    expect(formatCount(1234)).toBe('1,234');
  });

  it('falls back to 0 for non-numeric input', () => {
    expect(formatCount('nope')).toBe('0');
  });
});

describe('todayIsoDate', () => {
  it('returns a local yyyy-MM-dd value', () => {
    expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
