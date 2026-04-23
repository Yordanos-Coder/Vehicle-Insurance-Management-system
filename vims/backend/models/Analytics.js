import mongoose from 'mongoose';

const analyticsSchema = new mongoose.Schema({

  eventType: {
    type: String,
    required: true,
    enum: [
      'user_registration',
      'policy_created',
      'claim_submitted',
      'payment_completed',
      'login_attempt',
      'document_upload',
      'notification_sent',
      'api_request',
      'error_occurred'
    ]
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  userRole: {
    type: String,
    enum: ['admin', 'staff', 'customer', 'anonymous']
  },
  relatedEntities: {
    policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy' },
    claimId: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim' },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' }
  },
  eventData: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  requestInfo: {
    ip: String,
    userAgent: String,
    method: String,
    endpoint: String,
    statusCode: Number,
    responseTime: Number,
    errorMessage: String
  },
  location: {
    country: String,
    city: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  metrics: {
    duration: Number,
    size: Number,
    count: { type: Number, default: 1 }
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  dateComponents: {
    year: Number,
    month: Number,
    day: Number,
    hour: Number,
    dayOfWeek: Number
  }
}, {
  timestamps: true,

  expireAfterSeconds: 63072000
});
analyticsSchema.index({ eventType: 1, timestamp: -1 });
analyticsSchema.index({ userId: 1, timestamp: -1 });
analyticsSchema.index({ 'dateComponents.year': 1, 'dateComponents.month': 1 });
analyticsSchema.index({ 'requestInfo.endpoint': 1, timestamp: -1 });
analyticsSchema.index({ timestamp: -1 });
analyticsSchema.pre('save', function(next) {
  const date = this.timestamp || new Date();
  this.dateComponents = {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    dayOfWeek: date.getDay()
  };
  next();
});
analyticsSchema.statics.getUserRegistrationStats = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        eventType: 'user_registration',
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          year: '$dateComponents.year',
          month: '$dateComponents.month',
          day: '$dateComponents.day'
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
  ]);
};

analyticsSchema.statics.getPolicyStats = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        eventType: 'policy_created',
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          month: '$dateComponents.month',
          year: '$dateComponents.year'
        },
        totalPolicies: { $sum: 1 },
        avgPremium: { $avg: '$eventData.premiumAmount' }
      }
    }
  ]);
};

analyticsSchema.statics.getClaimStats = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        eventType: 'claim_submitted',
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$eventData.status',
        count: { $sum: 1 },
        avgAmount: { $avg: '$eventData.estimatedAmount' }
      }
    }
  ]);
};

analyticsSchema.statics.getAPIUsageStats = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        eventType: 'api_request',
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          endpoint: '$requestInfo.endpoint',
          method: '$requestInfo.method'
        },
        count: { $sum: 1 },
        avgResponseTime: { $avg: '$requestInfo.responseTime' },
        errorCount: {
          $sum: {
            $cond: [{ $gte: ['$requestInfo.statusCode', 400] }, 1, 0]
          }
        }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

analyticsSchema.statics.getRevenueStats = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        eventType: 'payment_completed',
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          year: '$dateComponents.year',
          month: '$dateComponents.month'
        },
        totalRevenue: { $sum: '$eventData.amount' },
        transactionCount: { $sum: 1 },
        avgTransactionValue: { $avg: '$eventData.amount' }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } }
  ]);
};
analyticsSchema.statics.trackEvent = async function(eventType, data = {}) {
  try {
    const analyticsData = {
      eventType,
      ...data,
      timestamp: new Date()
    };
    
    const analytics = new this(analyticsData);
    await analytics.save();
    return analytics;
  } catch (error) {
    console.error('Analytics tracking error:', error);

    return null;
  }
};

const Analytics = mongoose.models.Analytics || mongoose.model('Analytics', analyticsSchema);
export default Analytics;