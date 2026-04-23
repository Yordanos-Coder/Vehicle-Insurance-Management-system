import mongoose from "mongoose";
const compensationSchema = new mongoose.Schema({
  death: { type: Number, default: 0 },
  injury: { type: Number, default: 0 },
  propertyDamage: { type: Number, default: 0 }
}, { _id: false });
const policySchema = new mongoose.Schema({

  code: { type: String, index: true },
  title: { type: String },
  category: { type: String },
  subCategory: { type: String },
  description: { type: String, default: "" },
  premium: { type: Number },
  premiumRatePercent: { type: Number },
  compensation: { type: compensationSchema, default: {} },
  shortTermRules: {
    upTo1MonthPct: Number,
    upTo2MonthPct: Number,
    upTo3MonthPct: Number
  },
  policyNumber: { type: String, index: true, sparse: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  premiumAmount: { type: Number },
  renewalFee: { type: Number },
  claimExcess: { type: Number },
  paymentPlan: { type: String },
  installmentAmount: { type: Number },
  discounts: [{
    name: String,
    percentage: Number,
    isActive: { type: Boolean, default: true },
    validUntil: Date
  }],
  coverageType: { type: String },
  insuranceCompany: { type: String },
  status: { type: String, default: 'pending' },
  startDate: Date,
  endDate: Date,
  lastPaymentDate: Date,
  currentPaymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },

  createdAt: { type: Date, default: Date.now }
});
policySchema.index({ policyNumber: 1 }, { sparse: true });
policySchema.index({ code: 1 }, { sparse: true });
policySchema.index({ customer: 1 }, { sparse: true });

const Policy = mongoose.models.Policy || mongoose.model('Policy', policySchema);
export default Policy;