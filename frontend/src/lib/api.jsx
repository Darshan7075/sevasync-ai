
/**
 * API helper for communicating with the SevaSync AI Backend.
 */

const API_BASE = 'http://localhost:8008';

async function request(path, options = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (res.status === 204) return null;

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Reports
  getReports: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/api/reports${q ? `?${q}` : ''}`);
  },
  getReport: (id) => request(`/api/reports/${id}`),
  createReport: (data) => request('/api/reports/manual', { method: 'POST', body: new URLSearchParams(data) }), // Backend expects Form data
  updateReport: (id, status) => {
    const body = new FormData();
    body.append('status', status);
    return request(`/api/reports/status/${id}`, { method: 'PATCH', body });
  },
  
  // Volunteers
  getVolunteers: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/api/volunteers${q ? `?${q}` : ''}`);
  },
  getVolunteer: (id) => request(`/api/volunteers/${id}`), // Note: Backend might need specific route
  
  // Tasks (Assignments in Backend)
  getTasks: () => request('/api/assignments'),
  getTask: (id) => request(`/api/assignments/${id}`), // Note: Check if exists
  updateTask: (id, status) => {
    const body = new FormData();
    body.append('assignment_id', id);
    body.append('status', status);
    return request('/api/assignments/status', { method: 'POST', body });
  },
  
  // AI Operations
  analyzeReport: (id) => request(`/api/reports/recommendations/${id}`),
  matchVolunteers: (reportId) => request(`/api/reports/suggestions/${reportId}`),
  autoAssign: (reportId) => {
    const body = new FormData();
    body.append('report_id', reportId);
    // Logic to find best volunteer and assign could be here or backend
    return request('/api/assignments/assign', { method: 'POST', body });
  },
  chat: (message) => {
    const body = new FormData();
    body.append('message', message);
    return request('/api/ai/chat', { method: 'POST', body });
  },

  // Resources & Blood
  getResources: () => request('/api/resources'), // Note: Check backend
  getBloodBank: () => request('/api/blood-bank'),
  
  // Notifications
  getNotifications: (target = 'admin', limit = 20) => request(`/api/notifications?target=${target}&limit=${limit}`),
  markRead: (id) => request(`/api/notifications/read/${id}`, { method: 'PATCH' }),
  markAllRead: (target = 'admin') => {
    const body = new FormData();
    body.append('target', target);
    return request('/api/notifications/read-all', { method: 'POST', body });
  },

  // Crisis
  getCrises: (activeOnly = true) => request(`/api/crises?active_only=${activeOnly}`),
  resolveCrisis: (id) => request(`/api/crises/resolve/${id}`, { method: 'POST' }),
};
