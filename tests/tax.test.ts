import { describe, expect, it } from 'vitest';
import { computeTotals, lineAmount } from '../src/core/tax';

describe('Manitoba taxes', () => {
  const lines = [
    { description: 'Website', quantity: 1, unitPrice: 180000 },
    { description: 'Training (hours)', quantity: 2.5, unitPrice: 6000 },
  ];

  it('adds GST 5% and PST 7% on the subtotal', () => {
    expect(computeTotals(lines, { gst: true, pst: true })).toEqual({ subtotal: 195000, gst: 9750, pst: 13650, total: 218400 });
  });

  it('can charge GST only', () => {
    expect(computeTotals(lines, { gst: true, pst: false })).toEqual({ subtotal: 195000, gst: 9750, pst: 0, total: 204750 });
  });

  it('rounds tax half up to the cent', () => {
    // 5% of $0.10 is half a cent, rounded up to 1 cent; 7% of $0.10 is 0.7 cent, rounded to 1.
    expect(computeTotals([{ description: 'x', quantity: 1, unitPrice: 10 }], { gst: true, pst: true })).toEqual({ subtotal: 10, gst: 1, pst: 1, total: 12 });
  });

  it('supports fractional quantities', () => {
    expect(lineAmount({ description: 'x', quantity: 1.25, unitPrice: 999 })).toBe(1249);
  });

  it('gives zero for an empty invoice', () => {
    expect(computeTotals([], { gst: true, pst: true }).total).toBe(0);
  });
});
