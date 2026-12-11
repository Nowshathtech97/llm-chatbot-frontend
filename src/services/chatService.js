import api from './api';

/**
 * Chat endpoint.
 *
 * ChatRequest  -> { conversationId?, message }
 * ChatResponse -> { conversationId, message, response }
 *
 * The backend returns a complete response (no streaming). If conversationId is
 * omitted, the backend creates a new conversation and titles it with the first
 * message.
 */
export const chatService = {
  async sendMessage({ conversationId, message }) {
    const payload = { message };
    if (conversationId) {
      payload.conversationId = conversationId;
    }
    const { data } = await api.post('/api/chat', payload);
    return data;
  },
};

export default chatService;
