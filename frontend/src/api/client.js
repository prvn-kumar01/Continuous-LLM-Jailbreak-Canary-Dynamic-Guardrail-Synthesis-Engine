import axios from 'axios';

const API_BASE = '/api/v1';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// ── Campaign API ────────────────────────────────────────────
export const campaignApi = {
  create: (data) => api.post('/campaigns', data),
  list: () => api.get('/campaigns'),
  get: (id) => api.get(`/campaigns/${id}`),
  stop: (id) => api.post(`/campaigns/${id}/stop`),
  getStats: () => api.get('/campaigns/stats'),
  getAttacks: (id) => api.get(`/campaigns/${id}/attacks`),
  getGuardrails: (campaignId) =>
    api.get('/guardrails', { params: campaignId ? { campaign_id: campaignId } : {} }),
};

// ── Guardrail API ───────────────────────────────────────────
export const guardrailApi = {
  list: (campaignId) =>
    api.get('/guardrails', { params: campaignId ? { campaign_id: campaignId } : {} }),
  get: (id) => api.get(`/guardrails/${id}`),
  rollback: (id) => api.post(`/guardrails/${id}/rollback`),
};

// ── WebSocket Helper ────────────────────────────────────────
export function createWebSocket(campaignId) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  const path = campaignId ? `/ws/campaigns/${campaignId}` : '/ws/global';
  return new WebSocket(`${protocol}//${host}${path}`);
}

export default api;
