import mongoose from 'mongoose';

/**
 * Reminder Audit Log Model
 * Tracks all reminder events for compliance and audit purposes
 */
const reminderAuditLogSchema = new mongoose.Schema({
  // Core identification
  contractId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contract',
    required: true,
    index: true
  },
  
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  reminderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PaymentReminder',
    index: true
  },
  
  // Event details
  eventType: {
    type: String,
    required: true,
    enum: [
      'MANUAL_ACTIVATION',      // Staff manually activated reminders
      'AUTOMATIC_REMINDER_SENT', // System sent automatic reminder
      'REMINDER_DELIVERED',     // Reminder successfully delivered
      'REMINDER_FAILED',        // Reminder delivery failed
      'PAYMENT_RECEIVED',       // Renewal payment received
      'REMINDERS_STOPPED',      // Automatic reminders stopped
      'CONTRACT_EXPIRED',       // Contract expired
      'GRACE_PERIOD_STARTED',   // Grace period activated
      'CONTRACT_ARCHIVED',      // Contract archived after grace period
      'STATUS_UPDATE',          // Contract status changed
      'SYSTEM_ERROR'            // System error occurred
    ],
    index: true
  },
  
  // Reminder classification
  reminderType: {
    type: String,
    enum: ['manual', 'automatic'],
    required: function() {
      return ['MANUAL_ACTIVATION', 'AUTOMATIC_REMINDER_SENT', 'REMINDER_DELIVERED'].includes(this.eventType);
    }
  },
  
  // Delivery status tracking
  deliveryStatus: {
    email: {
      attempted: { type: Boolean, default: false },
      successful: { type: Boolean, default: false },
      timestamp: { type: Date },
      errorMessage: { type: String }
    },
    sms: {
      attempted: { type: Boolean, default: false },
      successful: { type: Boolean, default: false },
      timestamp: { type: Date },
      errorMessage: { type: String }
    },
    inApp: {
      attempted: { type: Boolean, default: false },
      successful: { type: Boolean, default: false },
      timestamp: { type: Date },
      errorMessage: { type: String }
    }
  },
  
  // Event metadata
  eventData: {
    // Staff information (for manual events)
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    staffName: String,
    
    // Reminder details
    reminderNumber: String,
    reminderSequence: Number, // 1st, 2nd, 3rd reminder etc.
    paymentAmount: Number,
    daysUntilExpiry: Number,
    
    // System information
    systemVersion: String,
    ipAddress: String,
    userAgent: String,
    
    // Additional context
    notes: String,
    errorDetails: String,
    
    // Compliance data
    complianceFlags: [{
      flag: String,
      reason: String,
      timestamp: Date
    }]
  },
  
  // Timing information
  scheduledTime: {
    type: Date,
    index: true
  },
  
  executedTime: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Processing status
  processingStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'completed',
    index: true
  },
  
  // Retry information (for failed deliveries)
  retryCount: {
    type: Number,
    default: 0
  },
  
  maxRetries: {
    type: Number,
    default: 3
  },
  
  nextRetryTime: {
    type: Date
  },
  
  // Audit trail
  auditTrail: {
    createdBy: {
      type: String,
      enum: ['system', 'staff', 'admin'],
      default: 'system'
    },
    
    createdByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    
    source: {
      type: String,
      default: 'ContractRenewalService'
    },
    
    version: {
      type: String,
      default: '1.0'
    }
  },
  
  // Compliance and legal
  complianceData: {
    gdprCompliant: {
      type: Boolean,
      default: true
    },
    
    dataRetentionDate: {
      type: Date,
      default: function() {
        // Default retention: 7 years from creation
        return new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000));
      }
    },
    
    consentStatus: {
      type: String,
      enum: ['given', 'withdrawn', 'not_required'],
      default: 'not_required'
    },
    
    legalBasis: {
      type: String,
      default: 'contract_performance'
    }
  }
}, {
  timestamps: true,
  // Automatically create indexes
  autoIndex: true
});

// Compound indexes for efficient querying
reminderAuditLogSchema.index({ contractId: 1, eventType: 1 });
reminderAuditLogSchema.index({ customerId: 1, executedTime: -1 });
reminderAuditLogSchema.index({ eventType: 1, executedTime: -1 });
reminderAuditLogSchema.index({ processingStatus: 1, nextRetryTime: 1 });
reminderAuditLogSchema.index({ 'complianceData.dataRetentionDate': 1 });

// Text index for searching
reminderAuditLogSchema.index({
  'eventData.notes': 'text',
  'eventData.errorDetails': 'text',
  'eventData.reminderNumber': 'text'
});

// Pre-save middleware to set compliance data
reminderAuditLogSchema.pre('save', function(next) {
  // Set data retention date if not already set
  if (!this.complianceData.dataRetentionDate) {
    this.complianceData.dataRetentionDate = new Date(Date.now() + (7 * 365 * 24 * 60 * 60 * 1000));
  }
  
  // Set system version
  if (!this.eventData.systemVersion) {
    this.eventData.systemVersion = process.env.SYSTEM_VERSION || '1.0.0';
  }
  
  next();
});

// Static methods for common queries
reminderAuditLogSchema.statics.findByContract = function(contractId, options = {}) {
  const query = this.find({ contractId });
  
  if (options.eventType) {
    query.where('eventType').equals(options.eventType);
  }
  
  if (options.startDate) {
    query.where('executedTime').gte(options.startDate);
  }
  
  if (options.endDate) {
    query.where('executedTime').lte(options.endDate);
  }
  
  return query.sort({ executedTime: -1 }).populate('reminderId');
};

reminderAuditLogSchema.statics.findByCustomer = function(customerId, options = {}) {
  const query = this.find({ customerId });
  
  if (options.limit) {
    query.limit(options.limit);
  }
  
  return query.sort({ executedTime: -1 }).populate('contractId reminderId');
};

reminderAuditLogSchema.statics.getDeliveryStatistics = function(dateRange = {}) {
  const matchStage = {
    eventType: { $in: ['REMINDER_DELIVERED', 'REMINDER_FAILED'] }
  };
  
  if (dateRange.start) {
    matchStage.executedTime = { $gte: dateRange.start };
  }
  
  if (dateRange.end) {
    matchStage.executedTime = { ...matchStage.executedTime, $lte: dateRange.end };
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: {
          eventType: '$eventType',
          reminderType: '$reminderType'
        },
        count: { $sum: 1 },
        emailSuccess: {
          $sum: {
            $cond: ['$deliveryStatus.email.successful', 1, 0]
          }
        },
        smsSuccess: {
          $sum: {
            $cond: ['$deliveryStatus.sms.successful', 1, 0]
          }
        },
        totalAttempted: { $sum: 1 }
      }
    },
    {
      $project: {
        eventType: '$_id.eventType',
        reminderType: '$_id.reminderType',
        count: 1,
        emailSuccessRate: {
          $multiply: [
            { $divide: ['$emailSuccess', '$count'] },
            100
          ]
        },
        smsSuccessRate: {
          $multiply: [
            { $divide: ['$smsSuccess', '$count'] },
            100
          ]
        }
      }
    }
  ]);
};

reminderAuditLogSchema.statics.findFailedDeliveries = function() {
  return this.find({
    eventType: 'REMINDER_FAILED',
    processingStatus: 'failed',
    retryCount: { $lt: '$maxRetries' }
  }).sort({ nextRetryTime: 1 });
};

// Instance methods
reminderAuditLogSchema.methods.markDeliverySuccess = function(channel, timestamp = new Date()) {
  if (['email', 'sms', 'inApp'].includes(channel)) {
    this.deliveryStatus[channel].successful = true;
    this.deliveryStatus[channel].timestamp = timestamp;
    this.processingStatus = 'completed';
  }
  return this.save();
};

reminderAuditLogSchema.methods.markDeliveryFailed = function(channel, errorMessage, timestamp = new Date()) {
  if (['email', 'sms', 'inApp'].includes(channel)) {
    this.deliveryStatus[channel].successful = false;
    this.deliveryStatus[channel].errorMessage = errorMessage;
    this.deliveryStatus[channel].timestamp = timestamp;
    this.processingStatus = 'failed';
    
    // Schedule retry if under max retries
    if (this.retryCount < this.maxRetries) {
      this.retryCount += 1;
      this.nextRetryTime = new Date(Date.now() + (this.retryCount * 60 * 60 * 1000)); // Exponential backoff
    }
  }
  return this.save();
};

reminderAuditLogSchema.methods.addComplianceFlag = function(flag, reason) {
  this.eventData.complianceFlags.push({
    flag,
    reason,
    timestamp: new Date()
  });
  return this.save();
};

// Virtual for human-readable event description
reminderAuditLogSchema.virtual('eventDescription').get(function() {
  const descriptions = {
    'MANUAL_ACTIVATION': 'Staff manually activated renewal reminders',
    'AUTOMATIC_REMINDER_SENT': 'System sent automatic renewal reminder',
    'REMINDER_DELIVERED': 'Reminder successfully delivered to customer',
    'REMINDER_FAILED': 'Reminder delivery failed',
    'PAYMENT_RECEIVED': 'Renewal payment received',
    'REMINDERS_STOPPED': 'Automatic reminders stopped',
    'CONTRACT_EXPIRED': 'Contract expired',
    'GRACE_PERIOD_STARTED': 'Grace period activated',
    'CONTRACT_ARCHIVED': 'Contract archived',
    'STATUS_UPDATE': 'Contract status updated',
    'SYSTEM_ERROR': 'System error occurred'
  };
  
  return descriptions[this.eventType] || this.eventType;
});

// Virtual for delivery success rate
reminderAuditLogSchema.virtual('deliverySuccessRate').get(function() {
  const channels = ['email', 'sms', 'inApp'];
  let attempted = 0;
  let successful = 0;
  
  channels.forEach(channel => {
    if (this.deliveryStatus[channel].attempted) {
      attempted++;
      if (this.deliveryStatus[channel].successful) {
        successful++;
      }
    }
  });
  
  return attempted > 0 ? (successful / attempted) * 100 : 0;
});

// Ensure virtuals are included in JSON output
reminderAuditLogSchema.set('toJSON', { virtuals: true });
reminderAuditLogSchema.set('toObject', { virtuals: true });

export default mongoose.model('ReminderAuditLog', reminderAuditLogSchema);