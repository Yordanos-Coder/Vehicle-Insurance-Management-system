import Notification from '../models/Notification.js';
import NotificationService from '../services/NotificationService.js';
export const getUserNotifications = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category = null,
      priority = null,
      unreadOnly = false,
      search = null
    } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      category,
      priority,
      unreadOnly: unreadOnly === 'true'
    };

    let notifications = await Notification.getUserNotifications(req.user.id, options);
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      notifications = notifications.filter(notif => 
        searchRegex.test(notif.title) || searchRegex.test(notif.message)
      );
    }
    const transformedNotifications = notifications.map(notif => ({
      id: notif._id,
      title: notif.title,
      message: notif.message,
      type: notif.type,
      category: notif.category,
      priority: notif.priority,
      isRead: notif.isRead,
      createdAt: notif.createdAt,
      actions: notif.actions,
      sender: notif.sender,
      relatedEntities: notif.relatedEntities,
      metadata: notif.metadata
    }));

    res.json({
      success: true,
      data: transformedNotifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: transformedNotifications.length
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications',
      error: error.message
    });
  }
};
export const getUnreadCount = async (req, res) => {
  try {

    const notificationCount = await Notification.getUnreadCount(req.user.id);
    let paymentReminderCount = 0;
    if (req.user.role === 'customer') {
      const PaymentReminder = (await import('../models/PaymentReminder.js')).default;
      paymentReminderCount = await PaymentReminder.countDocuments({
        customerId: req.user.id,
        status: { $nin: ['paid', 'cancelled'] }
      });
    }
    
    const totalCount = notificationCount + paymentReminderCount;
    
    res.json({
      success: true,
      count: totalCount,
      breakdown: {
        notifications: notificationCount,
        paymentReminders: paymentReminderCount
      }
    });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count',
      error: error.message
    });
  }
};
export const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user.id
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    await notification.markAsRead();

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read',
      error: error.message
    });
  }
};
export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, isRead: false },
      { 
        isRead: true, 
        readAt: new Date(),
        status: 'read'
      }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark all notifications as read',
      error: error.message
    });
  }
};
export const archiveNotification = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user.id
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }t

    await notification.markAsArchived();

    res.json({
      success: true,
      message: 'Notification archived'
    });
  } catch (error) {
    console.error('Error archiving notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to archive notification',
      error: error.message
    });
  }
};
export const getNotificationDetails = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user.id
    })
    .populate('sender', 'fullName email role')
    .populate('relatedEntities.policyId', 'policyNumber')
    .populate('relatedEntities.claimId', 'claimNumber');

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      data: {
        id: notification._id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        category: notification.category,
        priority: notification.priority,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
        actions: notification.actions,
        sender: notification.sender,
        relatedEntities: notification.relatedEntities,
        metadata: notification.metadata,
        deliveryStatus: notification.deliveryStatus
      }
    });
  } catch (error) {
    console.error('Error fetching notification details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification details',
      error: error.message
    });
  }
};
export const sendNotification = async (req, res) => {
  try {
    const {
      recipient,
      recipientRole,
      title,
      message,
      type,
      category,
      priority = 'medium',
      actions = [],
      channels = { inApp: { enabled: true } }
    } = req.body;
    if (!recipient || !title || !message || !type || !category) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: recipient, title, message, type, category'
      });
    }

    const notification = await NotificationService.createNotification({
      recipient,
      recipientRole,
      sender: req.user.id,
      senderRole: req.user.role,
      title,
      message,
      type,
      category,
      priority,
      actions,
      channels
    });

    res.status(201).json({
      success: true,
      data: {
        id: notification._id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        category: notification.category,
        priority: notification.priority,
        createdAt: notification.createdAt
      },
      message: 'Notification sent successfully'
    });
  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send notification',
      error: error.message
    });
  }
};
export const sendBulkNotifications = async (req, res) => {
  try {
    const { notifications } = req.body;

    if (!notifications || !Array.isArray(notifications)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notifications array'
      });
    }
    const notificationsWithSender = notifications.map(notif => ({
      ...notif,
      sender: req.user.id,
      senderRole: req.user.role
    }));

    const created = await NotificationService.createBulkNotifications(notificationsWithSender);

    res.status(201).json({
      success: true,
      data: created.map(notif => ({
        id: notif._id,
        title: notif.title,
        recipient: notif.recipient,
        type: notif.type,
        createdAt: notif.createdAt
      })),
      message: `${created.length} notifications sent successfully`
    });
  } catch (error) {
    console.error('Error sending bulk notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send bulk notifications',
      error: error.message
    });
  }
};
export const getNotificationStatistics = async (req, res) => {
  try {
    const stats = await Notification.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          unreadCount: {
            $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const totalNotifications = await Notification.countDocuments();
    const unreadNotifications = await Notification.countDocuments({ isRead: false });
    const recentNotifications = await Notification.find()
      .populate('recipient', 'fullName email role')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      data: {
        total: totalNotifications,
        unread: unreadNotifications,
        byType: stats,
        recent: recentNotifications.map(notif => ({
          id: notif._id,
          title: notif.title,
          type: notif.type,
          recipient: notif.recipient,
          createdAt: notif.createdAt,
          isRead: notif.isRead
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching notification statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification statistics',
      error: error.message
    });
  }
};