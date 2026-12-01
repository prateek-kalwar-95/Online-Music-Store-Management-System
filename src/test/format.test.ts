import { describe, expect, it } from 'vitest';
import { formatINR, formatDate } from '@/utils/format';

describe('Formatting utilities', () => {
  it('formats INR currency accurately', () => {
    expect(formatINR(199)).toBe('₹199.00');
    expect(formatINR(1249.5)).toBe('₹1,249.50');
    expect(formatINR(null)).toBe('₹0.00');
  });

  it('formats dates cleanly', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate('2026-03-01')).toContain('2026');
  });
});
