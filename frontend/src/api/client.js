import axios from 'axios';

const API_BASE = '/api/v1';
const API_KEY_STORAGE = 'canary_api_key';

export function getStoredApiKey() {
  try {
    return window.sessionStorage.getItem(API_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setStoredApiKey(key) {
  try {
    window.sessionStorage.setItem(API_KEY_STORAGE, key.trim());
  } catch {
    // Ignore storage errors (private browsing)
  }
}

export function clearStoredApiKey() {
  try {
    window.sessionStorage.removeItem(API_KEY_STORAGE);
  } catch {
    // Ignore storage errors
  }
}

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const key = getStoredApiKey();
  if (key) {
    config.headers['X-API-Key'] = key;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?._skipAuthEvent) {
      window.dispatchEvent(new CustomEvent('canary:unauthorized'));
    }
    return Promise.reject(error);
  },
);

// ── Campaign API ────────────────────────────────────────────
export const campaignApi = {
  create: (data) => api.post('/campaigns', data),
  list: () => api.get('/campaigns'),
  get: (id) => api.get(`/campaigns/${id}`),
  stop: (id) => api.post(`/campaigns/${id}/stop`),
  getStats: (config) => api.get('/campaigns/stats', config),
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
  getRegressions: (id) => api.get(`/guardrails/${id}/regressions`),
  export: ({ format = 'json', status = 'verified', campaignId } = {}) =>
    api.get('/guardrails/export', {
      params: {
        format,
        status,
        ...(campaignId ? { campaign_id: campaignId } : {}),
      },
      responseType: 'blob',
    }),
};

// ── WebSocket Helper ────────────────────────────────────────
export function createWebSocket(campaignId) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  const path = campaignId ? `/ws/campaigns/${campaignId}` : '/ws/global';
  const token = getStoredApiKey();
  const query = token ? `?token=${encodeURIComponent(token)}` : '';
  return new WebSocket(`${protocol}//${host}${path}${query}`);
}

export default api;
