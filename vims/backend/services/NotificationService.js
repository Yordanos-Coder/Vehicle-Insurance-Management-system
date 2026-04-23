import Notification from '../models/Notification.js';
import User from '../models/user.js';
import EmailService from './EmailService.js';
import SMSService from './SMSService.js';

class NotificationService {

  static async createNotification(data) {
    try {
      const {
        recipient,
        recipientRole,
        sender = null,
        senderRole = 'system',
        title,
        message,
        type,
        category,
        priority = 'medium',
        relatedEntities = {},
        channels = { inApp: { enabled: true } },
        actions = [],
        metadata = {},
        scheduledFor = null,
        expiresAt = null
      } = data;

      const notification = await Notification.createNotification({
        recipient,
        recipientRole,
        sender,
        senderRole,
        title,
        message,
        type,
        category,
        priority,
        relatedEntities,
        channels,
        actions,
        metadata,
        scheduledFor,
        expiresAt
      });

      console.log('📨 Notification created:', notification.title);
      await this.processNotificationDelivery(notification);
      
      return notification;
    } catch (error) {
      console.error('❌ Error creating notification:', error);
      throw error;
    }
  }
  static async processNotificationDelivery(notification) {
    try {
      const user = await User.findById(notification.recipient);
      if (!user) {
        throw new Error('Recipient not found');
      }
      if (notification.channels.inApp?.enabled) {
        await notification.markChannelDelivered('inApp');
      }
      if (notification.channels.email?.enabled && user.email) {
        try {
          const emailResult = await EmailService.sendNotificationEmail(user.email, {
            title: notification.title,
            message: notification.message,
            type: notification.type,
            priority: notification.priority,
            actions: notification.actions
          });
          
          if (emailResult.success) {
            await notification.markChannelDelivered('email', emailResult.messageId);
          } else {
            await notification.addError('email', emailResult.error);
          }
        } catch (error) {
          await notification.addError('email', error.message);
        }
      }
      if (notification.channels.sms?.enabled && user.phone) {
        try {
          const smsResult = await SMSService.sendNotificationSMS(user.phone, {
            title: notification.title,
            message: notification.message,
            type: notification.type
          });
          
          if (smsResult.success) {
            await notification.markChannelDelivered('sms', smsResult.messageId);
          } else {
            await notification.addError('sms', smsResult.error);
          }
        } catch (error) {
          await notification.addError('sms', error.message);
        }
      }

      return notification;
    } catch (error) {
      console.error('❌ Error processing notification delivery:', error);
      await notification.addError('system', error.message);
      throw error;
    }
  }
  static async sendNotification(data) {
    return await this.createNotification(data);
  }
  static async notifyStaff(data) {
    try {
      const staffUsers = await User.find({ role: 'staff', isActive: true });
      const notifications = [];

      for (const staff of staffUsers) {
        const notification = await this.createNotification({
          ...data,
          recipient: staff._id,
          recipientRole: 'staff'
        });
        notifications.push(notification);
      }

      console.log('👨‍💼 Notified staff members:', notifications.length);
      return notifications;
    } catch (error) {
      console.error('❌ Error notifying staff:', error);
      throw error;
    }
  }
  static async notifyCustomer(customerId, data) {
    try {
      const notification = await this.createNotification({
        ...data,
        recipient: customerId,
        recipientRole: 'customer'
      });

      console.log('👤 Notified customer:', customerId);
      return notification;
    } catch (error) {
      console.error('❌ Error notifying customer:', error);
      throw error;
    }
  }
  static async notifyAdmin(data) {
    try {
      const adminUsers = await User.find({ role: 'admin', isActive: true });
      const notifications = [];

      for (const admin of adminUsers) {
        const notification = await this.createNotification({
          ...data,
          recipient: admin._id,
          recipientRole: 'admin'
        });
        notifications.push(notification);
      }

      console.log('👑 Notified admin users:', notifications.length);
      return notifications;
    } catch (error) {
      console.error('❌ Error notifying admin:', error);
      throw error;
    }
  }
  static async createBulkNotifications(notifications) {
    try {
      const created = await Notification.createBulkNotifications(notifications);
      for (const notification of created) {
        await this.processNotificationDelivery(notification);
      }

      console.log('📨 Bulk notifications created:', created.length);
      return created;
    } catch (error) {
      console.error('❌ Error creating bulk notifications:', error);
      throw error;
    }
  }
  static async processPendingNotifications() {
    try {
      const pendingNotifications = await Notification.getPendingDeliveries();
      let processed = 0;

      for (const notification of pendingNotifications) {
        try {
          await this.processNotificationDelivery(notification);
          processed++;
        } catch (error) {
          console.error('❌ Error processing notification:', notification._id, error.message);
        }
      }

      console.log('📧 Processed pending notifications:', processed);
      return { processed };
    } catch (error) {
      console.error('❌ Error processing pending notifications:', error);
      return { processed: 0, error: error.message };
    }
  }
  static async cleanupExpiredNotifications() {
    try {
      const result = await Notification.cleanupExpired();
      console.log('🧹 Cleaned up expired notifications:', result.deletedCount);
      return { deleted: result.deletedCount };
    } catch (error) {
      console.error('❌ Error cleaning up notifications:', error);
      return { deleted: 0, error: error.message };
    }
  }
  static async sendContractDecisionNotification(contract, decision, notes) {
    const title = decision === 'approved' 
      ? 'Contract Approved!' 
      : 'Contract Requires Attention';
    
    const message = decision === 'approved'
      ? `Your insurance contract ${contract.contractNumber} has been approved and is now active.`
      : `Your insurance contract ${contract.contractNumber} has been rejected. Reason: ${notes}`;

    const actions = decision === 'approved' 
      ? [
          {
            label: 'View Policy',
            action: 'view',
            url: `/customer/contracts/${contract._id}`,
            style: 'primary'
          }
        ]
      : [
          {
            label: 'View Details',
            action: 'view',
            url: `/customer/contracts/${contract._id}`,
            style: 'primary'
          },
          {
            label: 'Contact Support',
            action: 'contact',
            url: '/customer/support',
            style: 'secondary'
          }
        ];

    return await this.notifyCustomer(contract.customerId, {
      title,
      message,
      type: decision === 'approved' ? 'contract_approved' : 'contract_rejected',
      category: 'policy',
      priority: decision === 'approved' ? 'medium' : 'high',
      relatedEntities: {
        contractId: contract._id
      },
      actions,
      channels: {
        inApp: { enabled: true },
        email: { enabled: true }
      }
    });
  }
  static async sendPaymentReminderNotification(customerId, paymentDetails) {
    const title = 'Payment Reminder';
    const message = `Your payment of ${paymentDetails.amount} ETB is due on ${new Date(paymentDetails.dueDate).toLocaleDateString()}. Please make your payment to keep your policy active.`;

    const actions = [
      {
        label: 'Pay Now',
        action: 'pay',
        url: `/customer/payments/${paymentDetails.reminderId}`,
        style: 'primary'
      },
      {
        label: 'View Details',
        action: 'view',
        url: `/customer/payment-reminders/${paymentDetails.reminderId}`,
        style: 'secondary'
      }
    ];

    return await this.notifyCustomer(customerId, {
      title,
      message,
      type: 'payment_due',
      category: 'payment',
      priority: 'high',
      relatedEntities: {
        paymentId: paymentDetails.reminderId
      },
      actions,
      channels: {
        inApp: { enabled: true },
        email: { enabled: true },
        sms: { enabled: true }
      }
    });
  }
  static async sendPremiumCalculatedNotification(customerId, contractDetails) {
    const title = 'Premium Calculated';
    const message = `Your insurance premium has been calculated at ${contractDetails.premiumAmount} ETB annually. Please review and proceed with payment to activate your policy.`;

    const actions = [
      {
        label: 'Review Premium',
        action: 'view',
        url: `/customer/contracts/${contractDetails.contractId}`,
        style: 'primary'
      },
      {
        label: 'Make Payment',
        action: 'pay',
        url: `/customer/payments/contract/${contractDetails.contractId}`,
        style: 'success'
      }
    ];

    return await this.notifyCustomer(customerId, {
      title,
      message,
      type: 'premium_calculated',
      category: 'policy',
      priority: 'medium',
      relatedEntities: {
        contractId: contractDetails.contractId
      },
      actions,
      channels: {
        inApp: { enabled: true },
        email: { enabled: true }
      }
    });
  }
  static async sendMaintenanceNotification(title, message, scheduledFor = null) {
    const allUsers = await User.find({ isActive: true });
    const notifications = allUsers.map(user => ({
      recipient: user._id,
      recipientRole: user.role,
      title,
      message,
      type: 'system_maintenance',
      category: 'system',
      priority: 'medium',
      scheduledFor,
      channels: {
        inApp: { enabled: true },
        email: { enabled: true }
      }
    }));

    return await this.createBulkNotifications(notifications);
  }
}

export default NotificationService;