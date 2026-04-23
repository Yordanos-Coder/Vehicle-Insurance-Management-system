import mongoose from 'mongoose';

const claimSchema = new mongoose.Schema({
  claimNumber: {
    type: String,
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
  type: {
    type: String,
    required: true,
    enum: ['accident', 'theft', 'fire', 'flood', 'vandalism', 'collision', 'comprehensive', 'third_party'],
    index: true
  },
  status: {
    type: String,
    required: true,
    enum: ['submitted', 'under_review', 'investigating', 'approved', 'rejected', 'settled', 'closed'],
    default: 'submitted',
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  incidentDate: {
    type: Date,
    required: true
  },
  reportedDate: {
    type: Date,
    default: Date.now
  },
  location: {
    address: String,
    city: String,
    state: String,
    country: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  description: {
    type: String,
    required: true,
    maxlength: 2000
  },
  estimatedAmount: {
    type: Number,
    required: true,
    min: 0
  },
  approvedAmount: {
    type: Number,
    default: 0
  },
  settledAmount: {
    type: Number,
    default: 0
  },
  deductible: {
    type: Number,
    default: 0
  },
  currency: {
    type: String,
    default: 'USD',
    enum: ['USD', 'ETB', 'EUR']
  },
  documents: [{
    type: {
      type: String,
      enum: ['police_report', 'photos', 'receipts', 'medical_report', 'witness_statement', 'other']
    },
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
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: Date,
  approvedAt: Date,
  settledAt: Date,
  rejectionReason: {
    type: String,
    maxlength: 1000
  },
  investigationNotes: [{
    note: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    },
    isInternal: {
      type: Boolean,
      default: true
    }
  }],
  thirdPartyInfo: {
    name: String,
    phone: String,
    email: String,
    insuranceCompany: String,
    policyNumber: String,
    vehicleInfo: String
  },
  policeReport: {
    reportNumber: String,
    officerName: String,
    stationName: String,
    reportDate: Date,
    isAvailable: {
      type: Boolean,
      default: false
    }
  },
  witnesses: [{
    name: String,
    phone: String,
    email: String,
    statement: String
  }],
  timeline: [{
    event: String,
    date: Date,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    details: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
claimSchema.index({ customerId: 1, createdAt: -1 });
claimSchema.index({ policyId: 1, createdAt: -1 });
claimSchema.index({ status: 1, createdAt: -1 });
claimSchema.index({ type: 1, createdAt: -1 });
claimSchema.index({ assignedTo: 1, status: 1 });
claimSchema.virtual('formattedEstimatedAmount').get(function() {
  return `${this.currency} ${this.estimatedAmount.toLocaleString()}`;
});

claimSchema.virtual('formattedApprovedAmount').get(function() {
  return `${this.currency} ${this.approvedAmount.toLocaleString()}`;
});

claimSchema.virtual('processingTime').get(function() {
  const endDate = this.settledAt || new Date();
  const diffTime = Math.abs(endDate - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});
claimSchema.pre('save', function(next) {
  if (this.isNew && !this.claimNumber) {
    this.claimNumber = generateClaimNumber();
  }
  if (this.isModified('status')) {
    this.timeline.push({
      event: `Status changed to ${this.status}`,
      date: new Date(),
      performedBy: this.reviewedBy || this.assignedTo
    });
  }
  
  next();
});
claimSchema.statics.findByCustomer = function(customerId, options = {}) {
  const query = this.find({ customerId })
    .populate('policyId', 'policyNumber title')
    .populate('assignedTo', 'name email')
    .sort({ createdAt: -1 });
    
  if (options.status) {
    query.where('status', options.status);
  }
  
  return query;
};

claimSchema.statics.findByStatus = function(status) {
  return this.find({ status })
    .populate('customerId', 'name email phone')
    .populate('policyId', 'policyNumber title')
    .populate('assignedTo', 'name email')
    .sort({ createdAt: -1 });
};

claimSchema.statics.getClaimStats = function(dateRange = {}) {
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
        totalEstimated: { $sum: '$estimatedAmount' },
        totalApproved: { $sum: '$approvedAmount' },
        totalSettled: { $sum: '$settledAmount' }
      }
    }
  ]);
};
claimSchema.methods.approve = function(adminId, approvedAmount, comments = '') {
  this.status = 'approved';
  this.approvedAmount = approvedAmount;
  this.approvedBy = adminId;
  this.approvedAt = new Date();
  
  if (comments) {
    this.investigationNotes.push({
      note: `Claim approved: ${comments}`,
      addedBy: adminId,
      isInternal: false
    });
  }
  
  return this.save();
};

claimSchema.methods.reject = function(adminId, reason) {
  this.status = 'rejected';
  this.rejectionReason = reason;
  this.reviewedBy = adminId;
  this.reviewedAt = new Date();
  
  this.investigationNotes.push({
    note: `Claim rejected: ${reason}`,
    addedBy: adminId,
    isInternal: false
  });
  
  return this.save();
};

claimSchema.methods.settle = function(settledAmount) {
  this.status = 'settled';
  this.settledAmount = settledAmount;
  this.settledAt = new Date();
  
  return this.save();
};

claimSchema.methods.addNote = function(note, userId, isInternal = true) {
  this.investigationNotes.push({
    note,
    addedBy: userId,
    isInternal
  });
  return this.save();
};
function generateClaimNumber() {
  const prefix = 'CLM';
  const year = new Date().getFullYear();
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}-${year}-${timestamp}-${random}`;
}

const Claim = mongoose.model('Claim', claimSchema);

export default Claim;