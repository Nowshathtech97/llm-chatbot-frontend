import api from './api';

const savingsGoalService = {
  async list(currency) {
    const { data } = await api.get('/api/savings-goals', { params: currency ? { currency } : {} });
    return data;
  },
  async create(goal) {
    const { data } = await api.post('/api/savings-goals', goal);
    return data;
  },
  async update(id, goal) {
    const { data } = await api.put(`/api/savings-goals/${id}`, goal);
    return data;
  },
  async remove(id) {
    await api.delete(`/api/savings-goals/${id}`);
  },
};

export default savingsGoalService;
