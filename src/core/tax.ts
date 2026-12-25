import type { Cents } from './money';

/**
 * Manitoba sales taxes: federal GST 5% and provincial RST (often called PST) 7%.
 * Rates are kept in basis points so the maths stays in integers.
 */
export const GST_BP = 500;
export const PST_BP = 700;

export interface LineInput {
  description: string;
  quantity: number;
  unitPrice: Cents;
}

export interface TaxOptions {
  gst: boolean;
  pst: boolean;
}

export interface Totals {
  subtotal: Cents;
  gst: Cents;
  pst: Cents;
  total: Cents;
}

export function lineAmount(line: LineInput): Cents {
  return Math.round(line.quantity * line.unitPrice);
}

function percentOf(amount: Cents, basisPoints: number): Cents {
  // Round half up to the nearest cent, as tax is shown on a receipt.
  return Math.round((amount * basisPoints) / 10_000);
}

export function computeTotals(lines: LineInput[], taxes: TaxOptions): Totals {
  const subtotal = lines.reduce((sum, line) => sum + lineAmount(line), 0);
  const gst = taxes.gst ? percentOf(subtotal, GST_BP) : 0;
  const pst = taxes.pst ? percentOf(subtotal, PST_BP) : 0;
  return { subtotal, gst, pst, total: subtotal + gst + pst };
}
