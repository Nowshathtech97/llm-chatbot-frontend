import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import authService from '../services/authService';
import userService from '../services/userService';
import { AUTH_EXPIRED_EVENT, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Restore the session synchronously from storage so there is no auth flash.
  const [token, setToken] = useState(() => tokenStore.get());
  const [user, setUser] = useState(() => userService.getStoredUser());

  const login = useCallback(async ({ email, password }) => {
    const response = await authService.login({ email, password });

    const nextUser = {
      userId: response.userId,
      fullName: response.fullName,
      email: response.email,
    };

    tokenStore.set(response.accessToken);
    userService.storeUser(nextUser);
    setToken(response.accessToken);
    setUser(nextUser);

    return nextUser;
  }, []);

  const register = useCallback((payload) => authService.register(payload), []);

  const logout = useCallback(() => {
    tokenStore.clear();
    userService.clearUser();
    setToken(null);
    setUser(null);
  }, []);

  // Global handler: any 401/403 from the API layer drops the session.
  useEffect(() => {
    const handleExpired = () => logout();
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, [logout]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      register,
      logout,
    }),
    [token, user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
