import { apiRequest } from './client';

export const usersApi = {
  list: () => apiRequest('/users'),
  listAssignees: () => apiRequest('/users/assignees'),
  create: (payload) => apiRequest('/users', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/users/${id}`, { method: 'PATCH', body: payload })
};
