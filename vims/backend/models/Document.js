import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({

  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  url: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  mimetype: {
    type: String,
    required: true
  },
  documentType: {
    type: String,
    required: true,
    enum: [

      'insurance_certificate',
      'policy_document',
      'payment_receipt',
      'renewal_notice',
      'amendment',
      'cancellation',
      'accident_report',
      'police_report',
      'damage_photos',
      'repair_estimate',
      'medical_report',
      'witness_statement',
      'driving_license',
      'vehicle_registration',
      'third_party_info',
      'contract',
      'identification',
      'other'
    ]
  },
  entityType: {
    type: String,
    required: true,
    enum: ['policy', 'claim', 'user', 'vehicle', 'contract', 'accident']
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'entityModel'
  },
  entityModel: {
    type: String,
    enum: ['Policy', 'Claim', 'User', 'Vehicle', 'Contract', 'Accident']
  },
  description: {
    type: String,
    maxlength: 500
  },
  tags: [{
    type: String,
    trim: true
  }],
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'deleted'],
    default: 'active'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: {
    type: Date
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  accessLevel: {
    type: String,
    enum: ['private', 'internal', 'public'],
    default: 'private'
  },
  lastAccessedAt: {
    type: Date
  },
  accessCount: {
    type: Number,
    default: 0
  },
  expiresAt: {
    type: Date
  },
  version: {
    type: Number,
    default: 1
  },
  parentDocument: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document'
  },
  processingStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'completed'
  },
  processingNotes: {
    type: String
  }
}, {
  timestamps: true
});
documentSchema.index({ entityType: 1, entityId: 1 });
documentSchema.index({ uploadedBy: 1, uploadedAt: -1 });
documentSchema.index({ documentType: 1 });
documentSchema.index({ status: 1 });
documentSchema.index({ isVerified: 1 });
documentSchema.index({ expiresAt: 1 });
documentSchema.virtual('fileExtension').get(function() {
  return this.originalName.split('.').pop().toLowerCase();
});
documentSchema.virtual('humanReadableSize').get(function() {
  const bytes = this.size;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  if (bytes === 0) return '0 Bytes';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
});
documentSchema.virtual('ageInDays').get(function() {
  return Math.floor((Date.now() - this.uploadedAt) / (1000 * 60 * 60 * 24));
});
documentSchema.pre('save', function(next) {
  const entityModelMap = {
    'policy': 'Policy',
    'claim': 'Claim',
    'user': 'User',
    'vehicle': 'Vehicle',
    'contract': 'Contract',
    'accident': 'Accident'
  };
  
  this.entityModel = entityModelMap[this.entityType];
  next();
});
documentSchema.statics.getByEntity = function(entityType, entityId) {
  return this.find({ entityType, entityId, status: 'active' })
    .populate('uploadedBy', 'fullName email')
    .sort({ uploadedAt: -1 });
};
documentSchema.statics.getExpiredDocuments = function() {
  return this.find({
    expiresAt: { $lt: new Date() },
    status: 'active'
  });
};
documentSchema.methods.markAsAccessed = function() {
  this.lastAccessedAt = new Date();
  this.accessCount += 1;
  return this.save();
};
documentSchema.methods.verify = function(verifiedBy) {
  this.isVerified = true;
  this.verifiedBy = verifiedBy;
  this.verifiedAt = new Date();
  return this.save();
};
documentSchema.methods.archive = function() {
  this.status = 'archived';
  return this.save();
};
documentSchema.methods.createNewVersion = function(newDocumentData) {
  const newDocument = new this.constructor({
    ...newDocumentData,
    parentDocument: this._id,
    version: this.version + 1,
    entityType: this.entityType,
    entityId: this.entityId,
    documentType: this.documentType
  });
  
  return newDocument.save();
};
documentSchema.pre('findOneAndDelete', async function() {
  const doc = await this.model.findOne(this.getQuery());
  if (doc && doc.path) {

    console.log(`Document ${doc._id} is being deleted`);
  }
});

export default mongoose.model('Document', documentSchema);