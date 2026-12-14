import { en } from './locales/en';
import { zh } from './locales/zh';
import type {
  LanguageId,
  TranslationKey,
  TranslationParams,
} from './types';

const dictionaries: Record<LanguageId, Record<TranslationKey, string>> = {
  en,
  zh,
};

/**
 * Resolve a translation for the given language. Unknown keys fall back to
 * English (and ultimately the key itself) so a partial dictionary can never
 * render `undefined`.
 */
export function translate(
  language: LanguageId,
  key: TranslationKey,
  params?: TranslationParams,
): string {
  let text: string = dictionaries[language]?.[key] ?? en[key] ?? key;
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      // A function replacement keeps `$&`, `$'`, and other replacement
      // patterns in user-supplied values literal.
      text = text.replaceAll(`{{${name}}}`, () => String(value));
    }
  }
  return text;
}
