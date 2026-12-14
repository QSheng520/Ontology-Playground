import type { LanguageId } from './types';

/**
 * A value that has an English source and an optional translation.
 * `zh` being absent means the runtime must fall back to `en`.
 */
export interface Localized<T> {
  en: T;
  /** Optional translation; absent means runtime must fall back to `en`. */
  zh?: T;
}

/** The outcome of resolving a localized value for a preferred language. */
export interface LocalizedResolution<T> {
  value: T;
  language: LanguageId;
  /** True when the preferred language has no translation and `en` was used. */
  fallback: boolean;
}

/**
 * Resolve a localized value for the preferred language.
 *
 * English is always available. A Chinese request falls back to English when
 * no Chinese value exists, and the caller can surface that via `fallback`.
 */
export function resolveLocalized<T>(
  value: Localized<T>,
  preferred: LanguageId,
): LocalizedResolution<T> {
  if (preferred === 'zh' && value.zh !== undefined) {
    return { value: value.zh, language: 'zh', fallback: false };
  }
  return {
    value: value.en,
    language: 'en',
    fallback: preferred === 'zh' && value.zh === undefined,
  };
}
