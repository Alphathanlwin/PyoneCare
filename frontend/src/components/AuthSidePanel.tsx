import { useLanguage } from '../context/LanguageContext';
import authIllustration from '../assets/brand/auth-illustration.png';

// Branded illustration shown alongside the login/register forms on wide
// screens — hidden on narrow viewports (see .auth-side in index.css) so the
// form stays the only thing on screen on mobile.
function AuthSidePanel() {
  const { t } = useLanguage();

  return (
    <div className="auth-side" aria-hidden="true">
      <img src={authIllustration} alt="" className="auth-side-illustration" />
      <h2 className="auth-side-title">{t('auth.sideTitle')}</h2>
      <p className="auth-side-subtitle">{t('auth.sideSubtitle')}</p>
    </div>
  );
}

export default AuthSidePanel;
