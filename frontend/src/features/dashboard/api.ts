import { api } from '@services/api';
import type { DashboardStatsResponse } from './types';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  stats: () => [...dashboardKeys.all, 'stats'] as const,
};

export async function fetchDashboardStats(): Promise<DashboardStatsResponse> {
  const response = await api.get<DashboardStatsResponse>('/dashboard/stats');
  return response.data;
}
