import { useState } from 'react';
import { chatIntake } from '../api/chat';
import { useLanguage } from '../context/LanguageContext';
import { apiErrorMessage } from '../utils/apiError';
import type { SymptomMap } from '../types/api';

interface SymptomIntakeChatProps {
  onApply: (symptoms: SymptomMap) => void;
}

// Optional free-text entry point (Phase 4): lets the user describe their
// symptoms in their own words and have /chat/intake pre-fill the matching
// YES/NO toggles below, which the user can still review and override.
function SymptomIntakeChat({ onApply }: SymptomIntakeChatProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [appliedLabels, setAppliedLabels] = useState<string[] | null>(null);

  const handleParse = async () => {
    if (!text.trim() || loading) return;
    setLoading(true);
    setError('');
    setAppliedLabels(null);

    try {
      const response = await chatIntake(text.trim());
      const symptoms = response?.data?.symptoms || {};
      const keys = Object.keys(symptoms);

      if (keys.length === 0) {
        setError(t('intake.noMatch'));
      } else {
        onApply(symptoms);
        setAppliedLabels(keys.map((key) => t(`symptoms.${key}.label`)));
        setText('');
      }
    } catch (err) {
      setError(apiErrorMessage(err, t('intake.errorFallback')));
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="intake-chat-trigger" onClick={() => setOpen(true)}>
        <SparkleIcon />
        {t('intake.trigger')}
      </button>
    );
  }

  return (
    <div className="intake-chat card">
      <div className="intake-chat-header">
        <span className="intake-chat-title">
          <SparkleIcon />
          {t('intake.title')}
        </span>
        <button type="button" className="intake-chat-close" onClick={() => setOpen(false)} aria-label={t('intake.close')}>
          &times;
        </button>
      </div>
      <p className="intake-chat-hint">{t('intake.hint')}</p>
      <textarea
        className="form-input intake-chat-textarea"
        rows={3}
        placeholder={t('intake.placeholder')}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={loading}
      />
      <div className="intake-chat-actions">
        <button
          type="button"
          className="btn-primary intake-chat-submit"
          onClick={handleParse}
          disabled={loading || !text.trim()}
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              {t('intake.reading')}
            </>
          ) : (
            t('intake.fill')
          )}
        </button>
      </div>
      {error && <div className="form-error intake-chat-error">{error}</div>}
      {appliedLabels && (
        <div className="intake-chat-applied">
          {t('intake.filled', { labels: appliedLabels.join(', ') })}
        </div>
      )}
    </div>
  );
}

function SparkleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M8 1.5l1.2 3.3 3.3 1.2-3.3 1.2L8 10.5l-1.2-3.3-3.3-1.2 3.3-1.2L8 1.5z"
        fill="currentColor"
      />
      <path d="M13 9.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z" fill="currentColor" />
    </svg>
  );
}

export default SymptomIntakeChat;
