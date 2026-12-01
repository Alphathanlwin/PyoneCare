import type { TranslateFn } from '../context/LanguageContext';
import { CONDITION_LABELS } from '../data/clinicalLabels';
import type { Assessment } from '../types/api';

// Shared by LiveScreeningPage's reveal step and ResultPage's Dr. Ava treatment
// so both surfaces describe the same assessment the same way.
export function buildResultSummary(
  assessment: Assessment | null | undefined,
  t: TranslateFn
): string {
  const diagnoses = assessment?.diagnoses || [];
  const riskLevel = assessment?.risk_level;

  if (diagnoses.length === 0) {
    return t('summary.good');
  }

  const top = diagnoses[0].condition;
  const topLabel = CONDITION_LABELS[top] ? t(`conditions.${top}`) : top;
  const others = diagnoses.length - 1;
  const othersText =
    others > 0 ? t('summary.others', { count: others, s: others === 1 ? '' : 's' }) : '';

  if (riskLevel === 'HIGH') {
    return t('summary.high', { top: topLabel, others: othersText });
  }
  if (riskLevel === 'MEDIUM') {
    return t('summary.medium', { top: topLabel, others: othersText });
  }
  return t('summary.low', { top: topLabel, others: othersText });
}
