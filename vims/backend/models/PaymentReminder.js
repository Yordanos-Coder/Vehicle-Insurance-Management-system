import mongoose from 'mongoose';

const paymentReminderSchema = new mongoose.Schema({
  contractId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contract',
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reminderNumber: {
    type: String,
    required: true,
    unique: true
  },
  paymentAmount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'ETB'
  },
  dueDate: {
    type: Date,
    required: true
  },
  paymentMethods: [{
    method: {
      type: String,
      enum: ['bank_transfer', 'mobile_money', 'cash', 'check', 'online'],
      required: true
    },
    details: {
      type: String,
      required: true
    }
  }],
  status: {
    type: String,
    enum: ['sent', 'viewed', 'paid', 'partially_paid', 'overdue', 'cancelled'],
    default: 'sent'
  },
  paymentType: {
    type: String,
    enum: ['full', 'partial', 'installment'],
    default: 'full'
  },
  allowPartialPayment: {
    type: Boolean,
    default: true
  },
  minimumPaymentAmount: {
    type: Number,
    default: 0
  },
  paidAmount: {
    type: Number,
    default: 0
  },
  remainingAmount: {
    type: Number,
    default: 0
  },
  paymentHistory: [{
    amount: Number,
    paymentDate: Date,
    paymentMethod: String,
    transactionId: String,
    notes: String,
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  reminderType: {
    type: String,
    enum: ['initial', 'follow_up', 'final_notice'],
    default: 'initial'
  },
  sentDate: {
    type: Date,
    default: Date.now
  },
  viewedDate: {
    type: Date
  },
  notes: {
    type: String
  },

  emailSent: {
    type: Boolean,
    default: false
  },
  smsSent: {
    type: Boolean,
    default: false
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});
paymentReminderSchema.pre('save', async function(next) {
  if (!this.reminderNumber) {
    try {
      const count = await mongoose.model('PaymentReminder').countDocuments();
      this.reminderNumber = `PR${String(count + 1).padStart(6, '0')}`;
    } catch (error) {
      console.error('Error generating reminder number:', error);

      this.reminderNumber = `PR${Date.now()}`;
    }
  }
  next();
});
paymentReminderSchema.index({ contractId: 1 });
paymentReminderSchema.index({ customerId: 1 });
paymentReminderSchema.index({ status: 1 });
paymentReminderSchema.index({ dueDate: 1 });
paymentReminderSchema.index(
  { contractId: 1, status: 1 },
  { 
    partialFilterExpression: { 
      status: { $nin: ['paid', 'cancelled'] } 
    },
    name: 'unique_active_reminder_per_contract'
  }
);

export default mongoose.model('PaymentReminder', paymentReminderSchema);