import { useQuery } from '@tanstack/react-query';
import { dashboardKeys, fetchDashboardStats } from '../api';
import type { DashboardStats } from '../types';

// CONCEPT: useDashboardStats
// What it does: Fetches the org-wide dashboard stats once and caches them.
// Dashboard data is a snapshot — short staleTime (1 min) so the numbers stay
// current as attendance/leave change during the day.
export function useDashboardStats() {
  return useQuery({
    queryKey: dashboardKeys.stats(),
    queryFn: fetchDashboardStats,
    staleTime: 1000 * 60 * 1,
    refetchOnWindowFocus: true
  });
}

export type { DashboardStats };
