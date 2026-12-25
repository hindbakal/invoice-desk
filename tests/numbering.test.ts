import { describe, expect, it } from 'vitest';
import { addDays, nextInvoiceNumber } from '../src/core/numbering';

describe('invoice numbers', () => {
  it('starts at 0001 each year', () => {
    expect(nextInvoiceNumber(2027, ['INV-2026-0012'])).toBe('INV-2027-0001');
  });

  it('continues after the highest number, even with gaps', () => {
    expect(nextInvoiceNumber(2026, ['INV-2026-0001', 'INV-2026-0009', 'INV-2026-0003'])).toBe('INV-2026-0010');
  });

  it('adds days across months and years', () => {
    expect(addDays('2026-12-15', 30)).toBe('2027-01-14');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});
