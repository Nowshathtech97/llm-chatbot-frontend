import api from './api';

/**
 * In-app financial reminders. Every call is scoped to the authenticated user by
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

const reminderService = {
  /**
   * GET /api/reminders — optionally filtered to a single status
   * (PENDING | COMPLETED | DISMISSED).
   */
  async list(status, category, due) {
    const { data } = await api.get('/api/reminders', {
      params: clean({ status, category, due }),
    });
    return data;
  },

  /** GET /api/reminders/summary — pending total, overdue and due-soon. */
  async summary() {
    const { data } = await api.get('/api/reminders/summary');
    return data;
  },

  async preferences() {
    const { data } = await api.get('/api/reminders/preferences');
    return data;
  },

  async savePreferences(preferences) {
    const { data } = await api.put('/api/reminders/preferences', preferences);
    return data;
  },

  async markRead(reminderId) {
    const { data } = await api.patch(`/api/reminders/${reminderId}/read`);
    return data;
  },

  /** POST /api/reminders/generate — scan live data and create missing ones. */
  async generate() {
    const { data } = await api.post('/api/reminders/generate');
    return data;
  },

  /** PATCH /api/reminders/{reminderId}/complete */
  async complete(reminderId) {
    const { data } = await api.patch(`/api/reminders/${reminderId}/complete`);
    return data;
  },

  /** PATCH /api/reminders/{reminderId}/dismiss */
  async dismiss(reminderId) {
    const { data } = await api.patch(`/api/reminders/${reminderId}/dismiss`);
    return data;
  },

  /** DELETE /api/reminders/{reminderId} */
  async remove(reminderId) {
    await api.delete(`/api/reminders/${reminderId}`);
  },
};

export { clean };
export default reminderService;
