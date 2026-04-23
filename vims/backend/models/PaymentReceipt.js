import mongoose from 'mongoose';

const paymentReceiptSchema = new mongoose.Schema({
  // Unique receipt identifier
  receiptNumber: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Payment reference
  paymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment',
    required: true,
    index: true
  },
  
  // Transaction details
  transactionId: {
    type: String,
    required: true,
    index: true
  },
  
  gatewayTransactionId: {
    type: String,
    index: true
  },
  
  // Payer information
  payerName: {
    type: String,
    required: true
  },
  
  payerEmail: {
    type: String,
    required: true
  },
  
  payerPhone: {
    type: String
  },
  
  // Service/Product details
  serviceName: {
    type: String,
    required: true
  },
  
  serviceDescription: {
    type: String
  },
  
  // Payment details
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  
  currency: {
    type: String,
    default: 'ETB'
  },
  
  paymentMethod: {
    type: String,
    required: true,
    enum: ['chapa', 'bank_transfer', 'mobile_money', 'cash', 'card']
  },
  
  paymentMethodDetails: {
    provider: String,
    accountNumber: String,
    reference: String
  },
  
  // Status and verification
  status: {
    type: String,
    required: true,
    enum: ['completed', 'verified', 'disputed'],
    default: 'completed'
  },
  
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'failed'],
    default: 'verified'
  },
  
  // Timestamps
  paymentDate: {
    type: Date,
    required: true
  },
  
  receiptGeneratedAt: {
    type: Date,
    default: Date.now
  },
  
  verifiedAt: {
    type: Date
  },
  
  // User association
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Additional metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    location: String,
    deviceInfo: String
  },
  
  // Receipt access tracking
  accessLog: [{
    accessedAt: {
      type: Date,
      default: Date.now
    },
    accessType: {
      type: String,
      enum: ['view', 'download', 'print', 'email'],
      required: true
    },
    ipAddress: String,
    userAgent: String
  }],
  
  // PDF generation tracking
  pdfGenerated: {
    type: Boolean,
    default: false
  },
  
  pdfGeneratedAt: {
    type: Date
  },
  
  pdfPath: {
    type: String
  },
  
  // Email tracking
  emailSent: {
    type: Boolean,
    default: false
  },
  
  emailSentAt: {
    type: Date
  },
  
  // Security features
  digitalSignature: {
    type: String
  },
  
  verificationHash: {
    type: String,
    required: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
paymentReceiptSchema.index({ userId: 1, createdAt: -1 });
paymentReceiptSchema.index({ receiptNumber: 1 }, { unique: true });
paymentReceiptSchema.index({ transactionId: 1 });
paymentReceiptSchema.index({ status: 1, createdAt: -1 });

// Virtual for formatted amount
paymentReceiptSchema.virtual('formattedAmount').get(function() {
  return `${this.currency} ${this.amount.toLocaleString()}`;
});

// Pre-save middleware to generate receipt number and verification hash
paymentReceiptSchema.pre('save', function(next) {
  if (this.isNew) {
    // Generate unique receipt number
    if (!this.receiptNumber) {
      const timestamp = Date.now();
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      this.receiptNumber = `RCP-${timestamp}-${random}`;
    }
    
    // Generate verification hash
    if (!this.verificationHash) {
      const crypto = require('crypto');
      const hashData = `${this.receiptNumber}${this.transactionId}${this.amount}${this.payerEmail}`;
      this.verificationHash = crypto.createHash('sha256').update(hashData).digest('hex');
    }
  }
  next();
});

// Method to add access log entry
paymentReceiptSchema.methods.logAccess = function(accessType, req) {
  this.accessLog.push({
    accessType,
    ipAddress: req.ip,
    userAgent: req.get('User-Agent')
  });
  return this.save();
};

// Method to verify receipt integrity
paymentReceiptSchema.methods.verifyIntegrity = function() {
  const crypto = require('crypto');
  const hashData = `${this.receiptNumber}${this.transactionId}${this.amount}${this.payerEmail}`;
  const computedHash = crypto.createHash('sha256').update(hashData).digest('hex');
  return computedHash === this.verificationHash;
};

// Static method to find receipts by user
paymentReceiptSchema.statics.findByUser = function(userId, options = {}) {
  const query = { userId };
  
  if (options.status) query.status = options.status;
  if (options.startDate) query.createdAt = { $gte: new Date(options.startDate) };
  if (options.endDate) {
    query.createdAt = query.createdAt || {};
    query.createdAt.$lte = new Date(options.endDate);
  }
  
  return this.find(query)
    .populate('paymentId', 'transactionId status')
    .populate('userId', 'fullName email phone')
    .sort({ createdAt: -1 })
    .limit(options.limit || 50);
};

const PaymentReceipt = mongoose.model('PaymentReceipt', paymentReceiptSchema);

export default PaymentReceipt;