import { api, getApiBaseUrl } from './api.js';

export const meetingService = {
  async createMeeting(title = '') {
    const { data } = await api.post('/meetings', title ? { title } : {});
    return data.data.meeting;
  },

  async listMeetings() {
    const { data } = await api.get('/meetings');
    return data.data.meetings;
  },

  async getMeeting(roomId) {
    const { data } = await api.get(`/meetings/${encodeURIComponent(roomId)}`);
    return data.data.meeting;
  },

  async joinMeeting(roomId) {
    const { data } = await api.post(`/meetings/${encodeURIComponent(roomId)}/join`);
    return data.data.meeting;
  },

  async leaveMeeting(roomId) {
    const { data } = await api.post(`/meetings/${encodeURIComponent(roomId)}/leave`);
    return data.data.meeting;
  },

  leaveMeetingKeepalive(roomId) {
    const url = `${getApiBaseUrl()}/meetings/${encodeURIComponent(roomId)}/leave`;
    try {
      fetch(url, {
        method: 'POST',
        credentials: 'include',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
      }).catch(() => {});
    } catch {
      // Ignore unload cleanup errors
    }
  },

  async cancelMeeting(roomId) {
    const { data } = await api.post(`/meetings/${encodeURIComponent(roomId)}/cancel`);
    return data.data.meeting;
  },

  async endMeeting(roomId) {
    const { data } = await api.post(`/meetings/${encodeURIComponent(roomId)}/end`);
    return data.data.meeting;
  },

  async getLiveKitToken(roomId) {
    const { data } = await api.post(`/meetings/${encodeURIComponent(roomId)}/token`);
    return data.data;
  },
};
