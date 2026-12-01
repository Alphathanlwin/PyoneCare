import { useLanguage } from '../context/LanguageContext';

interface RiskBadgeProps {
  level: string | null | undefined;
  size?: 'sm' | 'md' | 'lg';
}

function RiskBadge({ level, size = 'md' }: RiskBadgeProps) {
  const { t } = useLanguage();
  const normalized = (level || '').toUpperCase();
  const label = normalized ? t(`risk.${normalized}`) : '';

  return (
    <span className={`risk-badge risk-badge--${normalized.toLowerCase()} risk-badge--${size}`}>
      <span className="risk-badge-dot"></span>
      {label}
    </span>
  );
}

export default RiskBadge;
