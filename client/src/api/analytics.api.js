import { apiRequest } from './client';

export const analyticsApi = {
  getSummary: () => apiRequest('/analytics/summary')
};
