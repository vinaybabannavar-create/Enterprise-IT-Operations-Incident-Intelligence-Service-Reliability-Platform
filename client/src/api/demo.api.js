import { apiRequest } from './client';

export const demoApi = {
  getStatus: () => apiRequest('/demo/status'),
  breakTarget: () => apiRequest('/demo/break', { method: 'POST' }),
  restoreTarget: () => apiRequest('/demo/restore', { method: 'POST' }),
  runMonitor: () => apiRequest('/demo/run-monitor', { method: 'POST' })
};
