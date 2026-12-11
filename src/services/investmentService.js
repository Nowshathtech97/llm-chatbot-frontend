import api from './api';

/**
 * Investment portfolio API. Every call is scoped to the authenticated user by
 * the backend (the JWT subject), so no user id is ever sent from the client.
 */

function clean(params) {
  const out = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      out[key] = value;
    }
  });
  return out;
}

const investmentService = {
  /** GET /api/investments */
  async list() {
    const { data } = await api.get('/api/investments');
    return data;
  },

  /** GET /api/investments/overview — cost basis, value, P&L, allocations. */
  async getOverview() {
    const { data } = await api.get('/api/investments/overview');
    return data;
  },

  /** GET /api/investments/{investmentId} */
  async get(investmentId) {
    const { data } = await api.get(`/api/investments/${investmentId}`);
    return data;
  },

  /** POST /api/investments */
  async create(payload) {
    const { data } = await api.post('/api/investments', payload);
    return data;
  },

  /** PUT /api/investments/{investmentId} */
  async update(investmentId, payload) {
    const { data } = await api.put(`/api/investments/${investmentId}`, payload);
    return data;
  },

  /** DELETE /api/investments/{investmentId} */
  async remove(investmentId) {
    await api.delete(`/api/investments/${investmentId}`);
  },

  /** GET /api/investments/{investmentId}/transactions */
  async listTransactions(investmentId) {
    const { data } = await api.get(
      `/api/investments/${investmentId}/transactions`
    );
    return data;
  },

  /** POST /api/investments/{investmentId}/transactions */
  async addTransaction(investmentId, payload) {
    const { data } = await api.post(
      `/api/investments/${investmentId}/transactions`,
      payload
    );
    return data;
  },

  /** DELETE /api/investments/{investmentId}/transactions/{transactionId} */
  async removeTransaction(investmentId, transactionId) {
    await api.delete(
      `/api/investments/${investmentId}/transactions/${transactionId}`
    );
  },

  /** GET /api/investments/{investmentId}/valuations */
  async listValuations(investmentId) {
    const { data } = await api.get(
      `/api/investments/${investmentId}/valuations`
    );
    return data;
  },

  /** POST /api/investments/{investmentId}/valuations */
  async addValuation(investmentId, payload) {
    const { data } = await api.post(
      `/api/investments/${investmentId}/valuations`,
      payload
    );
    return data;
  },

  /** DELETE /api/investments/{investmentId}/valuations/{valuationId} */
  async removeValuation(investmentId, valuationId) {
    await api.delete(
      `/api/investments/${investmentId}/valuations/${valuationId}`
    );
  },
};

export { clean };
export default investmentService;
