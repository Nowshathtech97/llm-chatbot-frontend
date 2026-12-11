import axios from 'axios';

import { STORAGE_KEYS } from '../utils/constants';

// Empty by default: requests go to the current origin and are proxied to the
// backend by the Vite dev server (see vite.config.js). Set VITE_API_BASE_URL to
// a full origin for production deployments that are not same-origin.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(
  /\/+$/,
  ''
);

// Fired whenever the backend rejects a request as unauthenticated/forbidden
// (the backend answers missing/expired JWTs with HTTP 403).
export const AUTH_EXPIRED_EVENT = 'cf:auth-expired';

export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(STORAGE_KEYS.token);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(STORAGE_KEYS.token, token);
    } catch {
      /* storage unavailable — session simply won't persist */
    }
  },
  clear() {
    try {
      localStorage.removeItem(STORAGE_KEYS.token);
    } catch {
      /* ignore */
    }
  },
};

/**
 * Normalised error type thrown by every service call.
 */
export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function extractMessage(error) {
  if (error.response) {
    const { data, status } = error.response;

    // Backend error envelope: { status, message }
    if (data && typeof data === 'object' && typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (typeof data === 'string' && data.trim()) {
      return data;
    }

    switch (status) {
      case 400:
        return 'The request was invalid. Please check your input.';
      case 401:
      case 403:
        return 'Your session has expired. Please sign in again.';
      case 404:
        return 'The requested item was not found.';
      case 409:
        return 'That email address is already registered.';
      case 500:
      default:
        return status >= 500
          ? 'The server ran into a problem. Please try again shortly.'
          : `Request failed (${status}).`;
    }
  }

  if (error.request) {
    return 'Unable to reach the server. Check your connection and try again.';
  }

  return error.message || 'Something went wrong. Please try again.';
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 90000,
});

// Attach the JWT to every outgoing request.
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalise errors and broadcast session expiry.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint = requestUrl.includes('/api/auth/');

    // Login/register legitimately return 401/409 — those are not session expiry.
    if ((status === 401 || status === 403) && !isAuthEndpoint) {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }

    return Promise.reject(new ApiError(extractMessage(error), status, error.response?.data));
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error instanceof ApiError && error.message) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export default api;
