import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import AnalyticsService from '../services/AnalyticsService.js';

const router = express.Router();
router.use(protect);
router.get('/dashboard', authorize('admin', 'staff'), async (req, res) => {
  try {
    const analytics = await AnalyticsService.getDashboardAnalytics();
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
      error: error.message
    });
  }
});
router.get('/realtime', authorize('admin', 'staff'), async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        activeUsers: 0,
        recentActivity: {
          registrations: 0,
          policies: 0,
          claims: 0,
          payments: 0
        },
        systemHealth: {
          memory: { used: 0, total: 0 },
          uptime: process.uptime(),
          platform: process.platform
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch real-time stats',
      error: error.message
    });
  }
});

export default router;