import { api } from './api.js';

export const chatService = {
  async getHistory(roomId) {
    const { data } = await api.get(`/meetings/${encodeURIComponent(roomId)}/chat`);
    return data.data.messages;
  },

  async sendMessage(roomId, content) {
    const { data } = await api.post(`/meetings/${encodeURIComponent(roomId)}/chat`, {
      content,
    });
    return data.data.message;
  },
};
