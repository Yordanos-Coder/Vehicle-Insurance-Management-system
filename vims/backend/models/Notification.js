import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({

  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  recipientRole: {
    type: String,
    enum: ['admin', 'staff', 'customer'],
    required: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  senderRole: {
    type: String,
    enum: ['admin', 'staff', 'customer', 'system']
  },
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    maxlength: 1000
  },
  type: {
    type: String,
    required: true,
    enum: [
      'policy_created',
      'policy_renewed',
      'policy_expired',
      'policy_cancelled',
      'claim_submitted',
      'claim_approved',
      'claim_rejected',
      'claim_paid',
      'payment_due',
      'payment_completed',
      'payment_failed',
      'document_required',
      'document_approved',
      'document_rejected',
      'user_registered',
      'user_approved',
      'user_suspended',
      'system_maintenance',
      'security_alert',
      'general_announcement'
    ]
  },
  
  category: {
    type: String,
    enum: ['policy', 'claim', 'payment', 'document', 'user', 'system', 'security'],
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  relatedEntities: {
    policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy' },
    claimId: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim' },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  channels: {
    inApp: {
      enabled: { type: Boolean, default: true },
      delivered: { type: Boolean, default: false },
      deliveredAt: Date
    },
    email: {
      enabled: { type: Boolean, default: false },
      delivered: { type: Boolean, default: false },
      deliveredAt: Date,
      emailId: String
    },
    sms: {
      enabled: { type: Boolean, default: false },
      delivered: { type: Boolean, default: false },
      deliveredAt: Date,
      smsId: String
    },
    push: {
      enabled: { type: Boolean, default: false },
      delivered: { type: Boolean, default: false },
      deliveredAt: Date,
      pushId: String
    }
  },
  status: {
    type: String,
    enum: ['pending', 'delivered', 'read', 'archived', 'failed'],
    default: 'pending'
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  readAt: Date,
  
  isArchived: {
    type: Boolean,
    default: false
  },
  archivedAt: Date,
  actions: [{
    label: String,
    action: String,
    url: String,
    style: {
      type: String,
      enum: ['primary', 'secondary', 'success', 'warning', 'danger'],
      default: 'primary'
    }
  }],
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  scheduledFor: Date,
  expiresAt: Date,
  batchId: String,
  batchSize: Number,
  deliveryAttempts: {
    type: Number,
    default: 0
  },
  lastAttemptAt: Date,
  errors: [{
    channel: String,
    error: String,
    timestamp: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true
});
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ status: 1 });
notificationSchema.index({ scheduledFor: 1 });
notificationSchema.index({ expiresAt: 1 });
notificationSchema.index({ batchId: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
notificationSchema.virtual('deliveryStatus').get(function() {
  const channels = this.channels;
  const delivered = Object.keys(channels).filter(channel => 
    channels[channel].enabled && channels[channel].delivered
  );
  const total = Object.keys(channels).filter(channel => 
    channels[channel].enabled
  );
  
  return {
    delivered: delivered.length,
    total: total.length,
    percentage: total.length > 0 ? (delivered.length / total.length) * 100 : 0
  };
});
notificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  this.status = 'read';
  return this.save();
};

notificationSchema.methods.markAsArchived = function() {
  this.isArchived = true;
  this.archivedAt = new Date();
  return this.save();
};

notificationSchema.methods.markChannelDelivered = function(channel, deliveryId = null) {
  if (this.channels[channel]) {
    this.channels[channel].delivered = true;
    this.channels[channel].deliveredAt = new Date();
    if (deliveryId) {
      this.channels[channel][`${channel}Id`] = deliveryId;
    }
    const enabledChannels = Object.keys(this.channels).filter(ch => 
      this.channels[ch].enabled
    );
    const deliveredChannels = enabledChannels.filter(ch => 
      this.channels[ch].delivered
    );
    
    if (enabledChannels.length === deliveredChannels.length) {
      this.status = 'delivered';
    }
  }
  return this.save();
};

notificationSchema.methods.addError = function(channel, error) {
  this.errors.push({ channel, error });
  this.deliveryAttempts += 1;
  this.lastAttemptAt = new Date();
  
  if (this.deliveryAttempts >= 3) {
    this.status = 'failed';
  }
  
  return this.save();
};
notificationSchema.statics.getUnreadCount = function(userId) {
  return this.countDocuments({
    recipient: userId,
    isRead: false,
    isArchived: false
  });
};

notificationSchema.statics.getUserNotifications = function(userId, options = {}) {
  const {
    page = 1,
    limit = 20,
    category = null,
    priority = null,
    unreadOnly = false
  } = options;
  
  const query = {
    recipient: userId,
    isArchived: false
  };
  
  if (category) query.category = category;
  if (priority) query.priority = priority;
  if (unreadOnly) query.isRead = false;
  
  return this.find(query)
    .populate('sender', 'fullName email role')
    .populate('relatedEntities.policyId', 'policyNumber')
    .populate('relatedEntities.claimId', 'claimNumber')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
};

notificationSchema.statics.createNotification = async function(data) {
  try {
    const notification = new this(data);
    await notification.save();
    if (global.io) {
      global.io.to(`user_${data.recipient}`).emit('new_notification', {
        id: notification._id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        priority: notification.priority,
        createdAt: notification.createdAt
      });
    }
    
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

notificationSchema.statics.createBulkNotifications = async function(notifications) {
  try {
    const batchId = new mongoose.Types.ObjectId().toString();
    const notificationsWithBatch = notifications.map(notif => ({
      ...notif,
      batchId,
      batchSize: notifications.length
    }));
    
    const created = await this.insertMany(notificationsWithBatch);
    if (global.io) {
      created.forEach(notification => {
        global.io.to(`user_${notification.recipient}`).emit('new_notification', {
          id: notification._id,
          title: notification.title,
          message: notification.message,
          type: notification.type,
          priority: notification.priority,
          createdAt: notification.createdAt
        });
      });
    }
    
    return created;
  } catch (error) {
    console.error('Error creating bulk notifications:', error);
    throw error;
  }
};

notificationSchema.statics.getPendingDeliveries = function() {
  return this.find({
    status: 'pending',
    $or: [
      { scheduledFor: { $lte: new Date() } },
      { scheduledFor: { $exists: false } }
    ],
    deliveryAttempts: { $lt: 3 }
  });
};

notificationSchema.statics.cleanupExpired = function() {
  return this.deleteMany({
    expiresAt: { $lt: new Date() }
  });
};
notificationSchema.pre('save', function(next) {

  if (!this.expiresAt) {
    const days = this.category === 'system' ? 7 : 30;
    this.expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }
  
  next();
});

const Notification = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export default Notification;