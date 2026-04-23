import mongoose from 'mongoose';

const paymentTransactionSchema = new mongoose.Schema({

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
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    required: true,
    default: 'ETB',
    enum: ['ETB', 'USD']
  },
  transactionReference: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  chapaTransactionId: {
    type: String,
    index: true
  },
  chapaCheckoutUrl: {
    type: String
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'pending',
    index: true
  },
  customerInfo: {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    phone: {
      type: String,
      required: true
    }
  },
  paymentMethod: {
    type: String,
    enum: ['telebirr', 'cbe_birr', 'awash_birr', 'bank_transfer', 'card']
  },
  chapaResponse: {
    type: mongoose.Schema.Types.Mixed
  },
  verificationData: {
    type: mongoose.Schema.Types.Mixed
  },
  verifiedAt: {
    type: Date
  },
  reminderSent: {
    type: Boolean,
    default: false
  },
  reminderSentAt: {
    type: Date
  },
  paymentDeadline: {
    type: Date,
    required: true
  },
  paymentInitiatedAt: {
    type: Date,
    default: Date.now
  },
  paymentCompletedAt: {
    type: Date
  },
  errorMessage: {
    type: String
  },
  retryCount: {
    type: Number,
    default: 0
  },
  notifications: {
    customerNotified: {
      type: Boolean,
      default: false
    },
    staffNotified: {
      type: Boolean,
      default: false
    },
    adminNotified: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
paymentTransactionSchema.index({ contractId: 1, status: 1 });
paymentTransactionSchema.index({ customerId: 1, createdAt: -1 });
paymentTransactionSchema.index({ transactionReference: 1 }, { unique: true });
paymentTransactionSchema.index({ chapaTransactionId: 1 });
paymentTransactionSchema.index({ status: 1, createdAt: -1 });
paymentTransactionSchema.virtual('paymentAge').get(function() {
  return Date.now() - this.paymentInitiatedAt;
});
paymentTransactionSchema.virtual('isExpired').get(function() {
  return this.paymentDeadline < new Date();
});
paymentTransactionSchema.methods.generateTransactionReference = function() {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  this.transactionReference = `VIMS-${timestamp}-${random}`;
  return this.transactionReference;
};

paymentTransactionSchema.methods.markAsCompleted = function(chapaData) {
  this.status = 'completed';
  this.paymentCompletedAt = new Date();
  this.verificationData = chapaData;
  this.verifiedAt = new Date();
  return this.save();
};

paymentTransactionSchema.methods.markAsFailed = function(errorMessage) {
  this.status = 'failed';
  this.errorMessage = errorMessage;
  this.retryCount += 1;
  return this.save();
};
paymentTransactionSchema.statics.findPendingPayments = function() {
  return this.find({ 
    status: 'pending',
    paymentDeadline: { $gte: new Date() }
  }).populate('contractId customerId');
};

paymentTransactionSchema.statics.findExpiredPayments = function() {
  return this.find({ 
    status: 'pending',
    paymentDeadline: { $lt: new Date() }
  }).populate('contractId customerId');
};
paymentTransactionSchema.pre('save', function(next) {
  if (this.isNew && !this.transactionReference) {
    this.generateTransactionReference();
  }
  next();
});

export default mongoose.model('PaymentTransaction', paymentTransactionSchema);