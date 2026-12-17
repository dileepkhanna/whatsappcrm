import { client } from './client';
import {
  UserDashboardData,
  AdminDashboardData,
  DashboardRange,
} from '../types/dashboard.types';

export const dashboardAPI = {
  getUserDashboard: (range: DashboardRange = '7d') =>
    client.get<UserDashboardData>(`/api/user/get_dashboard?range=${range}`),

  getAdminDashboard: () =>
    client.get<{ success: boolean; data: AdminDashboardData }>(
      '/api/admin/get_dashboard_for_user'
    ),
};
