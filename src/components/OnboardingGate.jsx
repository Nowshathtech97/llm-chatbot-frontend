import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useFinancialProfile } from '../context/FinancialProfileContext';
import { Spinner } from './LoadingIndicator';

/**
 * Ensures the authenticated user has completed onboarding (chosen an account
 * type) before any financial page renders. Sits inside the auth-protected tree,
 * so `useAuth()` already guarantees a session here.
 */
export default function OnboardingGate() {
  const { loading, onboarded, error, refresh } = useFinancialProfile();
  const location = useLocation();

  if (loading) {
    return (
      <div className="app-loading" role="status" aria-live="polite">
        <Spinner size={26} />
        <span>Loading your workspace…</span>
      </div>
    );
  }

  // Only redirect once the profile loaded successfully; a failed request must
  // not bounce the user into an onboarding loop.
  if (error && !onboarded) {
    return (
      <div className="app-loading" role="alert">
        <span>We couldn&apos;t load your financial profile.</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={refresh}>
          Retry
        </button>
      </div>
    );
  }

  if (!onboarded) {
    return <Navigate to="/onboarding" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
