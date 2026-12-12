import { getStats } from '../services/statsService.js';

export async function getDashboardStats(req, res) {
  res.json({ success: true, data: await getStats() });
}
