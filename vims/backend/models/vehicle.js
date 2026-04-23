import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  make: {
    type: String,
    required: true
  },
  model: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  plateNumber: {
    type: String,
    required: true,
    unique: true
  },
  vin: {
    type: String,
    required: true,
    unique: true
  },
  color: {
    type: String,
    required: true
  },
  engineNumber: {
    type: String,
    required: true
  },
  chassisNumber: {
    type: String,
    required: true
  },
  vehicleType: {
    type: String,
    enum: ['sedan', 'suv', 'truck', 'motorcycle', 'bus', 'minibus'],
    required: true
  },
  cc: {
    type: Number,
    required: true
  },
  fuelType: {
    type: String,
    enum: ['petrol', 'diesel', 'electric', 'hybrid'],
    required: true
  },
  seatingCapacity: {
    type: Number,
    required: true
  },
  registrationDate: {
    type: Date,
    required: true
  },
  registrationExpiry: {
    type: Date,
    required: true
  },
  images: [{
    url: String,
    caption: String,
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  documents: {
    registrationCertificate: String,
    insuranceCertificate: String,
    fitnessCertificate: String
  },
  currentPolicy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Policy'
  },
  insuranceHistory: [{
    policy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Policy'
    },
    startDate: Date,
    endDate: Date,
    status: String
  }]
}, {
  timestamps: true
});

const Vehicle = mongoose.models.Vehicle || mongoose.model('Vehicle', vehicleSchema);
export default Vehicle;