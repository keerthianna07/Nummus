import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const itemsApi = {
  list: (params) => api.get('/items', { params }).then(r => r.data.data),
  get: (id) => api.get(`/items/${id}`).then(r => r.data.data),
  create: (data) => api.post('/items', data).then(r => r.data.data),
  seed: () => api.post('/items/seed').then(r => r.data.data),
  update: (id, data) => api.put(`/items/${id}`, data).then(r => r.data.data),
  remove: (id) => api.delete(`/items/${id}`),
  handle: (id, outcome) => api.patch(`/items/${id}/handle`, { outcome }).then(r => r.data.data)
};
export const statsApi = () => api.get('/stats').then(r => r.data.data);
