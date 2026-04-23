import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import NotificationService from '../services/NotificationService.js';

const router = express.Router();
router.use(protect);
router.get('/', async (req, res) => {
  try {
    res.json({
      success: true,
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications',
      error: error.message
    });
  }
});
router.get('/unread-count', async (req, res) => {
  try {
    res.json({
      success: true,
      count: 0
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count',
      error: error.message
    });
  }
});
router.post('/send', authorize('admin', 'staff'), async (req, res) => {
  try {
    const notification = await NotificationService.sendNotification(req.body);
    res.status(201).json({
      success: true,
      data: notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send notification',
      error: error.message
    });
  }
});

export default router;