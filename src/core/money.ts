/** Amounts are stored as integer cents to avoid floating-point rounding errors. */
export type Cents = number;
export type Locale = 'en' | 'fr';

const formatters: Record<Locale, Intl.NumberFormat> = {
  en: new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }),
  fr: new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD' }),
};

export function formatMoney(cents: Cents, locale: Locale): string {
  return formatters[locale].format(cents / 100);
}

/** Parses "12.50", "12,50" or "1 234,50" into cents. Returns null when it isn't a number. */
export function parseMoney(input: string): Cents | null {
  const cleaned = input.replace(/[\s\u00a0\u202f$]/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}

export function centsToInput(cents: Cents): string {
  return (cents / 100).toFixed(2);
}
