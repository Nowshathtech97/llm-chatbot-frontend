import api from './api';

/**
 * Dashboard analytics API.
 *
 * The backend aggregates everything from the authenticated user's own
 * transactions (the JWT subject), so no user id is ever sent from the client.
 * All figures come back grouped by a single currency — amounts in different
 * currencies are never added together or converted.
 */

// Drop empty filter values so the backend only receives what was actually set.
function clean(params) {
  const out = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      out[key] = value;
    }
  });
  return out;
}

const analyticsService = {
  /**
   * GET /api/analytics/overview — period totals, month-over-month comparison,
   * monthly chart series, category breakdown, recent transactions and the
   * per-currency totals used by the currency switcher.
   */
  async overview({ currency, startDate, endDate, recentLimit } = {}) {
    const { data } = await api.get('/api/reports/overview', {
      params: clean({ currency, startDate, endDate, recentLimit }),
    });
    return data;
  },

  async exportCsv({ currency, startDate, endDate } = {}) {
    const response = await api.get('/api/reports/export.csv', {
      params: clean({ currency, startDate, endDate }),
      responseType: 'blob',
    });
    return response.data;
  },
};

export default analyticsService;
