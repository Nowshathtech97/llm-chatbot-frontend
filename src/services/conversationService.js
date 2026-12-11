import api from './api';

/**
 * Conversation endpoints.
 *
 * ConversationPageResponse -> { conversations, page, size, totalElements, totalPages }
 * ConversationSummary      -> { conversationId, title, createdAt, updatedAt }
 * ConversationResponse     -> { conversationId, messages }
 * ConversationMessage      -> { role, message, timestamp }
 */
export const conversationService = {
  async list({ search, page = 0, size = 50, sort = 'newest' } = {}) {
    const params = { page, size, sort };
    if (search && search.trim()) {
      params.search = search.trim();
    }
    const { data } = await api.get('/api/conversations', { params });
    return data;
  },

  async getMessages(conversationId) {
    const { data } = await api.get(`/api/conversations/${conversationId}`);
    return data;
  },

  async create() {
    const { data } = await api.post('/api/conversations');
    return data;
  },

  async remove(conversationId) {
    await api.delete(`/api/conversations/${conversationId}`);
  },
};

export default conversationService;
