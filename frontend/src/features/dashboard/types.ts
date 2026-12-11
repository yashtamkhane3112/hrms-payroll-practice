// CONCEPT: Dashboard Feature Types
// What it does: Describes the /api/dashboard/stats response shape.
//
// Backend returns org-wide aggregates (no ownership scope applied —
// dashboard:view is a full permission for all three roles):
//   { totalEmployees, activeEmployees, onLeave, departments, presentToday,
//     recent: [{ id, name, department }] }

export interface RecentEmployee {
  id: number;
  name: string;
  department: string | null;
}

export interface DashboardStats {
  totalEmployees: number;
  activeEmployees: number;
  onLeave: number;
  departments: number;
  presentToday: number;
  recent: RecentEmployee[];
}

export interface DashboardStatsResponse {
  success: true;
  data: DashboardStats;
}
