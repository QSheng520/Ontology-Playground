import { useCallback } from 'react';
import { useAppStore } from '../store/appStore';
import { translate } from './translate';
import type { TranslateFn } from './types';

/**
 * Subscribe to the active language and return a `t` function bound to it.
 * Language lives in the Zustand store, so every subscriber re-renders when
 * the user switches languages — no React Provider required.
 */
export function useTranslation() {
  const language = useAppStore((state) => state.language);
  const t = useCallback<TranslateFn>(
    (key, params) => translate(language, key, params),
    [language],
  );
  return { t, language } as const;
}
