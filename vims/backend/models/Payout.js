import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema({
  payoutId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  claimId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Claim',
    required: true,
    index: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  policyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Policy',
    required: true,
    index: true
  },
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'ETB', 'EUR']
  },
  payoutType: {
    type: String,
    required: true,
    enum: ['claim_settlement', 'partial_payment', 'deductible_refund', 'premium_refund', 'compensation']
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'approved', 'processing', 'completed', 'rejected', 'cancelled'],
    default: 'pending',
    index: true
  },
  paymentMethod: {
    type: String,
    required: true,
    enum: ['bank_transfer', 'check', 'mobile_money', 'cash', 'digital_wallet']
  },
  bankDetails: {
    accountNumber: String,
    accountName: String,
    bankName: String,
    routingNumber: String,
    swiftCode: String
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  processedAt: {
    type: Date
  },
  paidAt: {
    type: Date
  },
  rejectionReason: {
    type: String,
    maxlength: 1000
  },
  description: {
    type: String,
    maxlength: 1000
  },
  attachments: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  gatewayTransactionId: {
    type: String,
    sparse: true
  },
  gatewayResponse: {
    type: mongoose.Schema.Types.Mixed
  },
  receiptNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  taxDeductions: {
    amount: {
      type: Number,
      default: 0
    },
    percentage: {
      type: Number,
      default: 0
    },
    details: String
  },
  netAmount: {
    type: Number
  },
  workflow: [{
    action: {
      type: String,
      enum: ['created', 'reviewed', 'approved', 'rejected', 'processed', 'completed', 'cancelled']
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    performedAt: {
      type: Date,
      default: Date.now
    },
    comments: String,
    metadata: mongoose.Schema.Types.Mixed
  }],
  notifications: [{
    type: {
      type: String,
      enum: ['email', 'sms', 'push', 'system']
    },
    recipient: String,
    sentAt: Date,
    status: {
      type: String,
      enum: ['sent', 'delivered', 'failed']
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
payoutSchema.index({ customerId: 1, createdAt: -1 });
payoutSchema.index({ claimId: 1 });
payoutSchema.index({ policyId: 1, createdAt: -1 });
payoutSchema.index({ status: 1, createdAt: -1 });
payoutSchema.index({ payoutType: 1, createdAt: -1 });
payoutSchema.index({ approvedBy: 1, approvedAt: -1 });
payoutSchema.virtual('formattedAmount').get(function() {
  return `${this.currency} ${this.amount.toLocaleString()}`;
});
payoutSchema.virtual('formattedNetAmount').get(function() {
  const net = this.netAmount || this.amount;
  return `${this.currency} ${net.toLocaleString()}`;
});
payoutSchema.virtual('processingTime').get(function() {
  if (!this.processedAt || !this.createdAt) return null;
  const diffTime = Math.abs(this.processedAt - this.createdAt);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});
payoutSchema.pre('save', function(next) {
  if (this.isNew && !this.payoutId) {
    this.payoutId = generatePayoutId();
  }
  if (this.taxDeductions && this.taxDeductions.amount > 0) {
    this.netAmount = this.amount - this.taxDeductions.amount;
  } else if (this.taxDeductions && this.taxDeductions.percentage > 0) {
    const taxAmount = (this.amount * this.taxDeductions.percentage) / 100;
    this.taxDeductions.amount = taxAmount;
    this.netAmount = this.amount - taxAmount;
  } else {
    this.netAmount = this.amount;
  }
  if (this.status === 'completed' && !this.receiptNumber) {
    this.receiptNumber = generatePayoutReceiptNumber();
  }
  if (this.status === 'approved' && !this.approvedAt) {
    this.approvedAt = new Date();
  }
  
  if (this.status === 'processing' && !this.processedAt) {
    this.processedAt = new Date();
  }
  
  if (this.status === 'completed' && !this.paidAt) {
    this.paidAt = new Date();
  }
  
  next();
});
payoutSchema.statics.findByCustomer = function(customerId, options = {}) {
  const query = this.find({ customerId })
    .populate('claimId', 'claimNumber type status')
    .populate('policyId', 'policyNumber title')
    .populate('approvedBy', 'name email')
    .populate('processedBy', 'name email')
    .sort({ createdAt: -1 });
    
  if (options.status) {
    query.where('status', options.status);
  }
  
  if (options.limit) {
    query.limit(options.limit);
  }
  
  return query;
};

payoutSchema.statics.findByClaim = function(claimId) {
  return this.find({ claimId })
    .populate('customerId', 'name email phone')
    .populate('approvedBy', 'name email')
    .sort({ createdAt: -1 });
};

payoutSchema.statics.getPendingPayouts = function() {
  return this.find({ status: 'pending' })
    .populate('claimId', 'claimNumber type amount')
    .populate('customerId', 'name email phone')
    .populate('policyId', 'policyNumber title')
    .sort({ createdAt: 1 });
};

payoutSchema.statics.getPayoutStats = function(dateRange = {}) {
  const matchStage = {};
  
  if (dateRange.start && dateRange.end) {
    matchStage.createdAt = {
      $gte: new Date(dateRange.start),
      $lte: new Date(dateRange.end)
    };
  }
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
        totalNetAmount: { $sum: '$netAmount' },
        avgAmount: { $avg: '$amount' }
      }
    },
    {
      $group: {
        _id: null,
        totalPayouts: { $sum: '$count' },
        totalPaid: { $sum: '$totalAmount' },
        totalNet: { $sum: '$totalNetAmount' },
        byStatus: {
          $push: {
            status: '$_id',
            count: '$count',
            amount: '$totalAmount',
            netAmount: '$totalNetAmount',
            average: '$avgAmount'
          }
        }
      }
    }
  ]);
};
payoutSchema.methods.approve = function(adminId, comments = '') {
  this.status = 'approved';
  this.approvedBy = adminId;
  this.approvedAt = new Date();
  
  this.workflow.push({
    action: 'approved',
    performedBy: adminId,
    comments
  });
  
  return this.save();
};

payoutSchema.methods.reject = function(adminId, reason) {
  this.status = 'rejected';
  this.rejectionReason = reason;
  
  this.workflow.push({
    action: 'rejected',
    performedBy: adminId,
    comments: reason
  });
  
  return this.save();
};

payoutSchema.methods.markAsProcessing = function(adminId) {
  this.status = 'processing';
  this.processedBy = adminId;
  this.processedAt = new Date();
  
  this.workflow.push({
    action: 'processed',
    performedBy: adminId
  });
  
  return this.save();
};

payoutSchema.methods.markAsCompleted = function(gatewayResponse = {}) {
  this.status = 'completed';
  this.paidAt = new Date();
  this.gatewayResponse = gatewayResponse;
  
  this.workflow.push({
    action: 'completed',
    performedBy: this.processedBy
  });
  
  return this.save();
};

payoutSchema.methods.addWorkflowEntry = function(action, userId, comments = '', metadata = {}) {
  this.workflow.push({
    action,
    performedBy: userId,
    comments,
    metadata
  });
  return this.save();
};
function generatePayoutId() {
  const prefix = 'PYT';
  const timestamp = Date.now().toString();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}-${timestamp}-${random}`;
}

function generatePayoutReceiptNumber() {
  const prefix = 'PYT-RCP';
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}-${date}-${random}`;
}

const Payout = mongoose.model('Payout', payoutSchema);

export default Payout;