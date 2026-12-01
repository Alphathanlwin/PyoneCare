import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { getAssessment } from '../api/assessment';
import { useLanguage } from '../context/LanguageContext';
import AiGuide from '../components/AiGuide';
import RiskBadge from '../components/RiskBadge';
import DiagnosisCard from '../components/DiagnosisCard';
import RecommendationCard from '../components/RecommendationCard';
import ChatPanel from '../components/ChatPanel';
import NearbyClinics from '../components/NearbyClinics';
import { CONDITION_LABELS } from '../data/clinicalLabels';
import { buildResultSummary } from '../utils/resultSummary';
import type { Assessment, Recommendation } from '../types/api';

const formatDate = (isoString: string): string =>
  new Date(isoString).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

interface ResultLocationState {
  assessment?: Assessment;
}

function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const initialAssessment = (location.state as ResultLocationState | null)?.assessment ?? null;

  const [assessment, setAssessment] = useState<Assessment | null>(initialAssessment);
  const [loading, setLoading] = useState(!initialAssessment);
  const [error, setError] = useState('');

  useEffect(() => {
    if (assessment || !id) return undefined;

    let cancelled = false;

    const fetchAssessment = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await getAssessment(id);
        if (!cancelled && response.success && response.data) {
          setAssessment(response.data);
        }
      } catch {
        if (!cancelled) {
          setError(t('result.loadError'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAssessment();
    return () => {
      cancelled = true;
    };
  }, [id, assessment, t]);

  if (loading) {
    return (
      <div className="container result-page">
        <div className="result-loading">
          <span className="spinner"></span>
          {t('result.loading')}
        </div>
      </div>
    );
  }

  if (error || !assessment) {
    return (
      <div className="container result-page">
        <div className="result-error">
          <p>{error || t('result.notFound')}</p>
          <button type="button" className="btn-primary" onClick={() => navigate('/')}>
            {t('result.backToDashboard')}
          </button>
        </div>
      </div>
    );
  }

  const diagnoses = assessment.diagnoses || [];
  const recommendations: Recommendation[] = diagnoses.flatMap((d) =>
    (d.recommendations || []).map((r) => ({
      ...r,
      conditionLabel: CONDITION_LABELS[d.condition]
        ? t(`conditions.${d.condition}`)
        : d.condition,
    }))
  );

  return (
    <div className="container result-page">
      <div className="result-header">
        <div className="result-header-top">
          <span className="result-date">{formatDate(assessment.created_at)}</span>
          <RiskBadge level={assessment.risk_level} size="lg" />
        </div>

        <div className="result-ava-row">
          <AiGuide state="reveal" caption={buildResultSummary(assessment, t)} size="sm" layout="float" />
        </div>

        <h1 className="page-title">{t('result.title')}</h1>
      </div>

      <section className="result-section">
        <h2 className="result-section-title">{t('result.conditionsDetected')}</h2>
        {diagnoses.length === 0 ? (
          <p className="text-muted">{t('result.noConditions')}</p>
        ) : (
          <div className="diagnosis-list">
            {diagnoses.map((d) => (
              <DiagnosisCard
                key={d.id}
                condition={d.condition}
                explanation={d.explanation}
                triggeredRules={d.triggered_rules}
              />
            ))}
          </div>
        )}
      </section>

      {recommendations.length > 0 && (
        <section className="result-section">
          <h2 className="result-section-title">{t('result.recommendations')}</h2>
          <div className="recommendation-timeline">
            {recommendations.map((r) => (
              <RecommendationCard key={r.id} action={r.action} urgency={r.urgency} conditionLabel={r.conditionLabel} />
            ))}
          </div>
        </section>
      )}

      <section className="result-section">
        <h2 className="result-section-title">{t('result.findDentist')}</h2>
        <NearbyClinics />
      </section>

      <section className="result-section">
        <h2 className="result-section-title">{t('result.haveQuestion')}</h2>
        <ChatPanel assessmentId={assessment.id} />
      </section>

      <div className="result-disclaimer">
        <InfoIcon />
        {t('result.disclaimer')}
      </div>

      <div className="result-actions">
        <button type="button" className="btn-secondary" onClick={() => navigate('/history')}>
          {t('result.viewHistory')}
        </button>
        <button type="button" className="btn-primary" onClick={() => navigate('/assessment/new')}>
          {t('result.startNew')}
        </button>
      </div>
    </div>
  );
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7 6.3v3.4M7 4.3v.01" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default ResultPage;
