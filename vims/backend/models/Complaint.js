/*mport mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  policyNumber: {
    type: String,
    required: true,
    trim: true
  },
  vehicleDetails: {
    make: { type: String, required: true },
    model: { type: String, required: true },
    year: { type: Number, required: true },
    registrationNumber: { type: String, required: true },
    vin: { type: String, required: true }
  },
  complaintType: {
    type: String,
    required: true,
    enum: [
      'Claim Processing Delay',
      'Premium Calculation Issue',
      'Policy Renewal Problem',
      'Document Verification',
      'Cashless Garage Issue',
      'Surveyor Appointment Delay',
      'Claim Rejection Appeal',
      'Policy Cancellation',
      'Endorsement Request',
      'Other'
    ]
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  incidentDetails: {
    date: Date,
    location: String,
    description: String,
    thirdPartyInvolved: Boolean,
    policeReportNumber: String
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Urgent'],
    default: 'Medium'
  },
  status: {
    type: String,
    enum: ['New', 'In Progress', 'Awaiting Customer Response', 'Resolved', 'Closed', 'Escalated'],
    default: 'New'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  department: {
    type: String,
    enum: ['Claims', 'Underwriting', 'Customer Service', 'Technical', 'Sales'],
    default: 'Customer Service'
  },
  attachments: [{
    filename: String,
    path: String,
    mimetype: String,
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }],
  responses: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: String,
    internalNote: Boolean,
    attachments: [{
      filename: String,
      path: String
    }],
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  resolution: {
    description: String,
    resolvedAt: Date,
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    compensationAmount: Number,
    closureReason: String
  },
  slaBreach: {
    isBreached: { type: Boolean, default: false },
    breachTime: Date,
    reason: String
  },
  followUpDate: Date,
  tags: [String]
}, {
  timestamps: true
});
complaintSchema.index({ customer: 1, createdAt: -1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ policyNumber: 1 });
complaintSchema.index({ complaintType: 1 });

export default mongoose.model('Complaint', complaintSchema);*/

import mongoose from "mongoose";

const complaintSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  title: { 
    type: String, 
    required: true, 
    trim: true,
    minlength: 5,
    maxlength: 150
  },
  description: { 
    type: String, 
    required: true, 
    trim: true,
    minlength: 10,
    maxlength: 2000
  },
  complaintType: { 
    type: String, 
    required: true,
    enum: [
      'claim_processing',
      'policy_management', 
      'payment_billing',
      'customer_service',
      'technical_issues',
      'documentation',
      'other',
      // Legacy values for backward compatibility
      'Premium Calculation Issue',
      'Policy Renewal Problem',
      'Claim Processing Delay',
      'Document Verification',
      'Cashless Garage Issue',
      'Surveyor Appointment Delay',
      'Claim Rejection Appeal',
      'Policy Cancellation',
      'Endorsement Request'
    ]
  },
  contactMethod: {
    type: String,
    enum: ['email', 'phone'],
    default: 'email'
  },
  attachments: [{
    filename: String,
    originalName: String,
    url: String,
    size: Number,
    mimeType: String,
    uploadedAt: { 
      type: Date, 
      default: Date.now 
    }
  }],
  assignedTo: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    default: null 
  },
  status: { 
    type: String, 
    enum: ["pending", "in-progress", "resolved", "closed"], 
    default: "pending" 
  },
  responses: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    internalNote: { 
      type: Boolean, 
      default: false 
    },
    readByCustomer: {
      type: Boolean,
      default: false
    },
    readByAdmin: {
      type: Boolean,
      default: false
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  submittedAt: {
    type: Date,
    default: Date.now
  },
  lastResponseAt: {
    type: Date
  },
  lastUpdatedAt: {
    type: Date,
    default: Date.now
  },
  resolvedAt: {
    type: Date
  },
  assignedAt: {
    type: Date
  },
  escalatedAt: {
    type: Date
  },
  tags: [String],
  internalNotes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    note: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }]
}, { 
  timestamps: true 
});

// Indexes for better query performance
complaintSchema.index({ user: 1, createdAt: -1 });
complaintSchema.index({ status: 1 });
complaintSchema.index({ complaintType: 1 });
complaintSchema.index({ assignedTo: 1 });
complaintSchema.index({ submittedAt: -1 });

// Virtual for response count
complaintSchema.virtual('responseCount').get(function() {
  return this.responses ? this.responses.length : 0;
});

// Virtual for days since submission
complaintSchema.virtual('daysSinceSubmission').get(function() {
  const now = new Date();
  const submitted = this.submittedAt || this.createdAt;
  const diffTime = Math.abs(now - submitted);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Pre-save middleware to update lastUpdatedAt
complaintSchema.pre('save', function(next) {
  this.lastUpdatedAt = new Date();
  next();
});

// Method to add response
complaintSchema.methods.addResponse = function(userId, message, isInternal = false) {
  this.responses.push({
    user: userId,
    message: message.trim(),
    internalNote: isInternal,
    timestamp: new Date()
  });
  this.lastResponseAt = new Date();
  return this.save();
};

// Method to update status
complaintSchema.methods.updateStatus = function(newStatus) {
  this.status = newStatus;
  this.lastUpdatedAt = new Date();
  
  if (newStatus === 'resolved') {
    this.resolvedAt = new Date();
  }
  
  return this.save();
};

// Static method to get statistics
complaintSchema.statics.getStatistics = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);
};

const Complaint = mongoose.models.Complaint || mongoose.model("Complaint", complaintSchema);
export default Complaint;
