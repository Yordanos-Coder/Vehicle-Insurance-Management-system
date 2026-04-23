import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../../api/auth';
import { 
  validateReportingDeadline, 
  getMinReportingDate, 
  getMaxReportingDate,
  getReportingDeadlineInfo 
} from '../../utils/dateValidation';
import { validateFormStep, validateFieldValue } from '../../utils/fieldMapping';
import { 
  FaUser, FaCar, FaArrowLeft, FaArrowRight,
  FaPhone, FaCalendarAlt, FaMapMarkerAlt,
  FaCheckCircle, FaTimesCircle, FaInfoCircle, FaClipboardList,
  FaUpload, FaCamera, FaVideo, FaFileAlt, FaTrash, FaExclamationTriangle,
  FaSpinner, FaCheck, FaTimes
} from 'react-icons/fa';

const ReportAccident = ({ user }) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [fieldValidation, setFieldValidation] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dateValidation, setDateValidation] = useState(null);

  const [formData, setFormData] = useState({

    fullName: user?.fullName || user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    driverName: '',
    driverLicense: '',
    driverAge: '',
    driverPhone: '',
    policyNumber: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    plateNumber: '',
    accidentDate: '',
    accidentTime: '',
    location: '',
    description: '',
    vehicleSpeed: '',
    weatherConditions: '',
    roadConditions: '',
    trafficSignals: '',
    otherVehicleInvolved: '',
    otherVehicleMake: '',
    otherVehicleModel: '',
    otherVehiclePlateNumber: '',
    photos: [],
    documents: [],
    videos: []
  });

  const steps = [
    {
      id: 1,
      title: 'Personal Info',
      icon: <FaUser />,
      description: 'Your contact information'
    },
    {
      id: 2,
      title: 'Vehicle Info',
      icon: <FaCar />,
      description: 'Vehicle and policy details'
    },
    {
      id: 3,
      title: 'Accident Details',
      icon: <FaClipboardList />,
      description: 'What happened'
    },
    {
      id: 4,
      title: 'Evidence',
      icon: <FaUpload />,
      description: 'Photos and documents'
    }
  ];
  const validationRules = {
    // Core required fields only (matching backend)
    accidentDate: {
      required: true,
      custom: (value) => {
        if (!value) return 'Accident date is required';
        const validation = validateReportingDeadline(value);
        if (!validation.isValid) return validation.message;
        
        const selectedDate = new Date(value);
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        if (selectedDate > today) return 'Accident date cannot be in the future';
        
                return (
                  <div className="flex items-center">
                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">+251</span>
                    <input
                      type="text"
                      value={value ? String(value).replace(/^\+251/, '').replace(/^0/, '') : ''}
                      onChange={(e) => {
                        let local = String(e.target.value || '').replace(/\D/g, '');
                        if (local.startsWith('0')) local = local.slice(1);
                        local = local.slice(0, 9);
                        const normalized = local === '' ? '' : '+251' + local;
                        handleInputChange(field.name, normalized);
                      }}
                      maxLength={9}
                      className="flex-1 p-2 border-t border-b border-r border-gray-300 rounded-r-md"
                    />
                  </div>
                );
      required: true,
      minLength: 20,
      maxLength: 1000,
      message: 'Description must be 20-1000 characters'
    },
    
    // Optional fields - only validate if provided
    fullName: {
      required: false,
      minLength: 2,
      maxLength: 100,
      pattern: /^[a-zA-Z\s'-]+$/,
      message: 'Full name must be 2-100 characters, letters only'
    },
    phone: {
      required: false,
      pattern: /^(?:09\d{8}|\+251[79]\d{8})$/,
      message: 'Valid Ethiopian phone number required (+251XXXXXXXXX or 09XXXXXXXX)'
    },
    email: {
      required: false,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      maxLength: 100,
      message: 'Valid email address required'
    },
    driverName: {
      required: false,
      minLength: 2,
      maxLength: 100,
      pattern: /^[a-zA-Z\s'-]+$/,
      message: 'Driver name must be 2-100 characters, letters only'
    },
    driverLicense: {
      required: false,
      minLength: 5,
      maxLength: 50,
      pattern: /^[A-Za-z0-9-]+$/,
      message: 'Driver license must be 5-50 characters, alphanumeric'
    },
    driverAge: {
      required: false,
      min: 18,
      max: 100,
      message: 'Driver age must be between 18 and 100'
    },
    driverPhone: {
      required: false,
      pattern: /^(?:09\d{8}|\+251[79]\d{8})$/,
      message: 'Valid Ethiopian phone number required (+251XXXXXXXXX or 09XXXXXXXX)'
    },
    policyNumber: {
      required: false,
      minLength: 5,
      maxLength: 50,
      pattern: /^[A-Za-z0-9-]+$/,
      message: 'Policy number must be 5-50 characters, alphanumeric'
    },
    vehicleMake: {
      required: false,
      minLength: 2,
      maxLength: 50,
      pattern: /^[a-zA-Z\s-]+$/,
      message: 'Vehicle make must be 2-50 characters, letters only'
    },
    vehicleModel: {
      required: false,
      minLength: 2,
      maxLength: 50,
      pattern: /^[a-zA-Z0-9\s-]+$/,
      message: 'Vehicle model must be 2-50 characters, alphanumeric'
    },
    vehicleYear: {
      required: false,
      min: 1900,
      max: new Date().getFullYear(),
      message: `Vehicle year must be between 1900 and ${new Date().getFullYear()}`
    },
    plateNumber: {
      required: false,
      minLength: 3,
      maxLength: 15,
      pattern: /^[A-Za-z0-9\s-]+$/,
      message: 'Plate number must be 3-15 characters, alphanumeric'
    },
    vehicleSpeed: {
      required: false,
      min: 0,
      max: 300,
      message: 'Vehicle speed must be between 0 and 300 km/h'
    },
    
    // Optional enum fields
    weatherConditions: {
      required: false,
      enum: ['clear', 'rain', 'snow', 'fog', 'wind', 'storm', 'other'],
      message: 'Please select a valid weather condition'
    },
    roadConditions: {
      required: false,
      enum: ['dry', 'wet', 'icy', 'snowy', 'muddy', 'oily', 'debris'],
      message: 'Please select a valid road condition'
    },
    trafficSignals: {
      required: false,
      enum: ['working_properly', 'not_working', 'flashing', 'no_signals', 'stop_sign', 'yield_sign'],
      message: 'Please select a valid traffic signal status'
    },
    otherVehicleInvolved: {
      required: false,
      enum: ['yes', 'no'],
      message: 'Please select yes or no'
    }
  };
  const validateField = (fieldName, value) => {
    const rule = validationRules[fieldName];
    if (!rule) return null;
    
    // Skip validation if field is not required and value is empty
    if (!rule.required && (!value || value.toString().trim() === '')) {
      return null;
    }
    
    // Required field validation
    if (rule.required && (!value || value.toString().trim() === '')) {
      return `${fieldName.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} is required`;
    }
    
    // Skip other validations if value is empty
    if (!value || value.toString().trim() === '') {
      return null;
    }
    
    const stringValue = value.toString().trim();
    const numericValue = parseFloat(value);
    
    // Custom validation
    if (rule.custom) {
      return rule.custom(value);
    }
    
    // Length validations
    if (rule.minLength && stringValue.length < rule.minLength) {
      return `Minimum ${rule.minLength} characters required`;
    }
    
    if (rule.maxLength && stringValue.length > rule.maxLength) {
      return `Maximum ${rule.maxLength} characters allowed`;
    }
    
    // Numeric validations
    if (rule.min !== undefined && (isNaN(numericValue) || numericValue < rule.min)) {
      return `Minimum value is ${rule.min}`;
    }
    
    if (rule.max !== undefined && (isNaN(numericValue) || numericValue > rule.max)) {
      return `Maximum value is ${rule.max}`;
    }
    
    // Pattern validation
    if (rule.pattern && !rule.pattern.test(stringValue)) {
      return rule.message || 'Invalid format';
    }
    
    // Enum validation
    if (rule.enum && !rule.enum.includes(stringValue)) {
      return rule.message || `Invalid value. Must be one of: ${rule.enum.join(', ')}`;
    }
    
    return null;
  };
  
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
  const handleInputChange = (field, value) => {
    const phoneKeys = ['phone', 'driverPhone', 'reporterPhone'];
    const normalizePhone = (raw) => {
      if (raw == null) return '';
      let s = String(raw).trim();
      s = s.replace(/[\s-]/g, '');
      if (s === '') return '';
      if (s.startsWith('+')) return s;
      if (s.startsWith('0')) return '+251' + s.slice(1);
      if (/^9\d{8,}$/.test(s)) return '+251' + s;
      if (/^\d{9}$/.test(s)) return '+251' + s;
      return s;
    };

    const newValue = phoneKeys.includes(field) ? normalizePhone(value) : value;

    setFormData(prev => ({ ...prev, [field]: newValue }));

    // phone-specific quick validation: local first digit must be 7 or 9 and be 9 digits
    if (phoneKeys.includes(field)) {
      const local = String(newValue || '').replace(/^\+251/, '').replace(/^0/, '');
      if (local) {
        if (!/^[79]/.test(local)) {
          setFieldValidation(prev => ({
            ...prev,
            [field]: { isValid: false, message: 'Local number must start with 7 or 9', touched: true }
          }));
        } else if (!/^\d{9}$/.test(local)) {
          setFieldValidation(prev => ({
            ...prev,
            [field]: { isValid: false, message: 'Local number must be exactly 9 digits', touched: true }
          }));
        } else {
          const error = validateField(field, newValue);
          setFieldValidation(prev => ({
            ...prev,
            [field]: { isValid: !error, message: error, touched: true }
          }));
        }
      } else {
        const error = validateField(field, newValue);
        setFieldValidation(prev => ({
          ...prev,
          [field]: { isValid: !error, message: error, touched: true }
        }));
      }
    } else {
      const error = validateField(field, newValue);
      setFieldValidation(prev => ({
        ...prev,
        [field]: { isValid: !error, message: error, touched: true }
      }));
    }

    if (field === 'accidentDate' && value) {
      const deadlineInfo = getReportingDeadlineInfo(value);
      setDateValidation(deadlineInfo);
    }

    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };
  const handleFileUpload = (field, files) => {
    const fileArray = Array.from(files);
    const validFiles = [];
    const errors = [];

    fileArray.forEach(file => {

      if (field === 'photos' && !file.type.startsWith('image/')) {
        errors.push(`${file.name} is not a valid image file`);
        return;
      }
      if (field === 'documents' && !file.type.match(/(image|application\/pdf)/)) {
        errors.push(`${file.name} must be an image or PDF file`);
        return;
      }
      if (field === 'videos' && !file.type.startsWith('video/')) {
        errors.push(`${file.name} is not a valid video file`);
        return;
      }
      let maxSize;
      if (field === 'photos') {
        maxSize = 5 * 1024 * 1024;
      } else if (field === 'documents') {
        maxSize = 10 * 1024 * 1024;
      } else if (field === 'videos') {
        maxSize = 50 * 1024 * 1024;
      }
      
      if (file.size > maxSize) {
        errors.push(`${file.name} is too large (max ${maxSize / (1024 * 1024)}MB)`);
        return;
      }

      validFiles.push(file);
    });

    if (errors.length > 0) {
      setFieldValidation(prev => ({
        ...prev,
        [field]: {
          isValid: false,
          message: errors.join(', '),
          touched: true
        }
      }));
    } else {
      const maxFiles = field === 'videos' ? 3 : 5;
      setFormData(prev => ({
        ...prev,
        [field]: [...prev[field], ...validFiles].slice(0, maxFiles)
      }));
      setFieldValidation(prev => ({
        ...prev,
        [field]: {
          isValid: true,
          message: null,
          touched: true
        }
      }));
    }
  };
  const removeFile = (field, index) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };
  const validateStep = (step) => {
    const errors = {};
    let isValid = true;
    
    // Define which fields are required for each step
    const stepFields = {
      1: [], // Personal info - all optional now
      2: [], // Vehicle info - all optional now  
      3: ['accidentDate', 'accidentTime', 'location', 'description'], // Only core fields required
      4: [] // Evidence - optional
    };
    
    const fieldsToValidate = stepFields[step] || [];
    
    // Validate required fields for this step
    fieldsToValidate.forEach(fieldName => {
      const value = formData[fieldName];
      const error = validateField(fieldName, value);
      
      if (error) {
        errors[fieldName] = error;
        isValid = false;
      }
    });
    
    // Also validate any filled optional fields for better UX
    Object.keys(formData).forEach(fieldName => {
      const value = formData[fieldName];
      if (value && value.toString().trim() !== '' && !fieldsToValidate.includes(fieldName)) {
        const error = validateField(fieldName, value);
        if (error) {
          errors[fieldName] = error;
          isValid = false;
        }
      }
    });
    
    setValidationErrors(errors);
    return isValid;
  };
  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
      setError('');
    } else {
      setError('Please fix the validation errors before proceeding.');
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
    setError('');
  };
  const handleSubmit = async () => {
    // Validate only the core required fields
    const coreErrors = {};
    const coreFields = ['accidentDate', 'accidentTime', 'location', 'description'];
    
    coreFields.forEach(fieldName => {
      const value = formData[fieldName];
      const error = validateField(fieldName, value);
      if (error) {
        coreErrors[fieldName] = error;
      }
    });
    
    if (Object.keys(coreErrors).length > 0) {
      setValidationErrors(coreErrors);
      setError('Please fill in all required fields.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const submitData = new FormData();

      // Create minimal report data with only filled fields
      const reportData = {
        // Core required fields
        accidentDate: formData.accidentDate,
        accidentTime: formData.accidentTime,
        location: formData.location,
        description: formData.description,
        
        // Optional fields - only include if filled
        ...(formData.fullName && { fullName: formData.fullName }),
        ...(formData.phone && { phone: formData.phone }),
        ...(formData.email && { email: formData.email }),
        ...(formData.driverName && { driverName: formData.driverName }),
        ...(formData.driverLicense && { driverLicense: formData.driverLicense }),
        ...(formData.driverAge && { driverAge: parseInt(formData.driverAge) }),
        ...(formData.driverPhone && { driverPhone: formData.driverPhone }),
        ...(formData.policyNumber && { policyNumber: formData.policyNumber }),
        ...(formData.vehicleMake && { vehicleMake: formData.vehicleMake }),
        ...(formData.vehicleModel && { vehicleModel: formData.vehicleModel }),
        ...(formData.vehicleYear && { vehicleYear: parseInt(formData.vehicleYear) }),
        ...(formData.plateNumber && { plateNumber: formData.plateNumber }),
        ...(formData.vehicleSpeed && { vehicleSpeed: parseFloat(formData.vehicleSpeed) }),
        ...(formData.weatherConditions && { weatherConditions: formData.weatherConditions }),
        ...(formData.roadConditions && { roadConditions: formData.roadConditions }),
        ...(formData.trafficSignals && { trafficSignals: formData.trafficSignals }),
        ...(formData.otherVehicleInvolved && { otherVehicleInvolved: formData.otherVehicleInvolved }),
        
        // Other vehicle details if applicable
        ...(formData.otherVehicleInvolved === 'yes' && formData.otherVehicleMake && {
          otherVehicleMake: formData.otherVehicleMake,
          otherVehicleModel: formData.otherVehicleModel,
          otherVehiclePlateNumber: formData.otherVehiclePlateNumber
        })
      };

      submitData.append('reportData', JSON.stringify(reportData));
      
      // Add files if any
      [...formData.photos, ...formData.documents, ...formData.videos].forEach(file => {
        submitData.append('files', file);
      });

      const userObj = JSON.parse(localStorage.getItem('user') || '{}');
      const token = userObj.token || userObj.access_token || localStorage.getItem('token');
      
      console.log('🔍 Submitting accident report...');
      console.log('Core fields:', { 
        accidentDate: formData.accidentDate, 
        accidentTime: formData.accidentTime, 
        location: formData.location?.substring(0, 50) + '...', 
        description: formData.description?.substring(0, 50) + '...' 
      });

      const response = await fetch(`${API_BASE}/claims/accident-report`, {
        method: 'POST',
        body: submitData,
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });

      const result = await response.json();

      if (response.ok) {
        setSuccess('Accident report submitted successfully!');
        setTimeout(() => {
          navigate('/customer/dashboard');
        }, 2000);
      } else {
        throw new Error(result?.message || result?.error || 'Failed to submit report');
      }
    } catch (error) {
      console.error('Submit error:', error);
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        setError('Network error: Please check your internet connection and try again. Make sure the backend server is running on port 5000.');
      } else {
        setError('Error submitting report: ' + error.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  const renderField = (label, field, type = 'text', options = {}) => {
    const validation = fieldValidation[field];
    const hasError = validation?.touched && !validation?.isValid;
    const isValid = validation?.touched && validation?.isValid;

    const phoneFields = ['phone','driverPhone','reporterPhone'];
    const isPhoneField = phoneFields.includes(field) && type === 'tel';

    return (
      <div className={options.className || ''}>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {options.icon && <span className="mr-2">{options.icon}</span>}
          {label}
          {validationRules[field]?.required && <span className="text-red-500 ml-1">*</span>}
        </label>

        <div className="relative">
          {isPhoneField ? (
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-700">+251</span>
              <input
                type="tel"
                value={formData[field] ? String(formData[field]).replace(/^\+251/, '').replace(/^0/, '') : ''}
                onChange={(e) => {
                  const local = String(e.target.value || '').replace(/\D/g, '');
                  const normalized = local === '' ? '' : '+251' + (local.startsWith('0') ? local.slice(1) : local);
                  handleInputChange(field, normalized);
                }}
                className={`flex-1 p-3 border-t border-b border-r border-gray-300 rounded-r-md focus:ring-2 focus:ring-blue-500 pr-10 ${
                  hasError ? 'border-red-500' : isValid ? 'border-green-500' : 'border-gray-300'
                }`}
                {...options.props}
              />
            </div>
          ) : type === 'select' ? (
            <select
              value={formData[field]}
              onChange={(e) => handleInputChange(field, e.target.value)}
              className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 pr-10 ${
                hasError ? 'border-red-500' : isValid ? 'border-green-500' : 'border-gray-300'
              }`}
              {...options.props}
            >
              <option value="">{options.placeholder || `Select ${label.toLowerCase()}`}</option>
              {options.options?.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          ) : type === 'textarea' ? (
            <textarea
              value={formData[field]}
              onChange={(e) => handleInputChange(field, e.target.value)}
              className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 resize-none ${
                hasError ? 'border-red-500' : isValid ? 'border-green-500' : 'border-gray-300'
              }`}
              {...options.props}
            />
          ) : (
            <input
              type={type}
              value={formData[field]}
              onChange={(e) => handleInputChange(field, e.target.value)}
              className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 pr-10 ${
                hasError ? 'border-red-500' : isValid ? 'border-green-500' : 'border-gray-300'
              }`}
              {...options.props}
            />
          )}
          
          {/* Validation icon */}
          {validation?.touched && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              {validation.isValid ? (
                <FaCheck className="text-green-500" />
              ) : (
                <FaTimes className="text-red-500" />
              )}
            </div>
          )}
        </div>
        
        {/* Validation message */}
        {hasError && (
          <p className="text-red-500 text-sm mt-1">{validation.message}</p>
        )}
        
        {/* Character count for text fields */}
        {options.maxLength && (
          <p className="text-xs text-gray-500 mt-1 text-right">
            {formData[field]?.length || 0}/{options.maxLength}
          </p>
        )}
        
        {/* Help text */}
        {options.helpText && (
          <p className="text-xs text-gray-500 mt-1">{options.helpText}</p>
        )}
      </div>
    );
  };
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-lg font-medium text-blue-900 mb-2 flex items-center gap-2">
                <FaUser className="text-blue-600" />
                Personal & Driver Information
              </h3>
              <p className="text-blue-800 text-sm">
                Your contact information and driver details
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {renderField('Full Name', 'fullName', 'text', {
                icon: <FaUser />,
                maxLength: 100,
                props: { placeholder: 'Enter your full name' }
              })}
              {renderField('Phone Number', 'phone', 'tel', {
                icon: <FaPhone />,
                helpText: 'Ethiopian format: +251XXXXXXXXX or 09XXXXXXXX',
                props: { placeholder: 'Enter your phone number' }
              })}
              {renderField('Email Address', 'email', 'email', {
                maxLength: 100,
                props: { placeholder: 'Enter your email address' }
              })}
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">Driver Information</h4>
              <p className="text-gray-600 text-sm mb-4">Details about the person driving at the time of accident</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {renderField('Driver Name', 'driverName', 'text', {
                  props: { placeholder: 'Enter driver\'s full name' }
                })}
                {renderField('Driver License Number', 'driverLicense', 'text', {
                  props: { placeholder: 'Enter license number' }
                })}
                {renderField('Driver Age', 'driverAge', 'number', {
                  props: { placeholder: 'Enter age', min: 18, max: 100 }
                })}
                {renderField('Driver Phone', 'driverPhone', 'tel', {
                  helpText: 'Ethiopian format: +251XXXXXXXXX or 09XXXXXXXX',
                  props: { placeholder: 'Enter driver\'s phone number' }
                })}
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <h3 className="text-lg font-medium text-purple-900 mb-2 flex items-center gap-2">
                <FaCar className="text-purple-600" />
                Vehicle Information
              </h3>
              <p className="text-purple-800 text-sm">
                Details about your vehicle and insurance policy
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderField('Policy Number', 'policyNumber', 'text', {
                className: 'md:col-span-2',
                props: { placeholder: 'Enter your insurance policy number' }
              })}
              {renderField('Vehicle Make', 'vehicleMake', 'text', {
                props: { placeholder: 'e.g., Toyota, Honda, Ford' }
              })}
              {renderField('Vehicle Model', 'vehicleModel', 'text', {
                props: { placeholder: 'e.g., Camry, Civic, Focus' }
              })}
              {renderField('Year of Manufacture', 'vehicleYear', 'number', {
                props: { placeholder: 'e.g., 2020', min: 1900, max: new Date().getFullYear() }
              })}
              {renderField('Plate Number', 'plateNumber', 'text', {
                props: { placeholder: 'Enter vehicle plate number' }
              })}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <h3 className="text-lg font-medium text-orange-900 mb-2 flex items-center gap-2">
                <FaClipboardList className="text-orange-600" />
                Accident Details
              </h3>
              <p className="text-orange-800 text-sm">
                Provide detailed information about the accident
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                {renderField('Accident Date', 'accidentDate', 'date', {
                  icon: <FaCalendarAlt />,
                  props: { 
                    min: getMinReportingDate(), 
                    max: getMaxReportingDate() 
                  }
                })}
                {dateValidation && (
                  <div className={`mt-2 p-3 rounded ${
                    dateValidation.isValid 
                      ? 'bg-green-50 border border-green-200' 
                      : 'bg-red-50 border border-red-200'
                  }`}>
                    <div className="flex items-center gap-2">
                      {dateValidation.isValid ? (
                        <FaCheckCircle className="text-green-600" />
                      ) : (
                        <FaExclamationTriangle className="text-red-600" />
                      )}
                      <p className={`text-sm ${
                        dateValidation.isValid ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {dateValidation.message}
                      </p>
                    </div>
                    {dateValidation.daysRemaining !== null && (
                      <p className="text-xs text-gray-600 mt-1">
                        Days remaining to report: {dateValidation.daysRemaining}
                      </p>
                    )}
                  </div>
                )}
              </div>
              {renderField('Accident Time', 'accidentTime', 'time', {
                helpText: 'Time when the accident occurred (24-hour format)'
              })}
            </div>

            {renderField('Accident Location', 'location', 'text', {
              icon: <FaMapMarkerAlt />,
              maxLength: 200,
              props: { placeholder: 'Enter the exact location where the accident occurred' }
            })}

            {renderField('Description of Accident', 'description', 'textarea', {
              maxLength: 1000,
              props: { 
                placeholder: 'Please describe how the accident happened in detail...',
                rows: 4
              }
            })}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderField('Vehicle Speed (km/h)', 'vehicleSpeed', 'number', {
                props: { placeholder: 'e.g., 60', min: 0, max: 300 }
              })}
              {renderField('Weather Conditions', 'weatherConditions', 'select', {
                options: [
                  { value: 'clear', label: 'Clear' },
                  { value: 'rain', label: 'Rain' },
                  { value: 'snow', label: 'Snow' },
                  { value: 'fog', label: 'Fog' },
                  { value: 'wind', label: 'Windy' },
                  { value: 'storm', label: 'Storm' },
                  { value: 'other', label: 'Other' }
                ]
              })}
              {renderField('Road Conditions', 'roadConditions', 'select', {
                options: [
                  { value: 'dry', label: 'Dry' },
                  { value: 'wet', label: 'Wet' },
                  { value: 'icy', label: 'Icy' },
                  { value: 'snowy', label: 'Snowy' },
                  { value: 'muddy', label: 'Muddy' },
                  { value: 'oily', label: 'Oily' },
                  { value: 'debris', label: 'Debris on Road' }
                ]
              })}
              {renderField('Traffic Signals', 'trafficSignals', 'select', {
                options: [
                  { value: 'working_properly', label: 'Working Properly' },
                  { value: 'not_working', label: 'Not Working' },
                  { value: 'flashing', label: 'Flashing' },
                  { value: 'no_signals', label: 'No Traffic Signals' },
                  { value: 'stop_sign', label: 'Stop Sign Present' },
                  { value: 'yield_sign', label: 'Yield Sign Present' }
                ]
              })}
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-medium text-red-900 mb-2">Other Vehicle Information</h4>
              
              {renderField('Were Other Vehicles Involved?', 'otherVehicleInvolved', 'select', {
                options: [
                  { value: 'yes', label: 'Yes - Other vehicles were involved' },
                  { value: 'no', label: 'No - No other vehicles involved' }
                ]
              })}

              {formData.otherVehicleInvolved === 'yes' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  {renderField('Other Vehicle Make', 'otherVehicleMake', 'text', {
                    props: { placeholder: 'e.g., Toyota, Honda' }
                  })}
                  {renderField('Other Vehicle Model', 'otherVehicleModel', 'text', {
                    props: { placeholder: 'e.g., Camry, Civic' }
                  })}
                  {renderField('Other Vehicle Plate', 'otherVehiclePlateNumber', 'text', {
                    props: { placeholder: 'Enter plate number' }
                  })}
                </div>
              )}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="text-lg font-medium text-green-900 mb-2 flex items-center gap-2">
                <FaUpload className="text-green-600" />
                Evidence Upload
              </h3>
              <p className="text-green-800 text-sm">
                Upload photos, videos, and documents (optional but recommended)
              </p>
            </div>

            {/* Photos Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaCamera className="inline mr-2" />
                Accident Photos (Optional)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                {formData.photos.length > 0 ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {formData.photos.map((photo, index) => (
                        <div key={index} className="relative bg-gray-50 p-3 rounded">
                          <div className="flex items-center gap-2">
                            <FaCamera className="text-green-600" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 truncate">{photo.name}</p>
                              <p className="text-sm text-gray-500">{formatFileSize(photo.size)}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFile('photos', index)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {formData.photos.length < 5 && (
                      <div>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => handleFileUpload('photos', e.target.files)}
                          className="hidden"
                          id="photos-additional"
                        />
                        <label
                          htmlFor="photos-additional"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
                        >
                          <FaCamera />
                          Add More Photos
                        </label>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <FaCamera className="text-4xl text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 mb-2">Upload photos of the accident scene and damage</p>
                    <p className="text-sm text-gray-500 mb-4">JPG, PNG up to 5MB each (max 5 photos)</p>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleFileUpload('photos', e.target.files)}
                      className="hidden"
                      id="photos"
                    />
                    <label
                      htmlFor="photos"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
                    >
                      <FaCamera />
                      Choose Photos
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Documents Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaFileAlt className="inline mr-2" />
                Documents (Optional)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                {formData.documents.length > 0 ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {formData.documents.map((doc, index) => (
                        <div key={index} className="relative bg-gray-50 p-3 rounded">
                          <div className="flex items-center gap-2">
                            <FaFileAlt className="text-blue-600" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 truncate">{doc.name}</p>
                              <p className="text-sm text-gray-500">{formatFileSize(doc.size)}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFile('documents', index)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {formData.documents.length < 5 && (
                      <div>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          multiple
                          onChange={(e) => handleFileUpload('documents', e.target.files)}
                          className="hidden"
                          id="documents-additional"
                        />
                        <label
                          htmlFor="documents-additional"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 cursor-pointer"
                        >
                          <FaFileAlt />
                          Add More Documents
                        </label>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <FaFileAlt className="text-4xl text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 mb-2">Upload police reports, medical records, or other documents</p>
                    <p className="text-sm text-gray-500 mb-4">Images or PDF up to 10MB each (max 5 files)</p>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      multiple
                      onChange={(e) => handleFileUpload('documents', e.target.files)}
                      className="hidden"
                      id="documents"
                    />
                    <label
                      htmlFor="documents"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 cursor-pointer"
                    >
                      <FaFileAlt />
                      Choose Documents
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Videos Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaVideo className="inline mr-2" />
                Accident Videos (Optional)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-purple-400 transition-colors">
                {formData.videos.length > 0 ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {formData.videos.map((video, index) => (
                        <div key={index} className="relative bg-gray-50 p-3 rounded">
                          <div className="flex items-center gap-2">
                            <FaVideo className="text-purple-600" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 truncate">{video.name}</p>
                              <p className="text-sm text-gray-500">{formatFileSize(video.size)}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFile('videos', index)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {formData.videos.length < 3 && (
                      <div>
                        <input
                          type="file"
                          accept="video/*"
                          multiple
                          onChange={(e) => handleFileUpload('videos', e.target.files)}
                          className="hidden"
                          id="videos-additional"
                        />
                        <label
                          htmlFor="videos-additional"
                          className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 cursor-pointer"
                        >
                          <FaVideo />
                          Add More Videos
                        </label>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <FaVideo className="text-4xl text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 mb-2">Upload videos of the accident scene and damage</p>
                    <p className="text-sm text-gray-500 mb-4">MP4, MOV, AVI up to 50MB each (max 3 videos)</p>
                    <input
                      type="file"
                      accept="video/*"
                      multiple
                      onChange={(e) => handleFileUpload('videos', e.target.files)}
                      className="hidden"
                      id="videos"
                    />
                    <label
                      htmlFor="videos"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 cursor-pointer"
                    >
                      <FaVideo />
                      Choose Videos
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded p-4">
              <h4 className="font-medium text-blue-900 mb-2">📋 Upload Guidelines</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• All uploads are optional but help speed up claim processing</li>
                <li>• Take clear photos showing damage from multiple angles</li>
                <li>• Include photos of license plates and accident scene</li>
                <li>• Record videos showing the accident scene from different angles</li>
                <li>• Upload police reports, medical records, or repair estimates</li>
                <li>• Ensure all documents are clearly readable and videos are clear</li>
              </ul>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Report Accident</h1>
              <p className="text-gray-600 mt-1">Submit your accident report for insurance claim processing</p>
            </div>
            <button
              onClick={() => navigate('/customer/dashboard')}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              <FaArrowLeft />
              Back to Dashboard
            </button>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  currentStep >= step.id 
                    ? 'bg-blue-600 border-blue-600 text-white' 
                    : 'border-gray-300 text-gray-500'
                }`}>
                  {currentStep > step.id ? <FaCheck /> : step.icon}
                </div>
                <div className="ml-3 hidden md:block">
                  <p className={`text-sm font-medium ${
                    currentStep >= step.id ? 'text-blue-600' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </p>
                  <p className="text-xs text-gray-500">{step.description}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-12 h-0.5 ml-4 ${
                    currentStep > step.id ? 'bg-blue-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          {renderStepContent()}
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2">
              <FaTimesCircle className="text-red-600" />
              <p className="text-red-800">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2">
              <FaCheckCircle className="text-green-600" />
              <p className="text-green-800">{success}</p>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex justify-between">
            <button
              onClick={prevStep}
              disabled={currentStep === 1}
              className="flex items-center gap-2 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FaArrowLeft />
              Previous
            </button>

            {currentStep < steps.length ? (
              <button
                onClick={nextStep}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Next
                <FaArrowRight />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <FaSpinner className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <FaCheck />
                    Submit Report
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportAccident;
