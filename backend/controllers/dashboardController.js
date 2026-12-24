import { getDashboard } from '../services/dashboardService.js';
import { success } from '../utils/http.js';

export async function getAdminDashboard(req, res) {
  return success(res, await getDashboard(), 'Dashboard retrieved');
}