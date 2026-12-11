import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import financialProfileService from '../services/financialProfileService';
import { DEFAULT_CURRENCY } from '../utils/constants';
import { useAuth } from './AuthContext';

const FinancialProfileContext = createContext(null);

/**
 * Loads and exposes the authenticated user's financial profile (account type
 * and currency). Every financial page/dashboard relies on this to know whether
 * the user is on a Personal or Business account and to react to changes.
 */
export function FinancialProfileProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(isAuthenticated));
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setProfile(null);
      setError(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await financialProfileService.getProfile();
      setProfile(data);
      return data;
    } catch (err) {
      setError(err);
      setProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveProfile = useCallback(async (payload) => {
    const data = await financialProfileService.saveProfile(payload);
    setProfile(data);
    setError(null);
    return data;
  }, []);

  const value = useMemo(
    () => ({
      profile,
      loading,
      error,
      onboarded: Boolean(profile?.onboarded),
      accountType: profile?.accountType || null,
      currency: profile?.defaultCurrency || DEFAULT_CURRENCY,
      refresh,
      saveProfile,
    }),
    [profile, loading, error, refresh, saveProfile]
  );

  return (
    <FinancialProfileContext.Provider value={value}>
      {children}
    </FinancialProfileContext.Provider>
  );
}

export function useFinancialProfile() {
  const context = useContext(FinancialProfileContext);
  if (!context) {
    throw new Error(
      'useFinancialProfile must be used within a FinancialProfileProvider'
    );
  }
  return context;
}

export default FinancialProfileContext;
