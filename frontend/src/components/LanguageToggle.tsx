import { useLanguage } from '../context/LanguageContext';
import type { Language } from '../i18n/translations';

const OPTIONS: { value: Language; labelKey: string; ariaKey: string }[] = [
  { value: 'en', labelKey: 'lang.en', ariaKey: 'lang.en' },
  { value: 'my', labelKey: 'lang.my', ariaKey: 'lang.my' },
];

function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className="lang-toggle" role="radiogroup" aria-label={t('lang.aria')}>
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={language === option.value}
          aria-label={t(option.ariaKey)}
          className={`lang-toggle-option ${language === option.value ? 'lang-toggle-option--active' : ''}`}
          onClick={() => setLanguage(option.value)}
        >
          {t(option.labelKey)}
        </button>
      ))}
    </div>
  );
}

export default LanguageToggle;
