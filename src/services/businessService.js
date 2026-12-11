import api from './api';

/**
 * Business sales / receivables and payables API. Every call is scoped to the
 * authenticated user by the backend (the JWT subject), so no user id is ever
 * sent from the client.
 */

const BASE = '/api/business';

function clean(params) {
  const out = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      out[key] = value;
    }
  });
  return out;
}

const businessService = {
  // ---------------------------------------------------------------
  // Customers
  // ---------------------------------------------------------------
  async listCustomers() {
    const { data } = await api.get(`${BASE}/customers`);
    return data;
  },
  async getCustomer(customerId) {
    const { data } = await api.get(`${BASE}/customers/${customerId}`);
    return data;
  },
  async createCustomer(payload) {
    const { data } = await api.post(`${BASE}/customers`, payload);
    return data;
  },
  async updateCustomer(customerId, payload) {
    const { data } = await api.put(`${BASE}/customers/${customerId}`, payload);
    return data;
  },
  async removeCustomer(customerId) {
    await api.delete(`${BASE}/customers/${customerId}`);
  },

  // ---------------------------------------------------------------
  // Invoices
  // ---------------------------------------------------------------
  async listInvoices() {
    const { data } = await api.get(`${BASE}/invoices`);
    return data;
  },
  async getInvoice(invoiceId) {
    const { data } = await api.get(`${BASE}/invoices/${invoiceId}`);
    return data;
  },
  async createInvoice(payload) {
    const { data } = await api.post(`${BASE}/invoices`, payload);
    return data;
  },
  async updateInvoice(invoiceId, payload) {
    const { data } = await api.put(`${BASE}/invoices/${invoiceId}`, payload);
    return data;
  },
  async removeInvoice(invoiceId) {
    await api.delete(`${BASE}/invoices/${invoiceId}`);
  },
  async issueInvoice(invoiceId) {
    const { data } = await api.post(`${BASE}/invoices/${invoiceId}/issue`);
    return data;
  },
  async cancelInvoice(invoiceId) {
    const { data } = await api.post(`${BASE}/invoices/${invoiceId}/cancel`);
    return data;
  },

  // ---------------------------------------------------------------
  // Invoice payments (receipts)
  // ---------------------------------------------------------------
  async listInvoicePayments(invoiceId) {
    const { data } = await api.get(`${BASE}/invoices/${invoiceId}/payments`);
    return data;
  },
  async addInvoicePayment(invoiceId, payload) {
    const { data } = await api.post(
      `${BASE}/invoices/${invoiceId}/payments`,
      payload
    );
    return data;
  },
  async removeInvoicePayment(invoiceId, paymentId) {
    await api.delete(`${BASE}/invoices/${invoiceId}/payments/${paymentId}`);
  },

  // ---------------------------------------------------------------
  // Receivables dashboard
  // ---------------------------------------------------------------
  async getReceivables() {
    const { data } = await api.get(`${BASE}/receivables`);
    return data;
  },

  // ---------------------------------------------------------------
  // Suppliers
  // ---------------------------------------------------------------
  async listSuppliers() {
    const { data } = await api.get(`${BASE}/suppliers`);
    return data;
  },
  async getSupplier(supplierId) {
    const { data } = await api.get(`${BASE}/suppliers/${supplierId}`);
    return data;
  },
  async createSupplier(payload) {
    const { data } = await api.post(`${BASE}/suppliers`, payload);
    return data;
  },
  async updateSupplier(supplierId, payload) {
    const { data } = await api.put(`${BASE}/suppliers/${supplierId}`, payload);
    return data;
  },
  async removeSupplier(supplierId) {
    await api.delete(`${BASE}/suppliers/${supplierId}`);
  },

  // ---------------------------------------------------------------
  // Bills
  // ---------------------------------------------------------------
  async listBills() {
    const { data } = await api.get(`${BASE}/bills`);
    return data;
  },
  async getBill(billId) {
    const { data } = await api.get(`${BASE}/bills/${billId}`);
    return data;
  },
  async createBill(payload) {
    const { data } = await api.post(`${BASE}/bills`, payload);
    return data;
  },
  async updateBill(billId, payload) {
    const { data } = await api.put(`${BASE}/bills/${billId}`, payload);
    return data;
  },
  async removeBill(billId) {
    await api.delete(`${BASE}/bills/${billId}`);
  },

  // ---------------------------------------------------------------
  // Bill payments
  // ---------------------------------------------------------------
  async listBillPayments(billId) {
    const { data } = await api.get(`${BASE}/bills/${billId}/payments`);
    return data;
  },
  async addBillPayment(billId, payload) {
    const { data } = await api.post(`${BASE}/bills/${billId}/payments`, payload);
    return data;
  },
  async removeBillPayment(billId, paymentId) {
    await api.delete(`${BASE}/bills/${billId}/payments/${paymentId}`);
  },

  // ---------------------------------------------------------------
  // Payables dashboard
  // ---------------------------------------------------------------
  async getPayables() {
    const { data } = await api.get(`${BASE}/payables`);
    return data;
  },
};

export { clean };
export default businessService;
