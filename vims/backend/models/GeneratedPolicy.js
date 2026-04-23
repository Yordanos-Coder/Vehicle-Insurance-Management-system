import mongoose from 'mongoose';

const GeneratedPolicySchema = new mongoose.Schema({

  policyNumber: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  contractId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contract',
    required: true,
    unique: true,
    index: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled', 'suspended', 'pending_renewal'],
    default: 'active',
    index: true
  },
  validityPeriod: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    issuedDate: {
      type: Date,
      default: Date.now
    }
  },
  vehicleDetails: {
    make: { type: String, required: true },
    model: { type: String, required: true },
    year: { type: Number, required: true },
    plateNumber: { type: String, required: true },
    vin: { type: String, required: true },
    color: String,
    chassisNumber: String,
    engineNumber: String,
    bodyType: String,
    horsePower: Number,
    estimatedValue: { type: Number, required: true }
  },
  coverageDetails: {
    type: {
      type: String,
      enum: ['comprehensive', 'third-party', 'collision', 'fire-theft'],
      required: true
    },
    limits: {
      bodilyInjury: { type: Number, default: 0 },
      propertyDamage: { type: Number, default: 0 },
      medicalPayments: { type: Number, default: 0 },
      uninsuredMotorist: { type: Number, default: 0 },
      comprehensiveDeductible: { type: Number, default: 0 },
      collisionDeductible: { type: Number, default: 0 }
    },
    inclusions: [{
      name: String,
      description: String,
      limit: Number
    }],
    exclusions: [{
      name: String,
      description: String,
      reason: String
    }]
  },
  premiumDetails: {
    basePremium: { type: Number, required: true },
    taxes: { type: Number, default: 0 },
    fees: { type: Number, default: 0 },
    discounts: { type: Number, default: 0 },
    totalPremium: { type: Number, required: true },
    paymentFrequency: {
      type: String,
      enum: ['annual', 'semi-annual', 'quarterly', 'monthly'],
      default: 'annual'
    },
    nextPaymentDue: Date
  },
  terms: {
    generalConditions: [String],
    specificConditions: [String],
    warranties: [String],
    obligations: {
      insurer: [String],
      insured: [String]
    }
  },
  claimsHistory: [{
    claimNumber: String,
    incidentDate: Date,
    reportedDate: Date,
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'settled']
    },
    amount: Number,
    description: String
  }],
  documents: {
    policyDocument: {
      filename: String,
      path: String,
      generatedAt: Date
    },
    certificate: {
      filename: String,
      path: String,
      generatedAt: Date
    },
    schedule: {
      filename: String,
      path: String,
      generatedAt: Date
    }
  },
  approvalDetails: {
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date,
    approvalNotes: String,
    underwriterComments: String
  },
  renewalDetails: {
    isRenewable: { type: Boolean, default: true },
    renewalNoticeDate: Date,
    renewalReminderSent: { type: Boolean, default: false },
    previousPolicyNumber: String,
    renewalCount: { type: Number, default: 0 }
  },
  riskProfile: {
    riskScore: { type: Number, min: 1, max: 10 },
    riskFactors: [String],
    underwritingNotes: String
  },
  auditTrail: [{
    action: {
      type: String,
      enum: ['created', 'updated', 'approved', 'cancelled', 'renewed', 'suspended']
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    performedAt: {
      type: Date,
      default: Date.now
    },
    details: String,
    previousValues: mongoose.Schema.Types.Mixed
  }],
  metadata: {
    generationMethod: {
      type: String,
      enum: ['automatic', 'manual'],
      default: 'automatic'
    },
    templateVersion: String,
    systemVersion: String,
    generatedBy: String,
    lastModified: {
      type: Date,
      default: Date.now
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
GeneratedPolicySchema.index({ policyNumber: 1 });
GeneratedPolicySchema.index({ contractId: 1 });
GeneratedPolicySchema.index({ customerId: 1 });
GeneratedPolicySchema.index({ status: 1 });
GeneratedPolicySchema.index({ 'validityPeriod.endDate': 1 });
GeneratedPolicySchema.index({ 'vehicleDetails.plateNumber': 1 });
GeneratedPolicySchema.virtual('policyAge').get(function() {
  return Math.floor((Date.now() - this.validityPeriod.issuedDate) / (1000 * 60 * 60 * 24));
});
GeneratedPolicySchema.virtual('daysUntilExpiry').get(function() {
  return Math.floor((this.validityPeriod.endDate - Date.now()) / (1000 * 60 * 60 * 24));
});
GeneratedPolicySchema.virtual('statusDescription').get(function() {
  const descriptions = {
    active: 'Policy is currently active and providing coverage',
    expired: 'Policy has expired and no longer provides coverage',
    cancelled: 'Policy has been cancelled',
    suspended: 'Policy is temporarily suspended',
    pending_renewal: 'Policy is pending renewal'
  };
  return descriptions[this.status] || 'Unknown status';
});
GeneratedPolicySchema.pre('save', function(next) {
  this.metadata.lastModified = new Date();
  next();
});
GeneratedPolicySchema.methods.isActive = function() {
  const now = new Date();
  return this.status === 'active' && 
         this.validityPeriod.startDate <= now && 
         this.validityPeriod.endDate > now;
};
GeneratedPolicySchema.methods.isExpiringSoon = function(days = 30) {
  const now = new Date();
  const expiryThreshold = new Date(now.getTime() + (days * 24 * 60 * 60 * 1000));
  return this.validityPeriod.endDate <= expiryThreshold;
};
GeneratedPolicySchema.methods.addAuditEntry = function(action, performedBy, details, previousValues) {
  this.auditTrail.push({
    action,
    performedBy,
    details,
    previousValues
  });
};
GeneratedPolicySchema.statics.generatePolicyNumber = async function() {
  const year = new Date().getFullYear();
  const count = await this.countDocuments({
    policyNumber: { $regex: `^POL-${year}-` }
  });
  return `POL-${year}-${String(count + 1).padStart(6, '0')}`;
};
GeneratedPolicySchema.statics.findExpiringSoon = function(days = 30) {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + days);
  
  return this.find({
    status: 'active',
    'validityPeriod.endDate': { $lte: expiryDate }
  }).populate('customerId contractId');
};

export default mongoose.model('GeneratedPolicy', GeneratedPolicySchema);