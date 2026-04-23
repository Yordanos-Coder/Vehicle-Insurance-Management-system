export const ValidationRules = {

  fullName: {
    required: true,
    minLength: 2,
    maxLength: 100,
    pattern: /^[a-zA-Z\s'-]+$/,
    message: 'Full name must be 2-100 characters, letters only'
  },
  
  phone: {
    required: true,
    pattern: /^(?:09\d{8}|\+251[79]\d{8})$/,
    message: 'Valid Ethiopian phone number required starting with 09 or +251'
  },
  
  email: {
    required: true,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    maxLength: 100,
    message: 'Valid email address required'
  },
  driverName: {
    required: true,
    minLength: 2,
    maxLength: 100,
    pattern: /^[a-zA-Z\s'-]+$/,
    message: 'Driver name must be 2-100 characters, letters only'
  },
  
  driverLicense: {
    required: true,
    minLength: 5,
    maxLength: 50,
    pattern: /^[A-Za-z0-9-]+$/,
    message: 'Driver license must be 5-50 characters, alphanumeric'
  },
  
  driverAge: {
    required: true,
    min: 18,
    max: 100,
    message: 'Driver age must be between 18 and 100'
  },
  policyNumber: {
    required: true,
    minLength: 5,
    maxLength: 50,
    pattern: /^[A-Za-z0-9-]+$/,
    message: 'Policy number must be 5-50 characters, alphanumeric'
  },
  
  vehicleMake: {
    required: true,
    minLength: 2,
    maxLength: 50,
    pattern: /^[a-zA-Z\s-]+$/,
    message: 'Vehicle make must be 2-50 characters, letters only'
  },
  
  vehicleModel: {
    required: true,
    minLength: 2,
    maxLength: 50,
    pattern: /^[a-zA-Z0-9\s-]+$/,
    message: 'Vehicle model must be 2-50 characters, alphanumeric'
  },
  
  vehicleYear: {
    required: true,
    min: 1900,
    max: new Date().getFullYear(),
    message: `Vehicle year must be between 1900 and ${new Date().getFullYear()}`
  },
  
  vehicleHorsePower: {
    required: true,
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
    },
    message: 'Horse power must be a whole number between 1 and 2000 HP'
  },
  
  plateNumber: {
    required: true,
    minLength: 7,
    maxLength: 7,
    // Enforce Ethiopian format: 2 uppercase letters followed by 5 digits (AA12345)
    pattern: /^[A-Z]{2}\d{5}$/,
    message: 'Plate number must be exactly 7 characters: 2 uppercase letters followed by 5 digits (e.g. AA12345)'
  },
  location: {
    required: true,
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
    },
    message: 'Please provide a specific location with landmarks or reference points'
  },
  
  locationCity: {
    required: true,
    minLength: 2,
    maxLength: 50,
    pattern: /^[a-zA-Z\s'-]+$/,
    message: 'City name must be 2-50 characters, letters only'
  },
  
  locationRegion: {
    required: true,
    enum: ['Addis Ababa', 'Afar', 'Amhara', 'Benishangul-Gumuz', 'Dire Dawa', 'Gambela', 'Harari', 'Oromia', 'Sidama', 'SNNPR', 'Somali', 'Tigray'],
    message: 'Please select a valid Ethiopian region'
  },
  
  description: {
    required: true,
    minLength: 20,
    maxLength: 1000,
    message: 'Description must be 20-1000 characters'
  },
  
  vehicleSpeed: {
    required: true,
    min: 0,
    max: 300,
    message: 'Vehicle speed must be between 0 and 300 km/h'
  }
};
export const validateField = (fieldName, value, customRules = {}) => {
  const rule = { ...ValidationRules[fieldName], ...customRules };
  if (!rule) return null;
  
  if (rule.custom && typeof rule.custom === 'function') {
    return rule.custom(value);
  }
  
  if (rule.required && (!value || value.toString().trim() === '')) {
    return `${fieldName.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} is required`;
  }
  
  if (!value || value.toString().trim() === '') return null;

  const stringValue = value.toString().trim();
  const numericValue = parseFloat(value);
  
  if (rule.minLength && stringValue.length < rule.minLength) {
    return rule.message || `Minimum ${rule.minLength} characters required`;
  }
  
  if (rule.maxLength && stringValue.length > rule.maxLength) {
    return rule.message || `Maximum ${rule.maxLength} characters allowed`;
  }
  
  if (rule.min !== undefined && (isNaN(numericValue) || numericValue < rule.min)) {
    return rule.message || `Minimum value is ${rule.min}`;
  }
  
  if (rule.max !== undefined && (isNaN(numericValue) || numericValue > rule.max)) {
    return rule.message || `Maximum value is ${rule.max}`;
  }
  
  if (rule.pattern && !rule.pattern.test(stringValue)) {
    return rule.message || 'Invalid format';
  }
  
  if (rule.enum && !rule.enum.includes(stringValue)) {
    return rule.message || `Invalid value. Must be one of: ${rule.enum.join(', ')}`;
  }

  return null;
};
export const validateFields = (formData, fieldNames, customRules = {}) => {
  const errors = {};
  
  fieldNames.forEach(fieldName => {
    const error = validateField(fieldName, formData[fieldName], customRules[fieldName]);
    if (error) {
      errors[fieldName] = error;
    }
  });
  
  return errors;
};
export const validateFile = (file, options = {}) => {
  const {
    maxSize = 5 * 1024 * 1024,
    allowedTypes = ['image/*'],
    maxNameLength = 100
  } = options;

  const errors = [];
  if (file.size > maxSize) {
    errors.push(`File "${file.name}" is too large (max ${Math.round(maxSize / (1024 * 1024))}MB)`);
  }
  const isAllowedType = allowedTypes.some(type => {
    if (type.endsWith('/*')) {
      return file.type.startsWith(type.slice(0, -1));
    }
    return file.type === type;
  });

  if (!isAllowedType) {
    errors.push(`File "${file.name}" has invalid type. Allowed: ${allowedTypes.join(', ')}`);
  }
  if (file.name.length > maxNameLength) {
    errors.push(`File name "${file.name}" is too long (max ${maxNameLength} characters)`);
  }

  return errors;
};
export const validateFiles = (files, options = {}) => {
  const fileArray = Array.from(files);
  const allErrors = [];

  fileArray.forEach(file => {
    const errors = validateFile(file, options);
    allErrors.push(...errors);
  });

  return allErrors;
};
export const validateStep = (formData, stepFields, customValidations = {}) => {
  const errors = {};
  let isValid = true;

  stepFields.forEach(field => {
    let error = null;
    if (customValidations[field]) {
      error = customValidations[field](formData[field], formData);
    } else {
      error = validateField(field, formData[field]);
    }
    
    if (error) {
      errors[field] = error;
      isValid = false;
    }
  });

  return { isValid, errors };
};
export const createDebouncedValidator = (validationFn, delay = 300) => {
  let timeoutId;
  
  return (...args) => {
    clearTimeout(timeoutId);
    return new Promise((resolve) => {
      timeoutId = setTimeout(() => {
        resolve(validationFn(...args));
      }, delay);
    });
  };
};
export const formatValidationMessage = (fieldName, error) => {
  if (!error) return null;
  
  const formattedFieldName = fieldName
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase());
    
  return error.includes(formattedFieldName) ? error : `${formattedFieldName}: ${error}`;
};
export const hasValidationErrors = (validationState) => {
  return Object.values(validationState).some(field => 
    field.touched && !field.isValid
  );
};
export const getValidationErrors = (validationState) => {
  const errors = {};
  
  Object.entries(validationState).forEach(([fieldName, field]) => {
    if (field.touched && !field.isValid && field.message) {
      errors[fieldName] = field.message;
    }
  });
  
  return errors;
};
export const createValidationState = () => ({
  isValid: false,
  message: null,
  touched: false
});

export const updateValidationState = (currentState, field, value) => {
  const error = validateField(field, value);
  
  return {
    ...currentState,
    [field]: {
      isValid: !error,
      message: error,
      touched: true
    }
  };
};
export const ValidationPatterns = {
  ethiopianPhone: /^(?:09\d{8}|\+251[79]\d{8})$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  alphanumeric: /^[A-Za-z0-9]+$/,
  alphanumericWithSpaces: /^[A-Za-z0-9\s]+$/,
  lettersOnly: /^[a-zA-Z\s'-]+$/,
  numbersOnly: /^[0-9]+$/,
  plateNumber: /^[A-Z]{2}\d{5}$/,
  time24Hour: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/
};
export const ValidationMessages = {
  required: (field) => `${field} is required`,
  minLength: (field, min) => `${field} must be at least ${min} characters`,
  maxLength: (field, max) => `${field} must not exceed ${max} characters`,
  min: (field, min) => `${field} must be at least ${min}`,
  max: (field, max) => `${field} must not exceed ${max}`,
  pattern: (field) => `${field} format is invalid`,
  email: 'Please enter a valid email address',
  phone: 'Please enter a valid Ethiopian phone number starting with 09 or +251',
  future: 'Date cannot be in the future',
  past: 'Date cannot be in the past'
};

export default {
  ValidationRules,
  validateField,
  validateFields,
  validateFile,
  validateFiles,
  validateStep,
  createDebouncedValidator,
  formatValidationMessage,
  hasValidationErrors,
  getValidationErrors,
  createValidationState,
  updateValidationState,
  ValidationPatterns,
  ValidationMessages
};
