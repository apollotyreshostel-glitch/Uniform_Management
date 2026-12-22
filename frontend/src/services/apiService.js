// REST API client connecting frontend to Express + MongoDB backend.
// Gracefully falls back to localStorage when VITE_API_BASE_URL is empty or backend is unreachable.

const ENV_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const RAW_BASE = ENV_BASE || (import.meta.env.PROD ? '/api' : '');
export const API_BASE_URL = RAW_BASE;
export const IS_API_CONFIGURED = Boolean(RAW_BASE);

function getAuthHeader() {
  try {
    const token = window.localStorage.getItem('usms_auth_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function request(endpoint, options = {}, timeoutMs = 8000) {
  if (!RAW_BASE) throw new Error('API_BASE_URL not configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${RAW_BASE}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.message || `API error (${response.status})`);
    }
    return response.json();
  } finally {
    clearTimeout(timer);
  }
}

export const apiService = {
  health: () => request('/health'),
  bootstrap: () => request('/bootstrap'),
  syncState: (statePayload) =>
    request('/state/sync', { method: 'PUT', body: JSON.stringify(statePayload) }, 12000),
  resetState: () => request('/state/reset', { method: 'POST' }, 12000),
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  me: () => request('/auth/me'),
};

export default apiService;
