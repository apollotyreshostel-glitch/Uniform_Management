// Future-ready REST API client structure for Phase 2 MongoDB/Express integration.
// In Phase 1, the frontend operates fully against localStorage via AppContext.

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  if (!response.ok) {
    throw new Error(`API error (${response.status}): ${response.statusText}`);
  }
  return response.json();
}

export const apiService = {
  health: () => request('/health'),
  // Planned Phase 2 endpoints:
  // dashboard: { getSummary: (params) => request(`/dashboard?${new URLSearchParams(params)}`) },
  // issues: { list: () => request('/issues'), create: (payload) => request('/issues', { method: 'POST', body: JSON.stringify(payload) }) },
  // stock: { list: () => request('/stock'), addTransaction: (payload) => request('/stock/transactions', { method: 'POST', body: JSON.stringify(payload) }) },
  // categories: { list: () => request('/categories'), save: (payload) => request('/categories', { method: 'POST', body: JSON.stringify(payload) }) },
  // uniforms: { list: () => request('/uniforms'), save: (payload) => request('/uniforms', { method: 'POST', body: JSON.stringify(payload) }) },
  // plans: { list: () => request('/plans'), save: (payload) => request('/plans', { method: 'POST', body: JSON.stringify(payload) }) },
  // notes: { list: () => request('/notes'), save: (payload) => request('/notes', { method: 'POST', body: JSON.stringify(payload) }) },
  // admin: { getSettings: () => request('/admin/settings'), updateSettings: (payload) => request('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }) },
};

export default apiService;
