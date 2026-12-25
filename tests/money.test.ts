import { describe, expect, it } from 'vitest';
import { centsToInput, formatMoney, parseMoney } from '../src/core/money';

describe('money', () => {
  it('formats Canadian dollars in English and French', () => {
    expect(formatMoney(123450, 'en')).toBe('$1,234.50');
    expect(formatMoney(123450, 'fr').replace(/[\u00a0\u202f]/g, ' ')).toBe('1 234,50 $');
  });

  it('parses dots, commas and spaces', () => {
    expect(parseMoney('12.5')).toBe(1250);
    expect(parseMoney('12,50')).toBe(1250);
    expect(parseMoney('1 234,56 $')).toBe(123456);
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('1.234')).toBeNull();
  });

  it('turns cents back into an input value', () => {
    expect(centsToInput(6000)).toBe('60.00');
  });
});
