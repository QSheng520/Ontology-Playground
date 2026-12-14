import { describe, expect, it } from 'vitest';
import { resolveLocalized } from '../localized';

describe('resolveLocalized', () => {
  it('always returns English when English is preferred', () => {
    const value = { en: 'English', zh: '中文' };
    expect(resolveLocalized(value, 'en')).toEqual({
      value: 'English',
      language: 'en',
      fallback: false,
    });
  });

  it('returns the Chinese translation when it exists', () => {
    const value = { en: 'English', zh: '中文' };
    expect(resolveLocalized(value, 'zh')).toEqual({
      value: '中文',
      language: 'zh',
      fallback: false,
    });
  });

  it('falls back to English and reports the fallback when Chinese is absent', () => {
    const value: { en: string; zh?: string } = { en: 'English' };
    expect(resolveLocalized(value, 'zh')).toEqual({
      value: 'English',
      language: 'en',
      fallback: true,
    });
  });

  it('does not report a fallback when English is preferred and Chinese is absent', () => {
    expect(resolveLocalized({ en: 'English' }, 'en')).toEqual({
      value: 'English',
      language: 'en',
      fallback: false,
    });
  });
});
