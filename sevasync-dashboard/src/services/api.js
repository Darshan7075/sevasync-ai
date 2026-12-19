import axios from 'axios';
import { demoApiAdapter } from './demoApi.js';

const API_BASE_URL = 'https://demo.invalid';

const api = axios.create({
  baseURL: API_BASE_URL,
  adapter: demoApiAdapter,
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('sevasync_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('sevasync_access_token');
      localStorage.removeItem('sevasync_user');
      window.dispatchEvent(new Event('sevasync:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export const authenticatedWebSocketUrl = () => {
  throw new Error('Realtime backend connections are disabled in the public demo.');
};

export const reportService = {
  getAll: () => api.get('/reports'),
  create: (data) => api.post('/reports', data),
  getStats: () => api.get('/analytics/stats'),
  updateStatus: (id, status) => api.patch(`/reports/${id}/status?status=${status}`),
  delete: (id) => api.delete(`/reports/${id}`),
};

export const volunteerService = {
  getAll: () => api.get('/volunteers'),
  create: (data) => api.post('/volunteers', data),
  updateProfile: (id, data) => api.put(`/volunteers/${id}`, data),
  assign: (reportId, volunteerId) => api.post(`/assign/${reportId}/${volunteerId}`),
};

export const bloodService = {
  getDonors: () => api.get('/blood/donors'),
  getInventory: () => api.get('/blood/inventory'),
  recordDonation: (donorId, units) => api.post(`/blood/donate/${donorId}?units=${units}`),
};

export const resourceService = {
  getAll: () => api.get('/resources'),
  create: (data) => api.post('/resources', data),
  restock: (id, qty) => api.patch(`/resources/${id}/restock?quantity=${qty}`),
  dispatch: (id, qty) => api.patch(`/resources/${id}/dispatch?quantity=${qty}`)
};

export const settingsService = {
  getSettings: () => api.get('/settings'),
  updateSetting: (key, value, category = "General") => api.post('/settings', { key, value, category }),
};

export const userService = {
  signup: (data) => api.post('/users/signup', data),
  login: (email, password) => api.post('/users/login', { email, password }, { timeout: 15000 }),
  me: () => api.get('/users/me'),
  getAll: () => api.get('/users'),
  updateStatus: (id, status) => api.patch(`/users/${id}/status`, { status }),
  updateRole: (id, role) => api.patch(`/users/${id}/role`, { role }),
  delete: (id) => api.delete(`/users/${id}`),
};

export const chatService = {
  sendMessage: (message) => api.post('/chat', { message }),
};

export const aiService = {
  getStatus: () => api.get('/api/ai/status'),
  predictUrgency: (payload) => api.post('/api/ai/predict-urgency', payload),
  classifyReport: (payload) => api.post('/api/ai/classify-report', payload),
  matchVolunteers: (payload) => api.post('/api/ai/match-volunteers', payload),
  predictResources: (payload) => api.post('/api/ai/predict-resources', payload),
  askAssistant: (payload) => api.post('/api/ai/assistant', payload),
};

export default api;
