import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ThemeToggle from './ThemeToggle';
import LanguageToggle from './LanguageToggle';
import pyoneCareIcon from '../assets/brand/pyonecare-icon.png';

function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const getInitials = (): string => {
    if (user?.full_name) {
      return user.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    if (user?.email) {
      return user.email[0].toUpperCase();
    }
    return 'U';
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <img src={pyoneCareIcon} alt="" className="navbar-brand-icon" />
          PyoneCare
        </Link>

        <div className="navbar-nav">
          <Link to="/" className={`navbar-link ${location.pathname === '/' ? 'active' : ''}`}>
            {t('nav.dashboard')}
          </Link>
          <Link
            to="/assessment/new"
            className={`navbar-link ${location.pathname.startsWith('/assessment') ? 'active' : ''}`}
          >
            {t('nav.newAssessment')}
          </Link>
          <Link
            to="/history"
            className={`navbar-link ${location.pathname === '/history' ? 'active' : ''}`}
          >
            {t('nav.history')}
          </Link>
        </div>

        <div className="navbar-user">
          <LanguageToggle />
          <ThemeToggle />
          <span className="navbar-user-name">{user?.full_name || user?.email || t('nav.user')}</span>
          <div className="navbar-user-avatar">{getInitials()}</div>
          <button onClick={logout} className="btn-secondary" style={{ padding: '0.5rem 1rem' }}>
            {t('nav.logout')}
          </button>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
