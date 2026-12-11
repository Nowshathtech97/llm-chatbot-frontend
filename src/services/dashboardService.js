import api from './api';

/**
 * Consolidated dashboard API. Scoped to the authenticated user by the backend
 * (the JWT subject), so no user id is ever sent from the client.
 */

const dashboardService = {
  /** GET /api/dashboard/overview — cash flow, cards, loans, investments,
   *  receivables / payables and reminders in a single currency. */
  async getOverview() {
    const { data } = await api.get('/api/dashboard/overview');
    return data;
  },
};

export default dashboardService;
