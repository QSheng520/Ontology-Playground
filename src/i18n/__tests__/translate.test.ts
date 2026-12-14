import { describe, expect, it } from 'vitest';
import { en } from '../locales/en';
import { zh } from '../locales/zh';
import { translate } from '../translate';
import type { TranslationKey } from '../types';

describe('translate', () => {
  it('looks up the active language dictionary', () => {
    expect(translate('en', 'header.about')).toBe(en['header.about']);
    expect(translate('zh', 'header.about')).toBe(zh['header.about']);
    expect(translate('zh', 'header.about')).toBe('关于');
  });

  it('interpolates string params', () => {
    expect(
      translate('en', 'toast.questComplete', { badge: 'Coffee' }),
    ).toBe('Quest Complete! Earned: Coffee');
    expect(
      translate('zh', 'toast.questComplete', { badge: '咖啡' }),
    ).toBe('任务完成！获得：咖啡');
  });

  it('interpolates every param, including numbers', () => {
    expect(
      translate('en', 'graph.a11y.overview', { nodes: 2, edges: 3 }),
    ).toBe(' Semantic overview showing 2 and 3.');
    expect(
      translate('zh', 'graph.a11y.summary', {
        subject: zh['graph.a11y.subject'],
        entities: translate('zh', 'graph.a11y.entityTypeOne', { count: 1 }),
        relationships: translate('zh', 'graph.a11y.relationships', {
          count: 4,
        }),
        overview: '',
      }),
    ).toBe('本体图谱：1 个实体类型，4 个关系。交互式图表。');
  });

  it('keeps dollar replacement patterns in params literal', () => {
    expect(
      translate('en', 'toast.questComplete', { badge: '$& $` $\' $$' }),
    ).toBe('Quest Complete! Earned: $& $` $\' $$');
  });

  it('returns the key itself for keys missing from every dictionary', () => {
    const missing = 'does.not.exist' as TranslationKey;
    expect(translate('en', missing)).toBe(missing);
    expect(translate('zh', missing)).toBe(missing);
  });

  it('falls back to English when a key is absent from the zh dictionary', () => {
    const key: TranslationKey = 'header.about';
    const dictionary = zh as Record<string, string>;
    const original = dictionary[key];
    delete dictionary[key];
    try {
      expect(translate('zh', key)).toBe(en[key]);
    } finally {
      dictionary[key] = original;
    }
  });

  it('keeps zh and en dictionaries in key parity', () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
  });
});
