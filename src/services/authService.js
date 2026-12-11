import api from './api';

/**
 * Authentication endpoints.
 *
 * LoginRequest  -> { email, password }
 * LoginResponse -> { accessToken, tokenType, userId, fullName, email }
 * RegisterRequest -> { fullName, email, password }
 * UserResponse  -> { userId, fullName, email, createdAt }
 */
export const authService = {
  async login({ email, password }) {
    const { data } = await api.post('/api/auth/login', { email, password });
    return data;
  },

  async register({ fullName, email, password }) {
    const { data } = await api.post('/api/auth/register', {
      fullName,
      email,
      password,
    });
    return data;
  },
};

export default authService;
