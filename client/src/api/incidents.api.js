import { apiRequest } from './client';

export const incidentsApi = {
  list: (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        search.set(key, String(val));
      }
    });
    const qs = search.toString();
    return apiRequest(`/incidents${qs ? `?${qs}` : ''}`);
  },
  getById: (id) => apiRequest(`/incidents/${id}`),
  create: (payload) => apiRequest('/incidents', { method: 'POST', body: payload }),
  transition: (id, payload) =>
    apiRequest(`/incidents/${id}/transition`, { method: 'PATCH', body: payload }),
  assign: (id, payload) =>
    apiRequest(`/incidents/${id}/assign`, { method: 'PATCH', body: payload }),
  addComment: (id, payload) =>
    apiRequest(`/incidents/${id}/comments`, { method: 'POST', body: payload }),
  getSimilar: (id) => apiRequest(`/incidents/${id}/similar`)
};
