import api from './api';

/**
 * Transactions and category catalogue API. Every call is scoped to the
 * authenticated user by the backend (the JWT subject), so no user id is ever
 * sent from the client.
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

const transactionService = {
  /** GET /api/transactions — filtered, paginated, with per-currency totals. */
  async list(filters = {}) {
    const { data } = await api.get('/api/transactions', {
      params: clean(filters),
    });
    return data;
  },

  /** GET /api/transactions/{id} */
  async get(transactionId) {
    const { data } = await api.get(`/api/transactions/${transactionId}`);
    return data;
  },

  /** POST /api/transactions */
  async create(payload) {
    const { data } = await api.post('/api/transactions', payload);
    return data;
  },

  /** PUT /api/transactions/{id} */
  async update(transactionId, payload) {
    const { data } = await api.put(`/api/transactions/${transactionId}`, payload);
    return data;
  },

  /** DELETE /api/transactions/{id} */
  async remove(transactionId) {
    await api.delete(`/api/transactions/${transactionId}`);
  },

  /** GET /api/transaction-categories */
  async listCategories(filters = {}) {
    const { data } = await api.get('/api/transaction-categories', {
      params: clean(filters),
    });
    return data;
  },

  /** POST /api/transaction-categories — add a custom category. */
  async createCategory(payload) {
    const { data } = await api.post('/api/transaction-categories', payload);
    return data;
  },
};

export default transactionService;
