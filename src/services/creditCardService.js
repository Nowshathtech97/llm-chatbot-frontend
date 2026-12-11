import api from './api';

/**
 * Credit card API. Every call is scoped to the authenticated user by the
 * backend (the JWT subject), so no user id is ever sent from the client.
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

const creditCardService = {
  /** GET /api/credit-cards — the user's cards with derived balances. */
  async listCards() {
    const { data } = await api.get('/api/credit-cards');
    return data;
  },

  /** GET /api/credit-cards/overview — totals, utilisation and bills. */
  async getOverview() {
    const { data } = await api.get('/api/credit-cards/overview');
    return data;
  },

  /** GET /api/credit-cards/{cardId} */
  async getCard(cardId) {
    const { data } = await api.get(`/api/credit-cards/${cardId}`);
    return data;
  },

  /** POST /api/credit-cards */
  async createCard(payload) {
    const { data } = await api.post('/api/credit-cards', payload);
    return data;
  },

  /** PUT /api/credit-cards/{cardId} */
  async updateCard(cardId, payload) {
    const { data } = await api.put(`/api/credit-cards/${cardId}`, payload);
    return data;
  },

  /** DELETE /api/credit-cards/{cardId} */
  async removeCard(cardId) {
    await api.delete(`/api/credit-cards/${cardId}`);
  },

  /** GET /api/credit-cards/{cardId}/transactions */
  async listTransactions(cardId) {
    const { data } = await api.get(`/api/credit-cards/${cardId}/transactions`);
    return data;
  },

  /** POST /api/credit-cards/{cardId}/transactions */
  async addTransaction(cardId, payload) {
    const { data } = await api.post(
      `/api/credit-cards/${cardId}/transactions`,
      payload
    );
    return data;
  },

  /** DELETE /api/credit-cards/{cardId}/transactions/{ccTransactionId} */
  async removeTransaction(cardId, ccTransactionId) {
    await api.delete(
      `/api/credit-cards/${cardId}/transactions/${ccTransactionId}`
    );
  },

  /** GET /api/credit-cards/{cardId}/statements */
  async listStatements(cardId) {
    const { data } = await api.get(`/api/credit-cards/${cardId}/statements`);
    return data;
  },

  /** POST /api/credit-cards/{cardId}/statements — generate a statement. */
  async addStatement(cardId, payload) {
    const { data } = await api.post(
      `/api/credit-cards/${cardId}/statements`,
      payload
    );
    return data;
  },

  /** GET /api/credit-cards/{cardId}/payments */
  async listPayments(cardId) {
    const { data } = await api.get(`/api/credit-cards/${cardId}/payments`);
    return data;
  },

  /** POST /api/credit-cards/{cardId}/payments — pay a card bill. */
  async addPayment(cardId, payload) {
    const { data } = await api.post(
      `/api/credit-cards/${cardId}/payments`,
      payload
    );
    return data;
  },
};

export { clean };
export default creditCardService;
