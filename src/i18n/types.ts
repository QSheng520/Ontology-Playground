import { en } from './locales/en';

export type LanguageId = 'en' | 'zh';

/** Every key is derived from the English dictionary (single source of truth). */
export type TranslationKey = keyof typeof en;

export type TranslationParams = Record<string, string | number>;

export type TranslateFn = (
  key: TranslationKey,
  params?: TranslationParams,
) => string;
