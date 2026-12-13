import { describe, it, expect, beforeEach } from 'vitest';

import {
  ApiError,
  getErrorMessage,
  tokenStore,
  AUTH_EXPIRED_EVENT,
  API_BASE_URL,
} from './api';

describe('tokenStore', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  it('round-trips the access token through storage', () => {
    expect(tokenStore.get()).toBeNull();
    tokenStore.set('jwt-abc');
    expect(tokenStore.get()).toBe('jwt-abc');
    tokenStore.clear();
    expect(tokenStore.get()).toBeNull();
  });
});

describe('getErrorMessage', () => {
  it('prefers the normalised ApiError message', () => {
    expect(getErrorMessage(new ApiError('Session expired', 403))).toBe('Session expired');
  });

  it('falls back to a plain Error message', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
  });

  it('uses the provided fallback for unknown values', () => {
    expect(getErrorMessage(null, 'Try again')).toBe('Try again');
  });
});

describe('API configuration', () => {
  it('uses a same-origin base URL by default so the Vite proxy handles /api', () => {
    expect(API_BASE_URL).toBe('');
  });

  it('exposes the auth-expired event name used to force re-login', () => {
    expect(AUTH_EXPIRED_EVENT).toBe('cf:auth-expired');
  });
});
