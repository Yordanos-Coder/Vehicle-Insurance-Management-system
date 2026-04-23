/**
 * Frontend Field Mapping and Validation Utilities
 * Standardizes field handling between components and API calls
 */

// Field mapping configuration matching backend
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
      'user.fullName'
    ],
    required: true,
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
      'user.phone'
    ],
    required: true,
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
    required: true,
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
    required: true,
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
    required: true,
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
    required: true,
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
    required: true,
    validation: {
      min: 1900,
      max: new Date().getFullYear()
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
    required: true,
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
      'driver.name'
    ],
    required: true,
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
    required: true,
    validation: {
      minLength: 5,
      maxLength: 50
    }
  },
  
  driverAge: {
    paths: [
      'driverDetails.age',
      'driver.age'
    ],
    required: true,
    validation: {
      min: 18,
      max: 100
    }
  },
  
  driverPhone: {
    paths: [
      'driverDetails.phone',
      'primaryVehicle.driverPhone',
      'driver.phone'
    ],
    required: true,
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
      'location',
      'accidentDetails.placeOfAccident',
      'locationText',
      'location.city'
    ],
    required: true,
    validation: {
      minLength: 10,
      maxLength: 200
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
    required: true,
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
    required: true,
    validation: {
      enum: ['clear', 'cloudy', 'light_rain', 'heavy_rain', 'fog', 'snow', 'wind', 'storm']
    }
  },
  
  roadConditions: {
    paths: [
      'weather.roadSurface',
      'accidentDetails.roadConditions'
    ],
    required: true,
    validation: {
      enum: ['dry', 'wet', 'icy', 'muddy', 'oily', 'debris', 'construction', 'potholes']
    }
  },
  
  trafficSignals: {
    paths: [
      'location.trafficSignals',
      'accidentDetails.trafficSignals'
    ],
    required: true,
    validation: {
      enum: ['working_properly', 'not_working', 'flashing', 'no_signals', 'stop_sign', 'yield_sign']
    }
  },
  
  otherVehicleInvolved: {
    paths: [
      'accidentDetails.otherVehicleInvolved',
      'accidentDetails.wasOtherVehicleInvolved'
    ],
    required: true,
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
 * Validate all required fields for a form step
 */
export const validateFormStep = (formData, step) => {
  const stepFields = {
    1: ['fullName', 'phone', 'email', 'driverName', 'driverLicense', 'driverAge', 'driverPhone'],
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

/**
 * Create multiple fallback URLs for a file
 */
export const createFileUrls = (file, baseUrl = null) => {
  const urls = [];
  const apiBase = baseUrl || process.env.REACT_APP_API_URL || 'http://localhost:5000';
  
  if (!file) return urls;
  
  // Primary URL from file object
  if (file.url && file.url.startsWith('http')) {
    urls.push(file.url);
  }
  
  if (file.secure_url && file.secure_url.startsWith('http')) {
    urls.push(file.secure_url);
  }
  
  // Fallback URLs based on filename
  if (file.filename) {
    urls.push(`${apiBase}/uploads/accident-reports/${file.filename}`);
    urls.push(`${apiBase}/uploads/accidents/${file.filename}`);
    urls.push(`${apiBase}/uploads/claims/${file.filename}`);
    urls.push(`${apiBase}/uploads/${file.filename}`);
  }
  
  // Fallback URLs based on path
  if (file.path) {
    let cleanPath = file.path;
    
    // Remove leading './' or '.\'
    if (cleanPath.startsWith('./') || cleanPath.startsWith('.\\')) {
      cleanPath = cleanPath.substring(2);
    }
    
    // Normalize path separators
    cleanPath = cleanPath.replace(/\\/g, '/');
    
    if (cleanPath.startsWith('/')) {
      urls.push(`${apiBase}${cleanPath}`);
    } else {
      urls.push(`${apiBase}/${cleanPath}`);
    }
  }
  
  // If it's a string, treat as filename
  if (typeof file === 'string' && !file.startsWith('http')) {
    urls.push(`${apiBase}/uploads/accident-reports/${file}`);
    urls.push(`${apiBase}/uploads/accidents/${file}`);
    urls.push(`${apiBase}/uploads/claims/${file}`);
  }
  
  // Remove duplicates and filter out empty URLs
  return [...new Set(urls)].filter(Boolean);
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Get file type from MIME type
 */
export const getFileType = (mimeType) => {
  if (!mimeType) return 'unknown';
  
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.includes('pdf') || mimeType.includes('document') || mimeType.includes('text')) return 'document';
  
  return 'document'; // Default to document for unknown types
};

export default {
  FIELD_MAPPINGS,
  getFieldValue,
  validateFieldValue,
  validateFormStep,
  createFileUrls,
  formatFileSize,
  getFileType
};
