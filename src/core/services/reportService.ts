import { adminAPI } from "./apiClient";

export const reportService = {
  async getDashboardStats() {
    try {
      const stats = await adminAPI.getStats().catch(() => null);
      if (stats) {
        return {
          totalRevenue: stats.totalRevenue || 0,
          totalOrders: stats.totalOrders || 0,
          totalCustomers: stats.totalUsers || 0,
          totalProducts: stats.totalProducts || 0
        };
      }
      return { totalRevenue: 0, totalOrders: 0, totalCustomers: 0, totalProducts: 0 };
    } catch (err) {
      return { totalRevenue: 0, totalOrders: 0, totalCustomers: 0, totalProducts: 0 };
    }
  }
};
