import axios from 'axios';

const TOKEN_KEY = 'apisentinel-token';
const USER_KEY = 'apisentinel-user';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}
export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
export function setStoredUser(user) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {}
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      setToken(null);
      setStoredUser(null);
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error, fallback = 'Something went wrong') {
  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const endpointService = {
  list: (params) => api.get('/endpoints', { params }).then((r) => r.data.data.endpoints),
  get: (id) => api.get(`/endpoints/${id}`).then((r) => r.data.data.endpoint),
  create: (payload) => api.post('/endpoints', payload).then((r) => r.data.data.endpoint),
  update: (id, payload) => api.put(`/endpoints/${id}`, payload).then((r) => r.data.data.endpoint),
  remove: (id) => api.delete(`/endpoints/${id}`).then((r) => r.data),
};

export const monitorService = {
  check: (id) => api.post(`/monitor/${id}`).then((r) => r.data.data),
  history: (params) => api.get('/monitor/history', { params }).then((r) => r.data.data),
  endpointHistory: (id, params) => api.get(`/monitor/history/${id}`, { params }).then((r) => r.data.data),
};

export const dashboardService = {
  stats: () => api.get('/dashboard/stats').then((r) => r.data.data),
  activity: (limit = 20) => api.get('/dashboard/activity', { params: { limit } }).then((r) => r.data.data.activity),
  responseTimeHistory: (limit = 30) =>
    api.get('/dashboard/response-time-history', { params: { limit } }).then((r) => r.data.data.history),
};
