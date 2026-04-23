import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true, index: true },
  policy: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', index: true },
  policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', index: true },

  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },

  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'ETB' },
  paymentMethod: { type: String },
  paymentType: { type: String },
  status: { type: String, default: 'Pending', index: true },
  paymentStatus: { type: String, index: true },
  paymentGateway: { type: String },
  paymentUrl: { type: String },
  gatewayTransactionId: { type: String },
  chapaTransactionId: { type: String, sparse: true },
  chapaReference: { type: String, sparse: true },
  gatewayResponse: { type: mongoose.Schema.Types.Mixed },
  baseAmount: { type: Number, default: 0 },
  discountAmount: { type: Number, default: 0 },
  installmentNumber: { type: Number },
  dueDate: { type: Date },
  paidAt: { type: Date },
  paymentDate: { type: Date },
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', index: true },
  workflow: {
    submittedAt: { type: Date },
    verifiedAt: { type: Date },
    approvedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verificationNotes: { type: String },
    approvalNotes: { type: String }
  },

  description: { type: String, maxlength: 500 },
  failureReason: { type: String, maxlength: 500 },

  metadata: { type: mongoose.Schema.Types.Mixed },

  receiptNumber: { type: String, sparse: true },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: [
    {
      message: String,
      addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      addedAt: { type: Date, default: Date.now }
    }
  ]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
paymentSchema.index({ customerId: 1, createdAt: -1 });
paymentSchema.index({ policyId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ paymentType: 1, createdAt: -1 });
paymentSchema.index({ transactionId: 1 }, { unique: true });
paymentSchema.virtual('formattedAmount').get(function() {
  return `${this.currency || ''} ${this.amount?.toLocaleString?.() || this.amount}`;
});
paymentSchema.pre('save', function(next) {
  if (this.isNew && !this.transactionId) {
    this.transactionId = `TXN-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  }

  if (this.paymentStatus && !this.status) this.status = this.paymentStatus;
  if (this.status && !this.paymentStatus) this.paymentStatus = this.status;

  if (this.policyId && !this.policy) this.policy = this.policyId;
  if (this.policy && !this.policyId) this.policyId = this.policy;

  if (this.customerId && !this.customer) this.customer = this.customerId;
  if (this.customer && !this.customerId) this.customerId = this.customer;

  if (this.paidAt && !this.paymentDate) this.paymentDate = this.paidAt;
  if (this.paymentDate && !this.paidAt) this.paidAt = this.paymentDate;

  next();
});
paymentSchema.methods.markAsCompleted = function(gatewayResponse = {}) {
  this.status = 'Completed';
  this.paymentStatus = 'Completed';
  this.paidAt = new Date();
  this.paymentDate = this.paidAt;
  this.gatewayResponse = gatewayResponse;
  return this.save();
};

paymentSchema.methods.markAsFailed = function(reason) {
  this.status = 'Failed';
  this.paymentStatus = 'Failed';
  this.failureReason = reason;
  return this.save();
};

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;