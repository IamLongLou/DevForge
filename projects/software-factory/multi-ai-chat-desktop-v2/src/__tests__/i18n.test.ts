import { describe, expect, it } from 'vitest';
import { CHAT_MODES } from '../../shared/constants';
import { en } from '../i18n/en';
import { I18N_KEYS } from '../i18n/keys';
import { vi } from '../i18n/vi';
import {
  LANGUAGE_SETTINGS,
  RESPONSE_LANGUAGE_SETTINGS,
  normalizeLanguageSetting,
  normalizeResponseLanguageSetting,
  resolveLocale,
} from '../i18n/resolve';

describe('i18n dictionaries', () => {
  const dictionaries = { en, vi } as const;

  it('defines every key in every language with non-empty values', () => {
    for (const [locale, dictionary] of Object.entries(dictionaries)) {
      expect(Object.keys(dictionary).sort(), locale).toEqual([...I18N_KEYS].sort());
      for (const key of I18N_KEYS) {
        expect(dictionary[key], `${locale}.${key}`).toEqual(expect.any(String));
        expect(dictionary[key].trim(), `${locale}.${key}`).not.toBe('');
      }
    }
  });

  it('preserves interpolation placeholders in every translation', () => {
    const placeholders = (value: string) => [...value.matchAll(/\{[^}]+\}/g)].map(([match]) => match).sort();

    for (const [locale, dictionary] of Object.entries(dictionaries)) {
      for (const key of I18N_KEYS) {
        expect(placeholders(dictionary[key]), `${locale}.${key}`).toEqual(placeholders(en[key]));
      }
    }
  });

  it('keeps the language choices limited to English and Vietnamese', () => {
    expect(Object.keys(dictionaries).sort()).toEqual(['en', 'vi']);
    for (const [locale, dictionary] of Object.entries({ en, vi })) {
      for (const key of I18N_KEYS) {
        expect(dictionary[key], `${locale}.${key}`).not.toMatch(/[一-鿿]/);
      }
    }
  });

  it('keeps mode labels aligned with the shipped constants', () => {
    for (const mode of ['free', 'debate', 'consult', 'coding', 'roundtable'] as const) {
      expect(en[`mode.${mode}.name`]).toBe(CHAT_MODES[mode].name);
    }
  });

  it('normalizes supported language settings', () => {
    expect(LANGUAGE_SETTINGS).toEqual(['vi', 'en']);
    expect(normalizeLanguageSetting('vi')).toBe('vi');
    expect(normalizeLanguageSetting('en')).toBe('en');
    expect(normalizeLanguageSetting('zh-TW')).toBe('vi');
    expect(normalizeLanguageSetting('system')).toBe('vi');
    expect(normalizeLanguageSetting('fr')).toBe('vi');
  });

  it('normalizes response language settings independently from the interface language', () => {
    expect(RESPONSE_LANGUAGE_SETTINGS).toEqual(['auto', 'vi', 'en']);
    expect(normalizeResponseLanguageSetting('auto')).toBe('auto');
    expect(normalizeResponseLanguageSetting('en')).toBe('en');
    expect(normalizeResponseLanguageSetting('vi')).toBe('vi');
    expect(normalizeResponseLanguageSetting('zh-TW')).toBe('auto');
    expect(normalizeResponseLanguageSetting('fr')).toBe('auto');
    expect(normalizeResponseLanguageSetting('system')).toBe('auto');
  });

  it('resolves the selected locale without consulting system language', () => {
    expect(resolveLocale('vi')).toBe('vi');
    expect(resolveLocale('en')).toBe('en');
  });
});
