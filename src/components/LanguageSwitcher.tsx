import { useAppStore } from '../store/appStore';
import { useTranslation } from '../i18n';

interface LanguageSwitcherProps {
  className?: string;
}

/**
 * Segmented EN / 中文 switcher shared by the global header and the
 * Ontology School header. Language lives in the app store, so both
 * instances stay in sync and persist the choice.
 */
export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const { t } = useTranslation();

  return (
    <div
      className={`lang-switch${className ? ` ${className}` : ''}`}
      role="group"
      aria-label={t('header.language')}
    >
      <button
        type="button"
        className={`lang-option${language === 'en' ? ' active' : ''}`}
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        lang="en"
      >
        EN
      </button>
      <button
        type="button"
        className={`lang-option${language === 'zh' ? ' active' : ''}`}
        onClick={() => setLanguage('zh')}
        aria-pressed={language === 'zh'}
        lang="zh-CN"
      >
        中文
      </button>
    </div>
  );
}
