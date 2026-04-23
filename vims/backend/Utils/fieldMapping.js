/**
 * Unified Field Mapping System
 * Standardizes field names between frontend, backend, and database
 */

export const FIELD_MAPPINGS = {
  // Personal Information
  policyHolderName: {
    paths: [
      'policyHolder.name',
      'reportedBy',
      'customerId.fullName',
      'customer.fullName',
      'customerFullName',
      'userId.fullName',
      'user.fullName',
      (data) => data.customerId?.personalInfo ? `${data.customerId.personalInfo.firstName || ''} ${data.customerId.personalInfo.lastName || ''}`.trim() : null,
      (data) => data.userId?.personalInfo ? `${data.userId.personalInfo.firstName || ''} ${data.userId.personalInfo.lastName || ''}`.trim() : null
    ],
    required: false, // Made optional
    validation: {
      minLength: 2,
      maxLength: 100,
      pattern: /^[a-zA-Z\s'-]+$/
    }
  },
  
  policyHolderPhone: {
    paths: [
      'policyHolder.phone',
      'customerId.phone',
      'customer.phone',
      'customerPhone',
      'userId.phone',
      'user.phone',
      'customerId.personalInfo.phone',
      'userId.personalInfo.phone'
    ],
    required: false, // Made optional
    validation: {
      pattern: /^(\+251|0)[0-9]{9}$/
    }
  },
  
  policyHolderEmail: {
    paths: [
      'policyHolder.email',
      'customerId.email',
      'customer.email',
      'customerEmail',
      'userId.email',
      'user.email'
    ],
    required: false, // Made optional
    validation: {
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      maxLength: 100
    }
  },
  
  // Vehicle Information
  policyNumber: {
    paths: [
      'insuredVehicle.policyNumber',
      'primaryVehicle.policyNumber',
      'policyId.policyNumber',
      'policy.policyNumber',
      'policyNumber'
    ],
    required: false, // Made optional
    validation: {
      minLength: 5,
      maxLength: 50,
      pattern: /^[A-Za-z0-9-]+$/
    }
  },
  
  vehicleMake: {
    paths: [
      'insuredVehicle.make',
      'primaryVehicle.make',
      'vehicleMake',
      'vehicleId.make',
      'vehicle.make'
    ],
    required: false, // Made optional
    validation: {
      minLength: 2,
      maxLength: 50,
      pattern: /^[a-zA-Z\s-]+$/
    }
  },
  
  vehicleModel: {
    paths: [
      'insuredVehicle.model',
      'primaryVehicle.model',
      'vehicleModel',
      'vehicleId.model',
      'vehicle.model'
    ],
    required: false, // Made optional
    validation: {
      minLength: 2,
      maxLength: 50,
      pattern: /^[a-zA-Z0-9\s-]+$/
    }
  },
  
  vehicleYear: {
    paths: [
      'insuredVehicle.yearOfManufacture',
      'primaryVehicle.year',
      'vehicleYear',
      'insuredVehicle.year',
      'vehicleId.year',
      'vehicle.year'
    ],
    required: false, // Made optional
    validation: {
      min: 1900,
      max: new Date().getFullYear()
    }
  },
  
  vehicleHorsePower: {
    paths: [
      'insuredVehicle.horsePower',
      'primaryVehicle.horsePower',
      'vehicleHorsePower',
      'horsePower',
      'vehicleId.horsePower',
      'vehicle.horsePower'
    ],
    required: true,
    validation: {
      min: 1,
      max: 2000,
      custom: (value) => {
        if (!value || value.toString().trim() === '') {
          return 'Horse power is required';
        }
        
        const horsePower = parseInt(value);
        if (isNaN(horsePower) || value.toString().includes('.')) {
          return 'Horse power must be a valid whole number';
        }
        
        if (horsePower < 1) {
          return 'Horse power must be greater than 0';
        }
        
        if (horsePower > 2000) {
          return 'Horse power seems too high, please verify the value';
        }
        
        return null;
      }
    }
  },
  
  plateNumber: {
    paths: [
      'insuredVehicle.registrationNumber',
      'primaryVehicle.plateNumber',
      'vehiclePlate',
      'vehicleId.plateNumber',
      'vehicle.plateNumber',
      'plateNumber'
    ],
    required: false, // Made optional
    validation: {
      minLength: 3,
      maxLength: 15,
      pattern: /^[A-Za-z0-9\s-]+$/
    }
  },
  
  // Driver Information
  driverName: {
    paths: [
      'driverDetails.name',
      'primaryVehicle.driverName',
      'driver.name',
      (data) => data.driverDetails?.relationship === 'Owner' ? data.policyHolder?.name : null
    ],
    required: false, // Made optional
    validation: {
      minLength: 2,
      maxLength: 100,
      pattern: /^[a-zA-Z\s'-]+$/
    }
  },
  
  driverLicenseNumber: {
    paths: [
      'driverDetails.licenseNumber',
      'primaryVehicle.driverLicense',
      'driver.licenseNumber'
    ],
    required: false, // Made optional
    validation: {
      minLength: 5,
      maxLength: 50
    }
  },
  
  driverAge: {
    paths: [
      'driverDetails.age',
      'driver.age',
      (data) => data.driverDetails?.relationship === 'Owner' ? data.policyHolder?.age : null
    ],
    required: false, // Made optional
    validation: {
      min: 18,
      max: 100
    }
  },
  
  driverPhone: {
    paths: [
      'driverDetails.phone',
      'primaryVehicle.driverPhone',
      'driver.phone',
      (data) => data.driverDetails?.relationship === 'Owner' ? data.policyHolder?.phone : null
    ],
    required: false, // Made optional
    validation: {
      pattern: /^(\+251|0)[0-9]{9}$/
    }
  },
  
  // Accident Information
  accidentDate: {
    paths: [
      'incidentDate',
      'accidentDetails.dateOfAccident',
      'accidentDate',
      'date',
      'reportDate'
    ],
    required: true,
    validation: {
      custom: (value) => {
        if (!value) return 'Accident date is required';
        
        const selectedDate = new Date(value);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        
        if (isNaN(selectedDate.getTime())) {
          return 'Invalid date format';
        }
        
        if (selectedDate > today) {
          return 'Accident date cannot be in the future';
        }
        
        const daysDifference = Math.floor((today - selectedDate) / (1000 * 60 * 60 * 24));
        if (daysDifference > 7) {
          return 'Accident reports must be filed within 7 days of the incident';
        }
        
        return null;
      }
    }
  },
  
  accidentTime: {
    paths: [
      'incidentTime',
      'accidentDetails.timeOfAccident',
      'accidentTime',
      'time'
    ],
    required: true,
    validation: {
      pattern: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/
    }
  },
  
  location: {
    paths: [
      'location.address',
      (data) => typeof data.location === 'string' ? data.location : null,
      'accidentDetails.placeOfAccident',
      'locationText',
      'location.city'
    ],
    required: true,
    validation: {
      minLength: 10,
      maxLength: 200,
      custom: (value) => {
        if (!value || value.toString().trim() === '') {
          return 'Incident location is required';
        }
        
        const address = value.toString().trim();
        
        // Check minimum length for meaningful address
        if (address.length < 10) {
          return 'Please provide a more detailed location (minimum 10 characters)';
        }
        
        // Check for generic or vague locations
        const vaguePlaces = ['road', 'street', 'here', 'there', 'somewhere', 'place', 'location'];
        const isVague = vaguePlaces.some(vague => 
          address.toLowerCase() === vague || 
          address.toLowerCase().split(' ').length <= 2 && address.toLowerCase().includes(vague)
        );
        
        if (isVague) {
          return 'Please provide a specific location with street name, landmarks, or area details';
        }
        
        // Encourage inclusion of landmarks or specific details
        const hasSpecificDetails = /\b(near|opposite|behind|front|next to|beside|km|meter|junction|intersection|roundabout|bridge|hospital|school|bank|hotel|mall|market|church|mosque|embassy|office|building|plaza|center|station)\b/i.test(address);
        const hasStreetNumber = /\d+/.test(address);
        
        if (!hasSpecificDetails && !hasStreetNumber && address.length < 20) {
          return 'Please include landmarks, street numbers, or specific reference points (e.g., "near Bole Hospital", "opposite Commercial Bank")';
        }
        
        return null;
      }
    }
  },
  
  locationCity: {
    paths: [
      'location.city',
      'city'
    ],
    required: true,
    validation: {
      minLength: 2,
      maxLength: 50,
      pattern: /^[a-zA-Z\s'-]+$/
    }
  },
  
  locationRegion: {
    paths: [
      'location.region',
      'region'
    ],
    required: true,
    validation: {
      minLength: 2,
      maxLength: 50,
      enum: ['Addis Ababa', 'Afar', 'Amhara', 'Benishangul-Gumuz', 'Dire Dawa', 'Gambela', 'Harari', 'Oromia', 'Sidama', 'SNNPR', 'Somali', 'Tigray']
    }
  },
  
  description: {
    paths: [
      'accidentDetails.howDidAccidentHappen',
      'incident.description',
      'description',
      'details'
    ],
    required: true,
    validation: {
      minLength: 20,
      maxLength: 1000
    }
  },
  
  vehicleSpeed: {
    paths: [
      'accidentDetails.vehicleSpeed',
      'accidentDetails.whatWasTheSpeedOfVehicle',
      'incident.speed'
    ],
    required: false, // Made optional
    validation: {
      min: 0,
      max: 300
    }
  },
  
  weatherConditions: {
    paths: [
      'weather.condition',
      'accidentDetails.weatherConditions'
    ],
    required: false, // Made optional
    validation: {
      enum: ['clear', 'cloudy', 'light_rain', 'heavy_rain', 'fog', 'snow', 'wind', 'storm']
    }
  },
  
  roadConditions: {
    paths: [
      'weather.roadSurface',
      'accidentDetails.roadConditions'
    ],
    required: false, // Made optional
    validation: {
      enum: ['dry', 'wet', 'icy', 'muddy', 'oily', 'debris', 'construction', 'potholes']
    }
  },
  
  trafficSignals: {
    paths: [
      'location.trafficSignals',
      'accidentDetails.trafficSignals'
    ],
    required: false, // Made optional
    validation: {
      enum: ['working_properly', 'not_working', 'flashing', 'no_signals', 'stop_sign', 'yield_sign']
    }
  },
  
  otherVehicleInvolved: {
    paths: [
      'accidentDetails.otherVehicleInvolved',
      'accidentDetails.wasOtherVehicleInvolved',
      (data) => data.thirdParties && data.thirdParties.length > 0 ? 'yes' : 'no'
    ],
    required: false, // Made optional
    validation: {
      enum: ['yes', 'no']
    }
  }
};

/**
 * Get field value using multiple path strategies
 */
export const getFieldValue = (data, fieldName) => {
  if (!data || !FIELD_MAPPINGS[fieldName]) {
    return null;
  }
  
  const mapping = FIELD_MAPPINGS[fieldName];
  
  for (const path of mapping.paths) {
    let value = null;
    
    if (typeof path === 'string') {
      // Simple dot notation path
      value = getNestedValue(data, path);
    } else if (typeof path === 'function') {
      // Custom function
      try {
        value = path(data);
      } catch (e) {
        continue;
      }
    }
    
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }
  
  return null;
};

/**
 * Get nested object value using dot notation
 */
const getNestedValue = (obj, path) => {
  return path.split('.').reduce((current, key) => {
    return current && current[key] !== undefined ? current[key] : null;
  }, obj);
};

/**
 * Set nested object value using dot notation
 */
export const setNestedValue = (obj, path, value) => {
  const keys = path.split('.');
  const lastKey = keys.pop();
  
  const target = keys.reduce((current, key) => {
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    return current[key];
  }, obj);
  
  target[lastKey] = value;
};

/**
 * Validate field value according to mapping rules
 */
export const validateFieldValue = (fieldName, value) => {
  const mapping = FIELD_MAPPINGS[fieldName];
  if (!mapping) return null;
  
  const validation = mapping.validation;
  if (!validation) return null;
  
  // Custom validation function
  if (validation.custom) {
    return validation.custom(value);
  }
  
  // Required validation
  if (mapping.required && (!value || value.toString().trim() === '')) {
    return `${fieldName.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} is required`;
  }
  
  // Skip other validations if value is empty and not required
  if (!value || value.toString().trim() === '') {
    return null;
  }
  
  const stringValue = value.toString().trim();
  const numericValue = parseFloat(value);
  
  // Length validations
  if (validation.minLength && stringValue.length < validation.minLength) {
    return `Minimum ${validation.minLength} characters required`;
  }
  
  if (validation.maxLength && stringValue.length > validation.maxLength) {
    return `Maximum ${validation.maxLength} characters allowed`;
  }
  
  // Numeric validations
  if (validation.min !== undefined && (isNaN(numericValue) || numericValue < validation.min)) {
    return `Minimum value is ${validation.min}`;
  }
  
  if (validation.max !== undefined && (isNaN(numericValue) || numericValue > validation.max)) {
    return `Maximum value is ${validation.max}`;
  }
  
  // Pattern validation
  if (validation.pattern && !validation.pattern.test(stringValue)) {
    return getPatternErrorMessage(fieldName, validation.pattern);
  }
  
  // Enum validation
  if (validation.enum && !validation.enum.includes(stringValue)) {
    return `Invalid value. Must be one of: ${validation.enum.join(', ')}`;
  }
  
  return null;
};

/**
 * Get user-friendly error message for pattern validation
 */
const getPatternErrorMessage = (fieldName, pattern) => {
  const patternMessages = {
    '/^[a-zA-Z\\s\'-]+$/': 'Only letters, spaces, hyphens, and apostrophes are allowed',
    '/^[a-zA-Z0-9\\s-]+$/': 'Only letters, numbers, spaces, and hyphens are allowed',
    '/^[A-Za-z0-9-]+$/': 'Only letters, numbers, and hyphens are allowed',
    '/^[A-Za-z0-9\\s-]+$/': 'Only letters, numbers, spaces, and hyphens are allowed',
    '/^(\\+251|0)[0-9]{9}$/': 'Valid Ethiopian phone number required (+251XXXXXXXXX or 0XXXXXXXXX)',
    '/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/': 'Valid email address required',
    '/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/': 'Valid time format required (HH:MM)'
  };
  
  const patternString = pattern.toString();
  return patternMessages[patternString] || 'Invalid format';
};

/**
 * Transform frontend form data to backend format
 */
export const transformFormDataToBackend = (formData) => {
  // Helper function to safely parse numbers
  const safeParseInt = (value) => {
    if (!value || value.toString().trim() === '') return undefined;
    const parsed = parseInt(value);
    return isNaN(parsed) ? undefined : parsed;
  };
  
  const safeParseFloat = (value) => {
    if (!value || value.toString().trim() === '') return undefined;
    const parsed = parseFloat(value);
    return isNaN(parsed) ? undefined : parsed;
  };
  
  const transformed = {
    reportedBy: getFieldValue(formData, 'policyHolderName') || formData.fullName || 'Unknown Reporter',
    reportTime: new Date().toLocaleTimeString(),
    reportDate: new Date().toISOString(),
    incidentDate: formData.accidentDate ? new Date(formData.accidentDate).toISOString() : null,
    incidentTime: formData.accidentTime,
    
    // Only include sections if they have data
    ...(formData.fullName || formData.phone || formData.email ? {
      policyHolder: {
        ...(formData.fullName && { name: formData.fullName }),
        ...(formData.phone && { phone: formData.phone }),
        ...(formData.email && { email: formData.email })
      }
    } : {}),
    
    ...(formData.driverName || formData.driverLicense || formData.driverAge || formData.driverPhone ? {
      driverDetails: {
        ...(formData.driverName && { name: formData.driverName }),
        ...(formData.driverLicense && { licenseNumber: formData.driverLicense }),
        ...(formData.driverAge && { age: safeParseInt(formData.driverAge) }),
        ...(formData.driverPhone && { phone: formData.driverPhone })
      }
    } : {}),
    
    ...(formData.policyNumber || formData.vehicleMake || formData.vehicleModel || formData.vehicleYear || formData.vehicleHorsePower || formData.plateNumber ? {
      insuredVehicle: {
        ...(formData.policyNumber && { policyNumber: formData.policyNumber }),
        ...(formData.vehicleMake && { make: formData.vehicleMake }),
        ...(formData.vehicleModel && { model: formData.vehicleModel }),
        ...(formData.vehicleYear && { yearOfManufacture: safeParseInt(formData.vehicleYear) }),
        ...(formData.vehicleHorsePower && { horsePower: safeParseInt(formData.vehicleHorsePower) }),
        ...(formData.plateNumber && { registrationNumber: formData.plateNumber })
      }
    } : {}),
    
    location: {
      address: formData.location
    },
    
    // Map core accident details and accept several frontend aliases
    accidentDetails: {
      dateOfAccident: formData.accidentDate ? new Date(formData.accidentDate).toISOString() : null,
      timeOfAccident: formData.accidentTime,
      placeOfAccident: formData.location,
      howDidAccidentHappen: formData.description || formData.vehicleDamage || null,
      ...(formData.vehicleSpeed && { vehicleSpeed: safeParseFloat(formData.vehicleSpeed) }),
      ...(formData.weatherConditions && { weatherConditions: formData.weatherConditions }),
      ...(formData.roadConditions && { roadConditions: formData.roadConditions }),
      ...(formData.trafficSignals && { trafficSignals: formData.trafficSignals }),
      ...(formData.drivingConditions && { contributingFactors: [formData.drivingConditions] }),
      // Support different keys coming from frontend
      ...(typeof formData.thirdPartyInvolved !== 'undefined' && { otherVehicleInvolved: formData.thirdPartyInvolved ? 'yes' : (formData.otherVehicleInvolved || 'no') }),
      ...(formData.thirdPartyDetails && Object.keys(formData.thirdPartyDetails).length > 0 ? {
        otherVehicleDetails: {
          ...(formData.thirdPartyDetails.plateNumber && { registrationNumber: formData.thirdPartyDetails.plateNumber }),
          ...(formData.thirdPartyDetails.vehicleDetails && { model: formData.thirdPartyDetails.vehicleDetails }),
          ...(formData.thirdPartyDetails.name && { driverName: formData.thirdPartyDetails.name }),
          ...(formData.thirdPartyDetails.insuranceCompany && { insuranceCompany: formData.thirdPartyDetails.insuranceCompany }),
          ...(formData.thirdPartyDetails.policyNumber && { policyNumber: formData.thirdPartyDetails.policyNumber })
        }
      } : {}),
      ...(formData.policeReportNumber && { policeReportNumber: formData.policeReportNumber }),
      ...(formData.policeStation && { policeStation: formData.policeStation }),
      ...(typeof formData.injuries !== 'undefined' && { wasThereAnyInjury: formData.injuries ? 'Yes' : 'No' }),
      ...(formData.injuryDetails && { natureOfInjury: formData.injuryDetails }),
      ...(formData.medicalAttention && { wasMedicalAttentionSought: formData.medicalAttention ? 'Yes' : 'No' }),
      ...(formData.hospitalName && { hospitalName: formData.hospitalName }),
      ...(Array.isArray(formData.witnesses) && formData.witnesses.length > 0 ? { witnessDetails: formData.witnesses.map(w => ({ name: w.name, phone: w.phone, statement: w.statement })) } : {}),
      ...(formData.otherVehicleInvolved && { 
        otherVehicleInvolved: formData.otherVehicleInvolved,
        wasOtherVehicleInvolved: formData.otherVehicleInvolved === 'yes' ? 'Yes' : 'No'
      }),
      ...(formData.otherVehicleInvolved === 'yes' && (formData.otherVehicleMake || formData.otherVehicleModel || formData.otherVehiclePlateNumber) ? {
        otherVehicleDetails: {
          ...(formData.otherVehicleMake && { make: formData.otherVehicleMake }),
          ...(formData.otherVehicleModel && { model: formData.otherVehicleModel }),
          ...(formData.otherVehiclePlateNumber && { registrationNumber: formData.otherVehiclePlateNumber })
        }
      } : {})
    },
    
    ...(formData.weatherConditions || formData.roadConditions ? {
      weather: {
        ...(formData.weatherConditions && { condition: formData.weatherConditions }),
        ...(formData.roadConditions && { roadSurface: formData.roadConditions })
      }
    } : {}),
    
    status: 'submitted'
  };

  // Parse freeform vehicleDetails strings (e.g. "Make, Model, Year, HorsePower, Color")
  const parseVehicleDetails = (str) => {
    if (!str || typeof str !== 'string') return {};
    const parts = str.split(',').map(p => p.trim()).filter(Boolean);
    return {
      make: parts[0] || undefined,
      model: parts[1] || undefined,
      year: parts[2] ? safeParseInt(parts[2]) : undefined,
      horsePower: parts[3] ? safeParseInt(parts[3]) : undefined,
      color: parts[4] || undefined
    };
  };

  // If reporter provided a freeform vehicleDetails, prefer those values for vehicle fields
  if (formData.vehicleDetails) {
    const parsed = parseVehicleDetails(formData.vehicleDetails);
    if (parsed.make) transformed.vehicleMake = transformed.insuredVehicle ? transformed.insuredVehicle.make || parsed.make : parsed.make;
    if (parsed.model) transformed.vehicleModel = transformed.insuredVehicle ? transformed.insuredVehicle.model || parsed.model : parsed.model;
    if (parsed.year) transformed.vehicleYear = transformed.vehicleYear || parsed.year;
    if (parsed.horsePower) transformed.vehicleHorsePower = transformed.vehicleHorsePower || parsed.horsePower;
    if (parsed.year && transformed.insuredVehicle) transformed.insuredVehicle.yearOfManufacture = transformed.insuredVehicle.yearOfManufacture || parsed.year;
    if (parsed.horsePower && transformed.insuredVehicle) transformed.insuredVehicle.horsePower = transformed.insuredVehicle.horsePower || parsed.horsePower;
    if (parsed.make || parsed.model || parsed.year || parsed.horsePower) {
      transformed.insuredVehicle = {
        ...(transformed.insuredVehicle || {}),
        ...(parsed.make && { make: parsed.make }),
        ...(parsed.model && { model: parsed.model }),
        ...(parsed.year && { yearOfManufacture: parsed.year }),
        ...(parsed.horsePower && { horsePower: parsed.horsePower })
      };
    }
  }

  // Parse third party freeform vehicleDetails into otherVehicleDetails if provided
  if (formData.thirdPartyDetails && formData.thirdPartyDetails.vehicleDetails) {
    const parsed = parseVehicleDetails(formData.thirdPartyDetails.vehicleDetails);
    if (parsed.make || parsed.model || parsed.year) {
      transformed.accidentDetails = transformed.accidentDetails || {};
      transformed.accidentDetails.otherVehicleDetails = {
        ...(transformed.accidentDetails.otherVehicleDetails || {}),
        ...(parsed.make && { make: parsed.make }),
        ...(parsed.model && { model: parsed.model }),
        ...(parsed.year && { registrationYear: parsed.year }),
        ...(formData.thirdPartyDetails.plateNumber && { registrationNumber: formData.thirdPartyDetails.plateNumber })
      };
    }
  }
  
  return transformed;
};

/**
 * Validate all required fields for a form step
 */
export const validateFormStep = (formData, step) => {
  const stepFields = {
    1: ['policyHolderName', 'policyHolderPhone', 'policyHolderEmail', 'driverName', 'driverLicenseNumber', 'driverAge', 'driverPhone'],
    2: ['policyNumber', 'vehicleMake', 'vehicleModel', 'vehicleYear', 'plateNumber'],
    3: ['accidentDate', 'accidentTime', 'location', 'description', 'vehicleSpeed', 'weatherConditions', 'roadConditions', 'trafficSignals', 'otherVehicleInvolved'],
    4: [] // File upload step - no required fields
  };
  
  const fieldsToValidate = stepFields[step] || [];
  const errors = {};
  let isValid = true;
  
  fieldsToValidate.forEach(fieldName => {
    // Map frontend field names to validation field names
    const validationFieldName = mapFrontendFieldName(fieldName);
    const value = formData[fieldName];
    const error = validateFieldValue(validationFieldName, value);
    
    if (error) {
      errors[fieldName] = error;
      isValid = false;
    }
  });
  
  // Additional validation for other vehicle fields
  if (step === 3 && formData.otherVehicleInvolved === 'yes') {
    const otherVehicleFields = ['otherVehicleMake', 'otherVehicleModel', 'otherVehiclePlateNumber'];
    otherVehicleFields.forEach(fieldName => {
      if (!formData[fieldName] || formData[fieldName].trim() === '') {
        errors[fieldName] = 'This field is required when other vehicles are involved';
        isValid = false;
      }
    });
  }
  
  return { isValid, errors };
};

/**
 * Map frontend field names to validation field names
 */
const mapFrontendFieldName = (frontendFieldName) => {
  const mapping = {
    fullName: 'policyHolderName',
    phone: 'policyHolderPhone',
    email: 'policyHolderEmail',
    driverName: 'driverName',
    driverLicense: 'driverLicenseNumber',
    driverAge: 'driverAge',
    driverPhone: 'driverPhone',
    policyNumber: 'policyNumber',
    vehicleMake: 'vehicleMake',
    vehicleModel: 'vehicleModel',
    vehicleYear: 'vehicleYear',
    plateNumber: 'plateNumber',
    accidentDate: 'accidentDate',
    accidentTime: 'accidentTime',
    location: 'location',
    description: 'description',
    vehicleSpeed: 'vehicleSpeed',
    weatherConditions: 'weatherConditions',
    roadConditions: 'roadConditions',
    trafficSignals: 'trafficSignals',
    otherVehicleInvolved: 'otherVehicleInvolved'
  };
  
  return mapping[frontendFieldName] || frontendFieldName;
};

export default {
  FIELD_MAPPINGS,
  getFieldValue,
  setNestedValue,
  validateFieldValue,
  transformFormDataToBackend,
  validateFormStep
};