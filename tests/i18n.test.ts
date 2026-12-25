import { describe, expect, it } from 'vitest';
import { formatDate, messages } from '../src/core/i18n';

describe('translations', () => {
  it('has every English message in French, and none empty', () => {
    expect(Object.keys(messages.fr).sort()).toEqual(Object.keys(messages.en).sort());
    for (const value of Object.values(messages.fr)) expect(value.trim()).not.toBe('');
  });

  it('writes dates in each language', () => {
    expect(formatDate('2026-12-01', 'en')).toBe('December 1, 2026');
    expect(formatDate('2026-12-01', 'fr')).toBe('1 décembre 2026');
  });
});
