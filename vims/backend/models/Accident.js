import mongoose from 'mongoose';

const accidentSchema = new mongoose.Schema({
  accidentId: {
    type: String,
    unique: true,

    required: false
  },
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',

  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CustomerInfo',
    required: true
  },
  driverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Staff'
  },
  accidentDate: {
    type: Date,
    required: true
  },
  location: {
    address: String,
    city: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  description: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['Minor', 'Moderate', 'Major', 'Total Loss'],

    required: false
  },
  involvedParties: [{
    name: String,
    contact: String,
    vehicleInfo: String,
    insuranceInfo: String
  }],
  witnesses: [{
    name: String,
    contact: String,
    statement: String
  }],
  policeReport: {
    reportNumber: String,
    station: String,
    officer: String,
    reportFile: String
  },
  photos: {
    damagePhotos: [
      {
        filename: String,
        originalName: String,
        path: String,
        size: Number,
        mimetype: String,
        url: String
      }
    ],
    scenePhotos: [
      {
        filename: String,
        originalName: String,
        path: String,
        size: Number,
        mimetype: String,
        url: String
      }
    ]
    ,
    trafficReports: [
      {
        filename: String,
        originalName: String,
        path: String,
        size: Number,
        mimetype: String,
        url: String
      }
    ]
  },

  evidence: {
    photos: [
      {
        filename: String,
        originalName: String,
        path: String,
        size: Number,
        mimetype: String,
        url: String
      }
    ],
    videos: [
      {
        filename: String,
        originalName: String,
        path: String,
        size: Number,
        mimetype: String,
        url: String
      }
    ],
    documents: [
      {
        filename: String,
        originalName: String,
        path: String,
        size: Number,
        mimetype: String,
        url: String
      }
    ],
    audioRecordings: [
      {
        filename: String,
        originalName: String,
        path: String,
        size: Number,
        mimetype: String,
        url: String
      }
    ]
  },

  status: {
    type: String,
    enum: ['pending', 'Reported', 'Under Investigation', 'Claim Filed', 'Settled', 'Closed'],
    default: 'Reported'
  },
  estimatedDamage: Number,
  actualRepairCost: Number,
  insuranceClaimAmount: Number,
  investigationNotes: [{
    note: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});
accidentSchema.pre('save', async function(next) {
  if (!this.accidentId) {
    const count = await mongoose.model('Accident').countDocuments();
    this.accidentId = `ACC${(count + 1).toString().padStart(6, '0')}`;
  }
  next();
});

export default mongoose.model('Accident', accidentSchema);