// REST API client connecting frontend directly to the live Express + MongoDB backend on Render.
// Gracefully falls back to localStorage only if backend is unreachable.

const DEFAULT_PROD_API = 'https://uniform-management-fk6n.onrender.com/api';
const ENV_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const RAW_BASE = ENV_BASE || DEFAULT_PROD_API;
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

async function request(endpoint, options = {}, timeoutMs = 20000) {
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
  publicBranding: () => request('/public-branding'),
  bootstrap: () => request('/bootstrap'),
  syncState: (statePayload) =>
    request('/state/sync', { method: 'PUT', body: JSON.stringify(statePayload) }, 25000),
  resetState: () => request('/state/reset', { method: 'POST' }, 25000),
  login: (credentials) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  me: () => request('/auth/me'),
};

export default apiService;
