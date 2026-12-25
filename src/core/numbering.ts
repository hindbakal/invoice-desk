/** Invoice numbers look like INV-2026-0007: one sequence per year. */
export function nextInvoiceNumber(year: number, existing: string[]): string {
  const prefix = `INV-${year}-`;
  const highest = existing
    .filter((n) => n.startsWith(prefix))
    .map((n) => Number.parseInt(n.slice(prefix.length), 10))
    .filter((n) => Number.isFinite(n))
    .reduce((max, n) => Math.max(max, n), 0);
  return `${prefix}${String(highest + 1).padStart(4, '0')}`;
}

/** Adds days to a YYYY-MM-DD date without time-zone surprises. */
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}
