import api from './api';

/**
 * Financial profile API — the user's PERSONAL / BUSINESS account type and
 * currency preferences. All calls are scoped to the authenticated user by the
 * backend (the JWT subject), so no user id is ever sent from the client.
 */
const financialProfileService = {
  /** GET /api/financial-profile */
  async getProfile() {
    const { data } = await api.get('/api/financial-profile');
    return data;
  },

  /** PUT /api/financial-profile — creates on first call, updates after. */
  async saveProfile(payload) {
    const { data } = await api.put('/api/financial-profile', payload);
    return data;
  },
};

export default financialProfileService;
