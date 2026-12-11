import { apiRequest } from './client';

export const teamsApi = {
  list: () => apiRequest('/teams'),
  create: (payload) => apiRequest('/teams', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/teams/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => apiRequest(`/teams/${id}`, { method: 'DELETE' })
};
