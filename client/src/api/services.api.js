import { apiRequest } from './client';

export const servicesApi = {
  list: () => apiRequest('/services'),
  getById: (id) => apiRequest(`/services/${id}`),
  create: (payload) => apiRequest('/services', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/services/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => apiRequest(`/services/${id}`, { method: 'DELETE' })
};
