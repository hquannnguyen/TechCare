import axiosClient from './axiosClient';

export const authApi = {
  register: (data) => axiosClient.post('/auth/register', data),
  login: (data) => axiosClient.post('/auth/login', data),
  logout: () => axiosClient.post('/auth/logout'),
};

export const userApi = {
  getMe: () => axiosClient.get('/users/me'),
  updateMe: (data) => axiosClient.put('/users/me', data),
};

export const brandApi = {
  getAll: () => axiosClient.get('/brands'),
  create: (data) => axiosClient.post('/brands', data),
  update: (id, data) => axiosClient.put(`/brands/${id}`, data),
  remove: (id) => axiosClient.delete(`/brands/${id}`),
};

export const categoryApi = {
  getAll: () => axiosClient.get('/categories'),
  create: (data) => axiosClient.post('/categories', data),
  update: (id, data) => axiosClient.put(`/categories/${id}`, data),
  remove: (id) => axiosClient.delete(`/categories/${id}`),
};

export const deviceApi = {
  getMy: () => axiosClient.get('/devices/my'),
  create: (data) => axiosClient.post('/devices', data),
  update: (id, data) => axiosClient.put(`/devices/${id}`, data),
  remove: (id) => axiosClient.delete(`/devices/${id}`),
  searchAll: (params) => axiosClient.get('/devices', { params }),
};

export const repairApi = {
  addPart: (id, data, expectedVersion) => axiosClient.post(`/repair-requests/${id}/parts`, data, { params: { expectedVersion } }),
  changePartQuantity: (id, partId, quantity, expectedVersion) => axiosClient.patch(`/repair-requests/${id}/parts/${partId}`, { quantity, expectedVersion }),
  removePart: (id, partId, expectedVersion) => axiosClient.delete(`/repair-requests/${id}/parts/${partId}`, { params: { expectedVersion } }),
  respondExtraCost: (id, accept, expectedVersion) => axiosClient.patch(`/repair-requests/${id}/extra-cost-response`, { accept, expectedVersion }),
  create: (data) => axiosClient.post('/repair-requests', data),
  getMy: (status) => axiosClient.get('/repair-requests/my', { params: status ? { status } : {} }),
  searchAll: (params) => axiosClient.get('/repair-requests', { params }),
  getDetail: (id) => axiosClient.get(`/repair-requests/${id}`),
  submitQuote: (id, data) => axiosClient.put(`/repair-requests/${id}/quote`, data),
  respondQuote: (id, data) => axiosClient.patch(`/repair-requests/${id}/quote-response`, data),
  updateStatus: (id, data) => axiosClient.patch(`/repair-requests/${id}/status`, data),
};

export const statisticsApi = {
  getOverview: () => axiosClient.get('/statistics/overview'),
  getMonthly: (year) => axiosClient.get('/statistics/monthly', { params: { year } }),
};

export const notificationApi = {
  getFeed: (params = {}) => axiosClient.get('/notifications', { params }),
  getUnreadCount: () => axiosClient.get('/notifications/unread-count'),
  markAsRead: (id) => axiosClient.patch(`/notifications/${id}/read`),
  markAllAsRead: () => axiosClient.patch('/notifications/read-all'),
};
