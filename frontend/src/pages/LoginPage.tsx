import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { login } from '../api/auth';
import AuthSidePanel from '../components/AuthSidePanel';
import LanguageToggle from '../components/LanguageToggle';
import type { ApiErrorLike } from '../types/api';
import pyoneCareLogo from '../assets/brand/pyonecare-logo.png';

interface FieldErrors {
  email?: string;
  password?: string;
}

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const { login: authLogin, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const validate = (): boolean => {
    const newErrors: FieldErrors = {};

    if (!email.trim()) {
      newErrors.email = t('validation.emailRequired');
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = t('validation.emailInvalid');
    }

    if (!password) {
      newErrors.password = t('validation.passwordRequired');
    } else if (password.length < 8) {
      newErrors.password = t('validation.passwordMin');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    if (!validate()) {
      return;
    }

    setLoading(true);

    try {
      const response = await login({ email, password });

      if (response.success && response.data) {
        const { access_token, user } = response.data;
        authLogin(access_token, user || { id: 'current-user' });
        showToast(t('login.success'), 'success');
        navigate('/');
      }
    } catch (error) {
      const e = error as ApiErrorLike;
      const message =
        e.response?.data?.error?.message ||
        e.response?.data?.detail ||
        e.response?.data?.message ||
        t('login.failed');
      setServerError(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-lang-toggle">
        <LanguageToggle />
      </div>
      <div className="auth-card">
        <div className="auth-header">
          <img src={pyoneCareLogo} alt="PyoneCare" className="auth-logo-image" />
          <h1 className="auth-title">{t('login.title')}</h1>
          <p>{t('login.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label" htmlFor="email">{t('login.emailLabel')}</label>
            <input
              type="email"
              id="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={validate}
              placeholder={t('login.emailPlaceholder')}
              disabled={loading}
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">{t('login.passwordLabel')}</label>
            <input
              type="password"
              id="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={validate}
              placeholder={t('login.passwordPlaceholder')}
              disabled={loading}
            />
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          {serverError && <span className="form-error">{serverError}</span>}

          <div className="form-footer">
            <button type="submit" className="btn-primary btn-full" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner"></span>
                  {t('login.signingIn')}
                </>
              ) : (
                t('login.submit')
              )}
            </button>
          </div>
        </form>

        <div className="auth-switch">
          {t('login.noAccount')} <a href="/register">{t('login.signUp')}</a>
        </div>
      </div>

      <AuthSidePanel />
    </div>
  );
}

export default LoginPage;
