import { apiRequest } from './client';

export const authApi = {
  me: () => apiRequest('/auth/me'),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  signup: (payload) => apiRequest('/auth/signup', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' })
};
