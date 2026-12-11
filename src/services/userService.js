import { STORAGE_KEYS } from '../utils/constants';

/**
 * The backend does NOT expose a "current user" endpoint. The authenticated
 * user is derived from the login response, so we persist the (non-sensitive)
 * profile locally to restore the session after a page refresh.
 *
 * Never store secrets or JWTs here — the token lives in `tokenStore` (api.js).
 */
export const userService = {
  getStoredUser() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.user);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  storeUser(user) {
    try {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } catch {
      /* ignore */
    }
  },

  clearUser() {
    try {
      localStorage.removeItem(STORAGE_KEYS.user);
    } catch {
      /* ignore */
    }
  },
};

export default userService;
