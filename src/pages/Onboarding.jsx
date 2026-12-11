import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, LogOut } from 'lucide-react';

import Logo from '../components/Logo';
import { Spinner } from '../components/LoadingIndicator';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { getErrorMessage } from '../services/api';
import {
  ACCOUNT_TYPE_META,
  ACCOUNT_TYPES,
  APP_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
} from '../utils/constants';

const TYPE_ORDER = [ACCOUNT_TYPES.PERSONAL, ACCOUNT_TYPES.BUSINESS];

/**
 * First-time onboarding: the user picks a Personal or Business account type,
 * which determines their entire financial workspace from here on.
 */
export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { onboarded, loading, saveProfile } = useFinancialProfile();

  const [accountType, setAccountType] = useState(null);
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/';

  // Skip onboarding if a profile already exists (e.g. set at registration).
  useEffect(() => {
    if (!loading && onboarded) {
      navigate(from, { replace: true });
    }
  }, [loading, onboarded, navigate, from]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!accountType) {
      setError('Please choose an account type to continue.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await saveProfile({ accountType, defaultCurrency: currency });
      navigate(from, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'We couldn\u2019t save your profile. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="onboarding-shell">
      <div className="onboarding-card card">
        <header className="onboarding-head">
          <span className="onboarding-brand">
            <Logo size={34} />
            <span className="brand-name">{APP_NAME}</span>
          </span>
          <button type="button" className="onboarding-logout" onClick={logout}>
            <LogOut size={15} />
            Sign out
          </button>
        </header>

        <h1 className="onboarding-title">
          Welcome{user?.fullName ? `, ${user.fullName.split(/\s+/)[0]}` : ''}!
        </h1>
        <p className="onboarding-sub">
          Choose how you want to use {APP_NAME}. This sets up your dashboard and
          the way we track your money.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="type-grid" role="radiogroup" aria-label="Account type">
            {TYPE_ORDER.map((type) => {
              const meta = ACCOUNT_TYPE_META[type];
              const selected = accountType === type;

              return (
                <button
                  key={type}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`type-option${selected ? ' is-selected' : ''}`}
                  onClick={() => {
                    setAccountType(type);
                    setError('');
                  }}
                >
                  <span className="type-option-check" aria-hidden="true">
                    {selected ? <Check size={15} strokeWidth={3} /> : null}
                  </span>
                  <span className="type-option-label">{meta.label}</span>
                  <span className="type-option-tagline">{meta.tagline}</span>
                  <span className="type-option-desc">{meta.description}</span>
                </button>
              );
            })}
          </div>

          <label className="currency-field">
            <span className="currency-field-label">Preferred currency</span>
            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              disabled={submitting}
            >
              {CURRENCIES.map(({ code, label, symbol }) => (
                <option key={code} value={code}>
                  {code} — {label} ({symbol})
                </option>
              ))}
            </select>
          </label>

          {error ? (
            <p className="onboarding-error" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary onboarding-submit"
            disabled={submitting || !accountType}
          >
            {submitting ? <Spinner size={16} /> : null}
            {submitting ? 'Setting up…' : 'Continue'}
            {!submitting ? <ArrowRight size={17} /> : null}
          </button>
        </form>
      </div>
    </div>
  );
}
