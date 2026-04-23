import mongoose from 'mongoose';

const AccidentReportSchema = new mongoose.Schema({

  reportNumber: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  reportDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  reportTime: {
    type: String,
    required: true
  },
  reportedBy: {
    type: String,
    required: false // Made optional - can be derived from user
  },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'closed'],
    default: 'draft'
  },
  policyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Policy'
  },
  contractId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contract',
    required: false,
    index: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  incidentDate: {
    type: Date,
    required: true
  },
  incidentTime: {
    type: String,
    required: true
  },
  location: {
    address: {
      type: String,
      required: false // Made optional to prevent validation errors
    },
    city: String,
    region: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    nearestLandmark: String,
    roadType: {
      type: String,
      enum: ['highway', 'main_road', 'residential', 'parking_lot', 'private_property', 'construction_zone', 'other']
    },
    intersection: {
      type: Boolean,
      default: false
    },
    trafficSignals: {
      type: Boolean,
      default: false
    }
  },
  weather: {
    condition: {
      type: String,
      enum: ['clear', 'rain', 'snow', 'fog', 'wind', 'storm', 'other']
    },
    temperature: String,
    visibility: {
      type: String,
      enum: ['clear', 'reduced', 'poor', 'very_poor']
    },
    roadSurface: {
      type: String,
      enum: ['dry', 'wet', 'icy', 'snowy', 'muddy', 'oily', 'debris']
    },
    lighting: {
      type: String,
      enum: ['daylight', 'dusk', 'dawn', 'dark_street_lights', 'dark_no_lights']
    }
  },
  policyHolder: {
    name: {
      type: String,
      required: false // Made optional
    },
    address: String,
    phone: String,
    email: String,
    occupation: String,
    age: Number,
    sex: {
      type: String,
      enum: ['Male', 'Female', 'Other']
    },
    maritalStatus: {
      type: String,
      enum: ['Single', 'Married', 'Divorced', 'Widowed']
    }
  },
  insuredVehicle: {
    policyNumber: {
      type: String,
      required: false // Made optional
    },
    make: {
      type: String,
      required: false // Made optional
    },
    model: {
      type: String,
      required: false // Made optional
    },
    yearOfManufacture: {
      type: Number,
      required: false // Made optional
    },
    engineNumber: String,
    chassisNumber: String,
    registrationNumber: {
      type: String,
      required: false // Made optional
    },
    color: String,
    bodyType: String,
    engineCapacity: String,
    horsePower: Number,
    fuelType: {
      type: String,
      enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid']
    },
    seatingCapacity: Number,
    vehicleValue: Number,
    sumInsured: Number
  },
  driverDetails: {
    name: {
      type: String,
      required: false // Made optional
    },
    age: Number,
    sex: {
      type: String,
      enum: ['Male', 'Female']
    },
    address: String,
    phone: String,
    licenseNumber: {
      type: String,
      required: false // Made optional
    },
    licenseType: String,
    licenseIssueDate: Date,
    licenseExpiryDate: Date,
    drivingExperience: String,
    occupation: String,
    grade: String,
    relationship: {
      type: String,
      enum: ['Owner', 'Employee', 'Friend', 'Relative', 'Other']
    }
  },
  primaryVehicle: {
    make: {
      type: String,
      required: false // Made optional
    },
    model: {
      type: String,
      required: false // Made optional
    },
    year: String,
    color: String,
    plateNumber: {
      type: String,
      required: false, // Made optional to prevent validation errors
      uppercase: true,
      trim: true,
      validate: {
        validator: function(v) {
          // Ethiopian plate number format: AA-12345
          // Only validate if value is provided
          if (!v) return true;
          return /^[A-Z]{2}-\d{5}$/.test(v);
        },
        message: props => `${props.value} is not a valid Ethiopian plate number format (example: AA-12345)`
      }
    },
    vin: String,
    insuranceCompany: String,
    policyNumber: String,
    driverName: String,
    driverLicense: String,
    driverPhone: String,
    ownerName: String,
    ownerPhone: String
  },
  damage: {
    severity: {
      type: String,
      enum: ['minor', 'moderate', 'major', 'total_loss'],
      required: false // Made optional
    },
    description: {
      type: String,
      required: false // Made optional
    },
    estimatedCost: {
      type: Number,
      min: 0
    },
    towingRequired: {
      type: Boolean,
      default: false
    },
    driveable: {
      type: Boolean,
      default: true
    },
    airbagDeployment: {
      type: Boolean,
      default: false
    },
    structuralDamage: {
      type: Boolean,
      default: false
    },
    damageAreas: [{
      type: String,
      enum: [
        'front_bumper', 'rear_bumper', 'driver_side_door', 'passenger_side_door',
        'driver_side_quarter_panel', 'passenger_side_quarter_panel', 'hood',
        'trunk_tailgate', 'roof', 'windshield', 'rear_window', 'side_windows',
        'headlights', 'taillights', 'mirrors', 'wheels_tires', 'undercarriage',
        'interior', 'engine_compartment', 'exhaust_system'
      ]
    }]
  },
  accidentDetails: {
    dateOfAccident: {
      type: Date,
      required: false // Made optional to prevent validation errors
    },
    timeOfAccident: {
      type: String,
      required: false // Made optional to prevent validation errors
    },
    placeOfAccident: {
      type: String,
      required: false // Made optional to prevent validation errors
    },
    howDidAccidentHappen: {
      type: String,
      required: false // Made optional to prevent validation errors
    },
    whatWasTheSpeedOfVehicle: String,
    vehicleSpeed: Number,
    brakeFunctionality: {
      type: String,
      enum: ['working_properly', 'partially_working', 'not_working', 'unknown']
    },
    wereYouInVehicle: {
      type: String,
      enum: ['yes_driving', 'yes_passenger', 'no']
    },
    weatherConditions: {
      type: String,
      enum: ['clear', 'cloudy', 'light_rain', 'heavy_rain', 'fog', 'snow', 'wind', 'storm']
    },
    roadConditions: {
      type: String,
      enum: ['dry', 'wet', 'icy', 'muddy', 'oily', 'debris', 'construction', 'potholes']
    },
    trafficSignals: {
      type: String,
      enum: ['working_properly', 'not_working', 'flashing', 'no_signals', 'stop_sign', 'yield_sign']
    },
    otherVehicleInvolved: {
      type: String,
      enum: ['yes', 'no']
    },
    otherVehicleDamage: {
      type: String,
      enum: ['no_damage', 'minor_damage', 'moderate_damage', 'major_damage', 'total_loss', 'unknown']
    },
    wasYouAtFault: {
      type: String,
      enum: ['Yes', 'No', 'Partially']
    },
    wereYouAlone: {
      type: String,
      enum: ['Yes', 'No']
    },
    howManyPassengers: Number,
    wasThereAnyInjury: {
      type: String,
      enum: ['Yes', 'No']
    },
    natureOfInjury: String,
    wasVehicleDamaged: {
      type: String,
      enum: ['Yes', 'No']
    },
    extentOfDamage: String,
    wasOtherVehicleInvolved: {
      type: String,
      enum: ['Yes', 'No']
    },
    otherVehicleDetails: {
      registrationNumber: String,
      plateNumber: String,
      make: String,
      model: String,
      driverName: String,
      insuranceCompany: String,
      policyNumber: String
    },
    wasPoliceInformed: {
      type: String,
      enum: ['Yes', 'No']
    },
    policeStationName: String,
    policeReportNumber: String,
    witnessDetails: [{
      name: String,
      address: String,
      phone: String
    }],
    anyOtherRelevantInformation: String
  },
  incident: {
    type: {
      type: String,
      enum: [
        'rear_end_collision', 'head_on_collision', 'side_impact_collision',
        'multi_vehicle_collision', 'single_vehicle_accident', 'rollover_accident',
        'hit_and_run', 'parking_lot_incident', 'intersection_accident',
        'highway_accident', 'weather_related_accident', 'animal_collision',
        'pedestrian_accident', 'bicycle_accident', 'motorcycle_accident',
        'commercial_vehicle_accident', 'construction_zone_accident', 'other'
      ],
      required: false // Made optional
    },
    description: {
      type: String,
      required: false // Made optional
    },
    sequence: String,
    speed: String,
    direction: {
      type: String,
      enum: ['north', 'south', 'east', 'west', 'northeast', 'northwest', 'southeast', 'southwest']
    },
    actionTaken: {
      type: String,
      enum: ['braking', 'swerving', 'accelerating', 'no_action', 'other']
    },
    contributingFactors: [{
      type: String,
      enum: [
        'speeding', 'following_too_closely', 'failure_to_yield', 'improper_lane_change',
        'distracted_driving', 'impaired_driving', 'fatigue_drowsiness', 'aggressive_driving',
        'weather_conditions', 'road_conditions', 'vehicle_malfunction', 'traffic_signal_malfunction',
        'construction_zone', 'poor_visibility', 'inexperienced_driver', 'medical_emergency',
        'animal_in_roadway', 'debris_in_roadway'
      ]
    }]
  },
  thirdParties: [{
    id: String,
    type: {
      type: String,
      enum: ['driver', 'passenger', 'pedestrian', 'cyclist', 'property_owner'],
      required: true
    },
    name: String,
    phone: String,
    email: String,
    address: String,
    driverLicense: String,
    vehicle: {
      make: String,
      model: String,
      year: String,
      color: String,
      plateNumber: String,
      vin: String
    },
    insurance: {
      company: String,
      policyNumber: String,
      agentName: String,
      agentPhone: String
    },
    injuries: {
      type: Boolean,
      default: false
    },
    statement: String
  }],
  injuries: {
    occurred: {
      type: Boolean,
      default: false
    },
    parties: [{
      name: String,
      type: {
        type: String,
        enum: ['driver', 'passenger', 'pedestrian', 'cyclist']
      },
      description: String,
      severity: {
        type: String,
        enum: ['minor', 'moderate', 'serious', 'critical', 'fatal']
      },
      bodyParts: [String],
      medicalAttention: {
        type: Boolean,
        default: false
      },
      hospitalName: String,
      treatmentReceived: String
    }],
    emergencyServices: {
      type: Boolean,
      default: false
    },
    hospitalTransport: {
      type: Boolean,
      default: false
    },
    medicalFacilities: [String]
  },
  police: {
    called: {
      type: Boolean,
      default: false
    },
    arrived: {
      type: Boolean,
      default: false
    },
    reportNumber: String,
    officerName: String,
    officerBadge: String,
    station: String,
    citationIssued: {
      type: Boolean,
      default: false
    },
    arrestMade: {
      type: Boolean,
      default: false
    }
  },
  witnesses: [{
    id: String,
    name: String,
    phone: String,
    email: String,
    address: String,
    relationship: {
      type: String,
      enum: ['bystander', 'passenger', 'other_driver', 'property_owner', 'other']
    },
    statement: String,
    contactable: {
      type: Boolean,
      default: true
    },
    signatureProvided: {
      type: Boolean,
      default: false
    }
  }],
  evidence: {
    photos: [{
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      mimeType: String,
      uploadDate: {
        type: Date,
        default: Date.now
      },
      description: String,
      category: String
    }],
    videos: [{
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      mimeType: String,
      uploadDate: {
        type: Date,
        default: Date.now
      },
      description: String,
      duration: Number
    }],
    audioRecordings: [{
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      mimeType: String,
      uploadDate: {
        type: Date,
        default: Date.now
      },
      description: String,
      duration: Number
    }],
    documents: [{
      filename: String,
      originalName: String,
      path: String,
      size: Number,
      mimeType: String,
      uploadDate: {
        type: Date,
        default: Date.now
      },
      description: String,
      documentType: {
        type: String,
        enum: ['police_report', 'medical_record', 'insurance_document', 'repair_estimate', 'other']
      }
    }],
    sketchDiagram: {
      filename: String,
      path: String,
      description: String
    },
    measurements: [{
      description: String,
      value: String,
      unit: String
    }]
  },
  assessment: {
    faultDetermination: {
      type: String,
      enum: ['our_fault', 'their_fault', 'shared_fault', 'no_fault', 'undetermined']
    },
    liabilityPercentage: {
      type: Number,
      min: 0,
      max: 100
    },
    recommendations: String,
    followUpRequired: {
      type: Boolean,
      default: false
    },
    specialInvestigation: {
      type: Boolean,
      default: false
    },
    fraudIndicators: [String],
    adjustorNotes: String,
    estimatedClaimAmount: {
      type: Number,
      min: 0
    }
  },
  signatures: {
    reporterSignature: {
      data: String,
      timestamp: Date,
      ipAddress: String
    },
    witnessSignatures: [{
      witnessId: String,
      data: String,
      timestamp: Date,
      ipAddress: String
    }],
    officerSignature: {
      data: String,
      timestamp: Date,
      officerId: String
    },
    adjustorSignature: {
      data: String,
      timestamp: Date,
      adjustorId: String
    }
  },
  workflow: {
    submittedAt: Date,
    reviewedAt: Date,
    approvedAt: Date,
    closedAt: Date,
    assignedAdjustor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal'
    },
    estimatedProcessingTime: String,
    actualProcessingTime: String
  },
  communications: [{
    type: {
      type: String,
      enum: ['email', 'phone', 'sms', 'in_person', 'system_note']
    },
    direction: {
      type: String,
      enum: ['inbound', 'outbound']
    },
    subject: String,
    content: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    attachments: [String]
  }],
  financial: {
    claimAmount: {
      type: Number,
      min: 0
    },
    deductible: {
      type: Number,
      min: 0
    },
    coverageApplied: [String],
    payoutAmount: {
      type: Number,
      min: 0
    },
    payoutDate: Date,
    reserveAmount: {
      type: Number,
      min: 0
    },
    expenses: [{
      type: String,
      amount: Number,
      description: String,
      date: Date
    }]
  },
  // Payment Status
  paymentStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'pending'
  },
  isPaid: {
    type: Boolean,
    default: false
  },
  compensationPaymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CompensationPayment'
  },
  // Payout Information
  payout: {
    status: {
      type: String,
      enum: ['not_initiated', 'pending', 'processing', 'paid', 'failed', 'cancelled'],
      default: 'not_initiated'
    },
    amount: {
      type: Number,
      min: 0
    },
    currency: {
      type: String,
      default: 'ETB'
    },
    paymentReference: String,
    chapaTransactionId: String,
    paidAt: Date,
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    paymentMethod: {
      type: String,
      enum: ['chapa', 'bank_transfer', 'cash', 'check', 'other']
    },
    notes: String,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: Date
  }
}, {
  timestamps: true,
  strict: false,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});
AccidentReportSchema.index({ reportNumber: 1 });
AccidentReportSchema.index({ customerId: 1 });
AccidentReportSchema.index({ policyId: 1 });
AccidentReportSchema.index({ status: 1 });
AccidentReportSchema.index({ incidentDate: 1 });
AccidentReportSchema.index({ 'workflow.assignedAdjustor': 1 });
AccidentReportSchema.index({ createdAt: -1 });

// Non-unique index for plate number for faster lookups
// Removed unique constraint to allow multiple accidents for same vehicle
AccidentReportSchema.index({ 'primaryVehicle.plateNumber': 1 });

AccidentReportSchema.virtual('processingTime').get(function() {
  if (this.workflow.submittedAt && this.workflow.closedAt) {
    return Math.ceil((this.workflow.closedAt - this.workflow.submittedAt) / (1000 * 60 * 60 * 24));
  }
  return null;
});
AccidentReportSchema.virtual('evidenceCount').get(function() {
  return {
    photos: this.evidence.photos.length,
    videos: this.evidence.videos.length,
    documents: this.evidence.documents.length,
    total: this.evidence.photos.length + this.evidence.videos.length + this.evidence.documents.length
  };
});
AccidentReportSchema.pre('save', function(next) {
  // Generate report number if not exists
  if (!this.reportNumber) {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.reportNumber = `AR-${timestamp}-${random}`;
  }
  
  // Normalize plate number (trim and uppercase)
  if (this.primaryVehicle && this.primaryVehicle.plateNumber) {
    this.primaryVehicle.plateNumber = this.primaryVehicle.plateNumber.trim().toUpperCase();
  }
  
  next();
});
AccidentReportSchema.statics.getByStatus = function(status) {
  return this.find({ status })
    .populate('customerId', 'name email phone')
    .populate('policyId', 'policyNumber title')
    .populate('workflow.assignedAdjustor', 'name email')
    .sort({ createdAt: -1 });
};
AccidentReportSchema.statics.getRequiringAttention = function() {
  return this.find({
    $or: [
      { status: 'submitted' },
      { 'assessment.followUpRequired': true },
      { 'assessment.specialInvestigation': true },
      { 'workflow.priority': 'urgent' }
    ]
  })
  .populate('customerId', 'name email phone')
  .populate('policyId', 'policyNumber title')
  .sort({ 'workflow.priority': -1, createdAt: -1 });
};
AccidentReportSchema.methods.addCommunication = function(communicationData) {
  this.communications.push({
    ...communicationData,
    timestamp: new Date()
  });
  return this.save();
};
AccidentReportSchema.methods.updateStatus = function(newStatus, userId) {
  this.status = newStatus;
  
  switch (newStatus) {
    case 'submitted':
      this.workflow.submittedAt = new Date();
      break;
    case 'under_review':
      this.workflow.reviewedAt = new Date();
      break;
    case 'approved':
      this.workflow.approvedAt = new Date();
      break;
    case 'closed':
      this.workflow.closedAt = new Date();
      break;
  }
  this.communications.push({
    type: 'system_note',
    direction: 'outbound',
    subject: 'Status Update',
    content: `Report status changed to: ${newStatus}`,
    userId: userId,
    timestamp: new Date()
  });
  
  return this.save();
};

const AccidentReport = mongoose.model('AccidentReport', AccidentReportSchema);

export default AccidentReport;