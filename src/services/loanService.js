import api from './api';

/**
 * Loans and EMI API. Every call is scoped to the authenticated user by the
 * backend (the JWT subject), so no user id is ever sent from the client.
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

const loanService = {
  /** GET /api/loans */
  async list() {
    const { data } = await api.get('/api/loans');
    return data;
  },

  /** GET /api/loans/overview */
  async getOverview() {
    const { data } = await api.get('/api/loans/overview');
    return data;
  },

  /** GET /api/loans/{loanId} */
  async get(loanId) {
    const { data } = await api.get(`/api/loans/${loanId}`);
    return data;
  },

  /** POST /api/loans */
  async create(payload) {
    const { data } = await api.post('/api/loans', payload);
    return data;
  },

  /** PUT /api/loans/{loanId} */
  async update(loanId, payload) {
    const { data } = await api.put(`/api/loans/${loanId}`, payload);
    return data;
  },

  /** DELETE /api/loans/{loanId} */
  async remove(loanId) {
    await api.delete(`/api/loans/${loanId}`);
  },

  /** GET /api/loans/{loanId}/schedule — the amortization schedule. */
  async getSchedule(loanId) {
    const { data } = await api.get(`/api/loans/${loanId}/schedule`);
    return data;
  },

  /** GET /api/loans/{loanId}/payments */
  async listPayments(loanId) {
    const { data } = await api.get(`/api/loans/${loanId}/payments`);
    return data;
  },

  /** POST /api/loans/{loanId}/payments */
  async addPayment(loanId, payload) {
    const { data } = await api.post(`/api/loans/${loanId}/payments`, payload);
    return data;
  },

  /** DELETE /api/loans/{loanId}/payments/{paymentId} */
  async removePayment(loanId, paymentId) {
    await api.delete(`/api/loans/${loanId}/payments/${paymentId}`);
  },
};

export { clean };
export default loanService;
