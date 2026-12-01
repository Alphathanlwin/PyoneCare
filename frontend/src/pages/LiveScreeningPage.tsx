import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AiGuide from '../components/AiGuide';
import SymptomVoiceStep from '../components/SymptomVoiceStep';
import GuidedCapture from '../components/GuidedCapture';
import { createAssessment } from '../api/assessment';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { buildResultSummary } from '../utils/resultSummary';
import { SYMPTOM_QUESTIONS } from '../data/symptomQuestions';
import { CAPTURE_ANGLES, type PhotoMap } from '../data/captureAngles';
import type { ApiErrorLike, Assessment, SymptomMap } from '../types/api';
import type { AiGuideState } from '../types/ui';

type Screen = 'intro' | 'ask_symptoms' | 'capture' | 'analyzing' | 'reveal' | 'error';

const stripDataUrlPrefix = (dataUrl: string | null | undefined): string | null =>
  dataUrl && dataUrl.includes(',') ? dataUrl.split(',')[1] : null;

function LiveScreeningPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [screen, setScreen] = useState<Screen>('intro');
  const [symptoms, setSymptoms] = useState<SymptomMap | null>(null);
  const [photos, setPhotos] = useState<PhotoMap | null>(null);
  const [percent, setPercent] = useState(0);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [submitError, setSubmitError] = useState('');
  const { showToast } = useToast();
  const analyzeTimer = useRef<number | undefined>(undefined);

  // --- caption + pose per screen -------------------------------------------------
  let pose: AiGuideState = 'idle';
  let caption = '';

  if (screen === 'intro') {
    pose = 'idle';
    caption = t('live.introCaption');
  } else if (screen === 'analyzing') {
    pose = 'processing';
    caption = t('live.analyzingCaption');
  } else if (screen === 'reveal') {
    pose = 'reveal';
    caption = buildResultSummary(assessment, t);
  } else if (screen === 'error') {
    pose = 'sorry';
    caption = t('live.errorCaption');
  }

  // --- submit the real assessment once both symptoms + photos are collected ------
  useEffect(() => {
    if (screen !== 'analyzing' || !symptoms || !photos) return undefined;

    let cancelled = false;

    createAssessment({
      symptoms,
      photos: {
        front: stripDataUrlPrefix(photos.front),
        upper: stripDataUrlPrefix(photos.upper),
        lower: stripDataUrlPrefix(photos.lower),
      },
    })
      .then((response) => {
        if (cancelled) return;
        if (response.success && response.data) {
          setAssessment(response.data);
        } else {
          const message = t('live.analyzeError');
          setSubmitError(message);
          showToast(message, 'error');
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const e = error as ApiErrorLike;
          const message =
            e?.response?.data?.error?.message || t('live.analyzeError');
          setSubmitError(message);
          showToast(message, 'error');
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, symptoms, photos]);

  // --- analyzing visual progress: climbs on its own, holds near-done until ------
  // the real API response actually lands (or fails)
  useEffect(() => {
    if (screen !== 'analyzing') return undefined;

    analyzeTimer.current = window.setInterval(() => {
      setPercent((p) => (p >= 96 ? p : p + 4));
    }, 90);

    return () => clearInterval(analyzeTimer.current);
  }, [screen]);

  useEffect(() => {
    if (screen !== 'analyzing' || (!assessment && !submitError)) return undefined;

    clearInterval(analyzeTimer.current);

    const timeout = setTimeout(() => {
      setPercent(100);
      setScreen(assessment ? 'reveal' : 'error');
    }, 350);

    return () => clearTimeout(timeout);
  }, [screen, assessment, submitError]);

  const handleExit = () => navigate('/');

  const handleStart = () => setScreen('ask_symptoms');

  const handleSymptomsComplete = (collected: SymptomMap) => {
    setSymptoms(collected);
    setScreen('capture');
  };

  const handleCaptureComplete = (collected: PhotoMap) => {
    setPhotos(collected);
    setScreen('analyzing');
  };

  const handleRetake = () => {
    setScreen('intro');
    setSymptoms(null);
    setPhotos(null);
    setPercent(0);
    setAssessment(null);
    setSubmitError('');
  };

  const handleViewResults = () => {
    if (!assessment) return;
    navigate(`/assessment/${assessment.id}/result`, { state: { assessment } });
  };

  return (
    <div className="live-screening">
      <button type="button" className="live-exit" onClick={handleExit} aria-label={t('live.exitAria')}>
        <XIcon />
      </button>

      {screen === 'intro' && <IntroScreen pose={pose} caption={caption} onStart={handleStart} />}

      {screen === 'ask_symptoms' && <SymptomVoiceStep onComplete={handleSymptomsComplete} />}

      {screen === 'capture' && <GuidedCapture onComplete={handleCaptureComplete} />}

      {screen === 'analyzing' && <AnalyzingScreen pose={pose} caption={caption} percent={percent} photos={photos} />}

      {screen === 'reveal' && (
        <RevealScreen pose={pose} caption={caption} assessment={assessment} onViewResults={handleViewResults} onRetake={handleRetake} />
      )}

      {screen === 'error' && <ErrorScreen pose={pose} caption={caption} onRetry={handleRetake} onExit={handleExit} />}
    </div>
  );
}

interface IntroScreenProps {
  pose: AiGuideState;
  caption: string;
  onStart: () => void;
}

function IntroScreen({ pose, caption, onStart }: IntroScreenProps) {
  const { t } = useLanguage();

  return (
    <div className="live-content live-content--center">
      <AiGuide state={pose} caption={caption} size="lg" layout="stage" />

      <div className="live-headline">
        <div className="live-eyebrow">{t('live.eyebrow')}</div>
        <h1 className="live-title">{t('live.title')}</h1>
      </div>

      <button type="button" className="live-btn-primary" onClick={onStart}>
        {t('live.start')}
        <ArrowIcon />
      </button>

      <p className="live-footnote">
        {t('live.footnoteIntro', { questions: SYMPTOM_QUESTIONS.length })}
      </p>
    </div>
  );
}

interface AnalyzingScreenProps {
  pose: AiGuideState;
  caption: string;
  percent: number;
  photos: PhotoMap | null;
}

function AnalyzingScreen({ pose, caption, percent, photos }: AnalyzingScreenProps) {
  const { t } = useLanguage();
  const scanIndex = Math.min(2, Math.floor(percent / 34));

  return (
    <div className="live-content live-content--center">
      <AiGuide state={pose} caption={caption} size="md" layout="stage" />

      <h1 className="live-title live-title--sm">{t('live.readingScans')}</h1>

      <div className="live-thumbs">
        {CAPTURE_ANGLES.map((angle, i) => {
          const status = i < scanIndex ? 'done' : i === scanIndex ? 'scanning' : 'queued';
          const src = photos?.[angle.id];
          return (
            <div className="live-thumb" key={angle.id}>
              <div className={`live-thumb-photo live-thumb-photo--${status}`}>
                {src && <img src={src} alt={t(`angle.${angle.id}.label`)} className="live-thumb-img" />}
                {status !== 'queued' && <div className="live-thumb-scanline"></div>}
              </div>
              <span className={`live-thumb-label ${status === 'queued' ? 'live-thumb-label--dim' : ''}`}>
                {t(`angle.${angle.id}.label`)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="live-progress-block">
        <div className="live-progress-head">
          <span>{t('live.checkingGum')}</span>
          <span className="live-progress-percent">{percent}%</span>
        </div>
        <div className="live-track">
          <div className="live-track-fill" style={{ width: `${percent}%` }}></div>
        </div>
      </div>

      <p className="live-footnote">
        {t('live.photosCaptured', {
          captured: Object.values(photos || {}).filter(Boolean).length,
          total: CAPTURE_ANGLES.length,
        })}
      </p>
    </div>
  );
}

interface RevealScreenProps {
  pose: AiGuideState;
  caption: string;
  assessment: Assessment | null;
  onViewResults: () => void;
  onRetake: () => void;
}

function RevealScreen({ pose, caption, assessment, onViewResults, onRetake }: RevealScreenProps) {
  const { t } = useLanguage();
  const riskLevel = (assessment?.risk_level || 'LOW').toUpperCase();
  const diagnosisCount = assessment?.diagnoses?.length || 0;

  return (
    <div className="live-content live-content--center">
      <div className="live-reveal-stage">
        <AiGuide state={pose} caption={caption} size="md" layout="stage" />
        <div className={`live-risk-badge live-risk-badge--${riskLevel.toLowerCase()}`}>
          <ShieldIcon />
          {t('live.risk', { level: t(`risk.${riskLevel}`) })}
        </div>
      </div>

      <h1 className="live-title live-title--sm">{t('live.whatIFound')}</h1>

      <p className="live-footnote">
        {diagnosisCount === 0
          ? t('live.noConditions')
          : t('live.conditionsDetected', {
              count: diagnosisCount,
              s: diagnosisCount === 1 ? '' : 's',
            })}
      </p>

      <button type="button" className="live-btn-primary" onClick={onViewResults}>
        {t('live.viewResults')}
        <ArrowIcon />
      </button>
      <button type="button" className="live-link-btn" onClick={onRetake}>
        {t('live.retake')}
      </button>
    </div>
  );
}

interface ErrorScreenProps {
  pose: AiGuideState;
  caption: string;
  onRetry: () => void;
  onExit: () => void;
}

function ErrorScreen({ pose, caption, onRetry, onExit }: ErrorScreenProps) {
  const { t } = useLanguage();

  return (
    <div className="live-content live-content--center">
      <AiGuide state={pose} caption={caption} size="md" layout="stage" />

      <h1 className="live-title live-title--sm">{t('live.tryAgain')}</h1>

      <button type="button" className="live-btn-primary" onClick={onRetry}>
        {t('live.retry')}
        <ArrowIcon />
      </button>
      <button type="button" className="live-link-btn" onClick={onExit}>
        {t('live.exitDashboard')}
      </button>
    </div>
  );
}

function XIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M7 2.5l4.5 4.5L7 11.5M2 7h9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9.5 12l1.8 1.8L15 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default LiveScreeningPage;
