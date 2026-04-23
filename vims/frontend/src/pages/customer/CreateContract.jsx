import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCar, 
  FaUser, 
  FaShieldAlt,
  FaCheckCircle,
  FaInfoCircle,
  FaUpload,
  FaFileAlt
} from 'react-icons/fa';
import api from '../../api';

// Helper function to generate year options
const generateYearOptions = (startYear = 1990, endYear = new Date().getFullYear() + 1, reverse = true) => {
  const years = [];
  for (let year = startYear; year <= endYear; year++) {
    years.push(year);
  }
  return reverse ? years.reverse() : years;
};

const CreateContract = ({ user }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [checkingUniqueness, setCheckingUniqueness] = useState({});
  const [uniquenessTimeouts, setUniquenessTimeouts] = useState({});
  const navigate = useNavigate();
  const [formData, setFormData] = useState({

    owner: {
      fullName: '',
      phone: '',
      email: '',
      address: '',
      licenseNumber: ''
    },
    documents: {
      purchaseReceipt: null,
      ownershipCertificate: null
    },
    vehicle: {
      make: '',
      model: '',
      year: '',
      manufacturerYear: '',
      purchaseYear: '',
      plateNumber: '',
      vin: '',
      color: '',
      engineNumber: '',
      bodyType: 'sedan',
      horsePower: '',
      vehiclePhoto: null
    },
    coverage: {
      type: 'comprehensive',
      duration: 'annually',
      label: 'standard',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
      // estimatedValue removed per request
    },

  });

  useEffect(() => {

    if (user) {
      console.log('User data for auto-fill:', user);
      setFormData(prev => ({
        ...prev,
        owner: {
          ...prev.owner,
          fullName: user.fullName || user.name || '',
          email: user.email || '',
          phone: user.phone || user.phoneNumber || user.mobile || ''
        }
      }));
    }
  }, [user]);
  const checkUniqueness = async (field, value) => {
    if (!value?.trim()) return;
    
    setCheckingUniqueness(prev => ({ ...prev, [field]: true }));
    
    try {
      const response = await api.post('/customers/contracts/check-uniqueness', {
        field,
        value: value.trim().toUpperCase()
      });
      
      const newErrors = { ...errors };
      
      if (!response.data.isUnique) {
        if (field === 'plateNumber') {
          newErrors.plateNumber = 'This plate number is already registered in our system';
        }
      } else {
        delete newErrors[field];
      }
      
      setErrors(newErrors);
    } catch (error) {
      console.error('Failed to check uniqueness:', error);

    } finally {
      setCheckingUniqueness(prev => ({ ...prev, [field]: false }));
    }
  };
  const validateStep = (step) => {
    const newErrors = {};
    
    switch (step) {
      case 1:
        if (!formData.owner.fullName?.trim()) {
          newErrors.fullName = 'Full name is required';
        } else if (formData.owner.fullName.length < 2) {
          newErrors.fullName = 'Full name must be at least 2 characters';
        }

        if (!formData.owner.phone?.trim()) {
          newErrors.phone = 'Phone number is required';
        } else if (!/^(?:09\d{8}|\+251[79]\d{8})$/.test(formData.owner.phone.replace(/\s/g, ''))) {
          newErrors.phone = 'Please enter a valid Ethiopian phone number starting with 09 or +251';
        }

        if (!formData.owner.email?.trim()) {
          newErrors.email = 'Email address is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.owner.email)) {
          newErrors.email = 'Please enter a valid email address';
        }

        if (!formData.owner.address?.trim()) {
          newErrors.address = 'Address is required';
        }
        
        // Validate owner documentation
        if (!formData.documents.purchaseReceipt) {
          newErrors.purchaseReceipt = 'Purchase receipt is required';
        }
        
        if (!formData.documents.ownershipCertificate) {
          newErrors.ownershipCertificate = 'Ownership certificate is required';
        }
        break;
        
      case 2:
        if (!formData.vehicle.make?.trim()) {
          newErrors.make = 'Vehicle make is required';
        }

        if (!formData.vehicle.model?.trim()) {
          newErrors.model = 'Vehicle model is required';
        }

        // Accept either `year` or `manufacturerYear` (some UIs use manufacturerYear)
        const vehicleYearValue = formData.vehicle.year || formData.vehicle.manufacturerYear;
        if (!vehicleYearValue) {
          newErrors.year = 'Vehicle year is required';
        } else if (vehicleYearValue < 1990 || vehicleYearValue > new Date().getFullYear() + 1) {
          newErrors.year = 'Please enter a valid vehicle year';
        }

        if (formData.vehicle.manufacturerYear) {
          const year = Number(formData.vehicle.manufacturerYear);
          const currentYear = new Date().getFullYear();
          
          if (isNaN(year)) {
            newErrors.manufacturerYear = 'Please enter a valid year';
          } else if (year > currentYear) {
            newErrors.manufacturerYear = `Manufacturer year cannot be in the future (current year: ${currentYear})`;
          }
        }

        if (formData.vehicle.purchaseYear) {
          const year = Number(formData.vehicle.purchaseYear);
          const currentYear = new Date().getFullYear();
          
          if (isNaN(year)) {
            newErrors.purchaseYear = 'Please enter a valid year';
          } else if (year > currentYear) {
            newErrors.purchaseYear = `Purchase year cannot be in the future (current year: ${currentYear})`;
          }
        }

        // Professional cross-field validation: manufacturerYear should not be after purchaseYear
        if (formData.vehicle.manufacturerYear && formData.vehicle.purchaseYear) {
          const manufacturerYear = Number(formData.vehicle.manufacturerYear);
          const purchaseYear = Number(formData.vehicle.purchaseYear);
          
          if (!isNaN(manufacturerYear) && !isNaN(purchaseYear) && manufacturerYear > purchaseYear) {
            newErrors.manufacturerYear = `Manufacturer year (${manufacturerYear}) cannot be after purchase year (${purchaseYear}). A vehicle cannot be purchased before it was manufactured.`;
            newErrors.purchaseYear = `Purchase year (${purchaseYear}) cannot be before manufacturer year (${manufacturerYear}). Please verify the years.`;
          }
        }

        if (!formData.vehicle.plateNumber?.trim()) {
          newErrors.plateNumber = 'Plate number is required';
        }

        if (!formData.vehicle.vin?.trim()) {
          newErrors.vin = 'VIN is required';
        } else if (formData.vehicle.vin.length < 10) {
          newErrors.vin = 'VIN must be at least 10 characters';
        }
        break;
        
      case 3:
        console.log('=== STEP 3 VALIDATION DETAILS ===');
        console.log('Checking duration:', formData.coverage?.duration);
        // coverage.label removed from UI; value kept as default if needed
        console.log('Checking startDate:', formData.coverage?.startDate);
        console.log('Checking endDate:', formData.coverage?.endDate);
        console.log('Checking estimatedValue:', formData.coverage?.estimatedValue);
        
        if (!formData.coverage?.duration) {
          newErrors.duration = 'Contract duration is required';
          console.log('❌ Duration validation failed');
        }

        // coverage.label validation removed (field not shown to user)

        if (!formData.coverage?.startDate) {
          newErrors.startDate = 'Coverage start date is required';
          console.log('❌ Start date validation failed');
        }

        if (!formData.coverage?.endDate) {
          newErrors.endDate = 'Coverage end date is required';
          console.log('❌ End date validation failed');
        } else if (formData.coverage?.startDate && new Date(formData.coverage.endDate) <= new Date(formData.coverage.startDate)) {
          newErrors.endDate = 'End date must be after start date';
          console.log('❌ End date must be after start date');
        }

        // estimatedValue validation removed per request
        
        console.log('Step 3 validation errors:', newErrors);
        break;
    }
    
    setErrors(newErrors);
    const isValid = Object.keys(newErrors).length === 0;
    console.log(`Step ${step} validation result:`, isValid ? '✅ PASSED' : '❌ FAILED');
    if (!isValid) {
      console.log(`Step ${step} errors:`, newErrors);
    }
    return isValid;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 3));
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };
  const validateField = (section, field, value) => {
    const newErrors = { ...errors };
    delete newErrors[field];
    if (section === 'owner') {
      switch (field) {
        case 'fullName':
          if (!value?.trim()) {
            newErrors.fullName = 'Full name is required';
          } else if (value.length < 2) {
            newErrors.fullName = 'Full name must be at least 2 characters';
          }
          break;
          
        case 'phone':
          if (!value?.trim()) {
            newErrors.phone = 'Phone number is required';
          } else if (!/^(?:09\d{8}|\+251[79]\d{8})$/.test(value.replace(/\s/g, ''))) {
            newErrors.phone = 'Please enter a valid Ethiopian phone number starting with 09 or +251';
          }
          break;
          
        case 'email':
          if (!value?.trim()) {
            newErrors.email = 'Email address is required';
          } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            newErrors.email = 'Please enter a valid email address';
          }
          break;
          
        case 'address':
          if (!value?.trim()) {
            newErrors.address = 'Address is required';
          }
          break;
      }
    } else if (section === 'vehicle') {
      switch (field) {
        case 'make':
          if (!value?.trim()) {
            newErrors.make = 'Vehicle make is required';
          }
          break;
          
        case 'model':
          if (!value?.trim()) {
            newErrors.model = 'Vehicle model is required';
          }
          break;
          
        case 'year':
          if (!value) {
            newErrors.year = 'Vehicle year is required';
          } else if (value < 1990 || value > new Date().getFullYear() + 1) {
            newErrors.year = 'Please enter a valid vehicle year (1990-' + (new Date().getFullYear() + 1) + ')';
          }
          break;
          
        case 'manufacturerYear':
          if (value) {
            const year = Number(value);
            const currentYear = new Date().getFullYear();
            
            if (isNaN(year)) {
              newErrors.manufacturerYear = 'Please enter a valid year';
            } else if (year > currentYear) {
              newErrors.manufacturerYear = `Manufacturer year cannot be in the future (current year: ${currentYear})`;
            }
            
            // Cross-validation: Check against purchase year
            if (formData.vehicle.purchaseYear) {
              const purchaseYear = Number(formData.vehicle.purchaseYear);
              if (!isNaN(purchaseYear) && year > purchaseYear) {
                newErrors.manufacturerYear = `Manufacturer year (${year}) cannot be after purchase year (${purchaseYear})`;
              }
            }
          }
          break;
          
        case 'purchaseYear':
          if (value) {
            const year = Number(value);
            const currentYear = new Date().getFullYear();
            
            if (isNaN(year)) {
              newErrors.purchaseYear = 'Please enter a valid year';
            } else if (year > currentYear) {
              newErrors.purchaseYear = `Purchase year cannot be in the future (current year: ${currentYear})`;
            }
            
            // Cross-validation: Check against manufacturer year
            if (formData.vehicle.manufacturerYear) {
              const manufacturerYear = Number(formData.vehicle.manufacturerYear);
              if (!isNaN(manufacturerYear) && year < manufacturerYear) {
                newErrors.purchaseYear = `Purchase year (${year}) cannot be before manufacturer year (${manufacturerYear})`;
              }
            }
          }
          break;
          
        case 'plateNumber':
          if (!value?.trim()) {
            newErrors.plateNumber = 'Plate number is required';
          } else {

            if (uniquenessTimeouts.plateNumber) {
              clearTimeout(uniquenessTimeouts.plateNumber);
            }

            const timeoutId = setTimeout(() => checkUniqueness('plateNumber', value), 800);
            setUniquenessTimeouts(prev => ({ ...prev, plateNumber: timeoutId }));
          }
          break;
          
        case 'vin':
          if (!value?.trim()) {
            newErrors.vin = 'VIN is required';
          } else if (value.length !== 17) {
            newErrors.vin = 'VIN must be exactly 17 characters (currently ' + value.length + ')';
          }
          break;
          
        
          
        case 'engineNumber':
          if (value?.trim() && value.length < 3) {
            newErrors.engineNumber = 'Engine number must be at least 3 characters';
          }
          break;
          
        case 'horsePower':
          if (value && (value < 50 || value > 1000)) {
            newErrors.horsePower = 'Horse power must be between 50 and 1000 HP';
          }
          break;
      }
    } else if (section === 'coverage') {
      switch (field) {
        case 'duration':
          if (!value) {
            newErrors.duration = 'Contract duration is required';
          }
          break;
          
        // 'label' validation removed because the field is not editable in the form
          
        case 'startDate':
          if (!value) {
            newErrors.startDate = 'Coverage start date is required';
          }
          break;
          
        case 'endDate':
          if (!value) {
            newErrors.endDate = 'Coverage end date is required';
          } else if (formData.coverage.startDate && new Date(value) <= new Date(formData.coverage.startDate)) {
            newErrors.endDate = 'End date must be after start date';
          }
          break;
          
        // estimatedValue removed from coverage fields
      }
    }
    
    setErrors(newErrors);
  };

  const updateFormData = (section, field, value) => {
    setFormData(prev => {

      if (!prev[section]) {
        prev[section] = {};
      }
      
      const newFormData = {
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value
        }
      };
      
      return newFormData;
    });
    validateField(section, field, value);
  };

  const handleSubmit = async () => {
    console.log('=== SUBMIT ATTEMPT ===');
    console.log('Current step:', currentStep);
    console.log('Form data at submit:', formData);
    console.log('=== STEP 3 VALIDATION DEBUG ===');
    console.log('Coverage data:', formData.coverage);
    console.log('Duration:', formData.coverage?.duration);
    console.log('Label:', formData.coverage?.label);
    console.log('Start date:', formData.coverage?.startDate);
    console.log('End date:', formData.coverage?.endDate);
    console.log('Estimated value:', formData.coverage?.estimatedValue);
    const validationResult = validateStep(3);
    console.log('Step 3 validation result:', validationResult);
    console.log('Current errors:', errors);
    
    if (!validationResult) {
      console.log('❌ Step 3 validation failed - stopping submission');
      console.log('Validation errors:', errors);
      const missingFields = [];
      if (!formData.coverage?.duration) missingFields.push('Contract Duration');
      if (!formData.coverage?.label) missingFields.push('Coverage Label');
      if (!formData.coverage?.startDate) missingFields.push('Start Date');
      if (!formData.coverage?.endDate) missingFields.push('End Date');
      
      if (missingFields.length > 0) {
        alert(`Please fill out the following required fields in Step 3:\n\n• ${missingFields.join('\n• ')}\n\nThen try submitting again.`);
      } else {
        alert('Please check all fields in Step 3 and ensure they are properly filled out.');
      }
      return;
    }
    console.log('=== AUTHENTICATION DEBUG ===');
    console.log('User object:', user);
    console.log('Auth token exists:', !!localStorage.getItem('token'));
    console.log('=== COMPREHENSIVE FORM STATE DEBUG ===');
    console.log('Owner data:', formData.owner);
    console.log('Vehicle data:', formData.vehicle);
    console.log('Coverage data:', formData.coverage);
    console.log('Documents data:', formData.documents);
    console.log('=== INDIVIDUAL VEHICLE FIELD CHECK ===');
    console.log('make:', formData.vehicle?.make, '(type:', typeof formData.vehicle?.make, ')');
    console.log('model:', formData.vehicle?.model, '(type:', typeof formData.vehicle?.model, ')');
    console.log('year:', formData.vehicle?.year, '(type:', typeof formData.vehicle?.year, ')');
    console.log('plateNumber:', formData.vehicle?.plateNumber, '(type:', typeof formData.vehicle?.plateNumber, ')');
    console.log('vin:', formData.vehicle?.vin, '(type:', typeof formData.vehicle?.vin, ')');
    console.log('=== VEHICLE OBJECT STRUCTURE CHECK ===');
    console.log('formData.vehicle exists?', !!formData.vehicle);
    console.log('formData.vehicle is object?', typeof formData.vehicle === 'object');
    console.log('formData.vehicle is array?', Array.isArray(formData.vehicle));
    console.log('formData.vehicle keys:', formData.vehicle ? Object.keys(formData.vehicle) : 'null');
    console.log('formData.vehicle entries:', formData.vehicle ? Object.entries(formData.vehicle) : 'null');
    
    if (!validateStep(3)) {
      console.log('❌ Step 3 validation failed');
      return;
    }
    
    setLoading(true);
    try {

      console.log('=== API CONFIGURATION DEBUG ===');
      console.log('API Base URL:', api.defaults.baseURL);
      console.log('Request headers:', api.defaults.headers);
      console.log('Auth token from localStorage:', localStorage.getItem('token'));
      console.log('UserInfo from localStorage:', localStorage.getItem('userInfo'));
      if (!user) {
        throw new Error('User not authenticated. Please log in and try again.');
      }
      // Quick network check
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('You appear to be offline. Please check your internet connection.');
      }
      if (!api.defaults || !api.defaults.baseURL) {
        throw new Error('API base URL is not configured. Please check your frontend API configuration.');
      }
      
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication token missing. Please log in again.');
      }
      console.log('=== ATTEMPTING DIRECT SUBMISSION ===');
      console.log('Skipping health check, attempting direct contract submission...');

      console.log('=== FORM DATA STRUCTURE VERIFICATION ===');
      const cleanFormData = {
        owner: { ...formData.owner },
        vehicle: { ...formData.vehicle },
        coverage: { ...formData.coverage },
        documents: { ...formData.documents }
      };
      
      console.log('Clean form data:', cleanFormData);
      if (!cleanFormData.vehicle || typeof cleanFormData.vehicle !== 'object') {
        console.error('❌ Vehicle data is not properly structured');
        console.error('cleanFormData.vehicle:', cleanFormData.vehicle);
        throw new Error('Vehicle data is not properly structured');
      }
      const cleanVehicleData = {};
      Object.keys(cleanFormData.vehicle).forEach(key => {
        const value = cleanFormData.vehicle[key];
        if (value !== undefined && value !== null) {
          cleanVehicleData[key] = value.toString().trim();
        }
      });
      
      console.log('Clean vehicle data:', cleanVehicleData);
      const contractData = {
        vehicleDetails: cleanVehicleData,
        coverageDetails: cleanFormData.coverage || {},
        ownerDetails: cleanFormData.owner || {},
        policyType: cleanFormData.coverage?.type || 'comprehensive',
        vehicleValueConfirmation: {
          customerEstimate: parseFloat(cleanFormData.coverage?.estimatedValue) || 0,
          status: 'pending_staff_review'
        },
        additionalCoverage: [],
        terms: {}
      };
      console.log('=== FRONTEND CONTRACT SUBMISSION DEBUG ===');
      console.log('Full formData:', formData);
      console.log('formData.vehicle:', formData.vehicle);
      console.log('contractData.vehicleDetails:', contractData.vehicleDetails);
      console.log('vehicleDetails JSON:', JSON.stringify(contractData.vehicleDetails));
      console.log('vehicleDetails is object?', typeof contractData.vehicleDetails === 'object');
      console.log('vehicleDetails is array?', Array.isArray(contractData.vehicleDetails));
      console.log('vehicleDetails keys:', Object.keys(contractData.vehicleDetails || {}));
      console.log('vehicleDetails values:', Object.values(contractData.vehicleDetails || {}));
      const vehicleKeys = Object.keys(formData.vehicle || {});
      const vehicleValues = Object.values(formData.vehicle || {}).filter(val => val !== undefined && val !== null && val.toString().trim() !== '');
      
      console.log('=== VEHICLE FORM VALIDATION ===');
      console.log('Vehicle keys:', vehicleKeys);
      console.log('Vehicle values (non-empty):', vehicleValues);
      console.log('Vehicle make:', formData.vehicle?.make);
      console.log('Vehicle model:', formData.vehicle?.model);
      console.log('=== COMPREHENSIVE FORM DATA VALIDATION ===');
      if (!formData) {
        console.error('❌ formData is null or undefined');
        alert('Form data is missing. Please refresh the page and try again.');
        return;
      }
      
      if (!formData.vehicle) {
        console.error('❌ formData.vehicle is null or undefined');
        console.error('Available formData keys:', Object.keys(formData));
        alert('Vehicle section is missing from form data. Please refresh and try again.');
        return;
      }
      if (!contractData.vehicleDetails || typeof contractData.vehicleDetails !== 'object' || Array.isArray(contractData.vehicleDetails)) {
        console.error('❌ Frontend: vehicleDetails is not a proper object');
        console.error('contractData.vehicleDetails:', contractData.vehicleDetails);
        console.error('Type:', typeof contractData.vehicleDetails);
        console.error('Is Array:', Array.isArray(contractData.vehicleDetails));
        alert('Vehicle details are not properly formatted. Please refresh and try again.');
        return;
      }
      const vehicleEntries = Object.entries(contractData.vehicleDetails);
      const nonEmptyVehicleEntries = vehicleEntries.filter(([key, value]) => value && value.toString().trim() !== '');
      
      console.log('Vehicle entries:', vehicleEntries);
      console.log('Non-empty vehicle entries:', nonEmptyVehicleEntries);
      
      if (nonEmptyVehicleEntries.length === 0) {
        console.error('❌ Vehicle details object exists but is completely empty');
        alert('Please fill out the vehicle information in Step 2 before submitting.');
        setCurrentStep(2);
        return;
      }
      if (vehicleValues.length === 0) {
        console.error('❌ Vehicle form is completely empty');
        console.error('Vehicle keys available:', vehicleKeys);
        console.error('Vehicle values (all):', Object.values(formData.vehicle || {}));
        alert('Please fill out the vehicle information in Step 2 before submitting.');
        setCurrentStep(2);
        return;
      }
      if (!contractData.vehicleDetails.make || !contractData.vehicleDetails.model) {
        console.error('❌ Missing required vehicle fields');
        console.error('Make:', contractData.vehicleDetails.make);
        console.error('Model:', contractData.vehicleDetails.model);
        console.error('Full vehicleDetails:', contractData.vehicleDetails);
        alert('Please fill in vehicle make and model in Step 2');
        setCurrentStep(2);
        return;
      }

      console.log('✅ Vehicle validation passed');
      console.log('Vehicle make:', contractData.vehicleDetails.make);
      console.log('Vehicle model:', contractData.vehicleDetails.model);
      if (formData.documents.purchaseReceipt || formData.documents.ownershipCertificate || formData.vehicle.vehiclePhoto) {
        const formDataToSend = new FormData();
        console.log('=== FORMDATA PREPARATION DEBUG ===');
        console.log('Adding policyType:', contractData.policyType);
        console.log('Adding vehicleDetails JSON:', JSON.stringify(contractData.vehicleDetails));
        console.log('Adding coverageDetails JSON:', JSON.stringify(contractData.coverageDetails));
        console.log('Adding ownerDetails JSON:', JSON.stringify(contractData.ownerDetails));
        
        formDataToSend.append('policyType', contractData.policyType);
        formDataToSend.append('vehicleDetails', JSON.stringify(contractData.vehicleDetails));
        formDataToSend.append('coverageDetails', JSON.stringify(contractData.coverageDetails));
        formDataToSend.append('ownerDetails', JSON.stringify(contractData.ownerDetails));
        formDataToSend.append('additionalCoverage', JSON.stringify(contractData.additionalCoverage));
        formDataToSend.append('terms', JSON.stringify(contractData.terms));
        formDataToSend.append('vehicleValueConfirmation', JSON.stringify(contractData.vehicleValueConfirmation));
        
        console.log('=== FORMDATA ENTRIES DEBUG ===');
        for (let [key, value] of formDataToSend.entries()) {
          console.log(`FormData ${key}:`, value);
        }
        if (formData.documents.purchaseReceipt) {
          formDataToSend.append('purchaseReceipt', formData.documents.purchaseReceipt);
        }
        if (formData.documents.ownershipCertificate) {
          formDataToSend.append('ownershipCertificate', formData.documents.ownershipCertificate);
        }
        
        if (formData.vehicle.vehiclePhoto) {
          formDataToSend.append('vehiclePhoto', formData.vehicle.vehiclePhoto);
        }

        const response = await api.post('/customers/contracts/apply', formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (response.data.success) {
          alert('Contract application submitted successfully! You will be notified once it\'s reviewed.');
          navigate('/customer/contracts');
        }
      } else {

        console.log('=== JSON SUBMISSION DEBUG ===');
        console.log('Sending contractData as JSON:', contractData);
        console.log('JSON.stringify(contractData):', JSON.stringify(contractData));
        
        const response = await api.post('/customers/contracts/apply', contractData, {
          headers: { 'Content-Type': 'application/json' }
        });

        if (response.data.success) {
          alert('Contract application submitted successfully! You will be notified once it\'s reviewed.');
          navigate('/customer/contracts');
        }
      }
    } catch (error) {
      console.error('Contract submission error (full):', error);
      console.error('Axios error response:', error.response);
      console.error('Axios error request:', error.request);
      console.error('Axios error config:', error.config);

      let errorMessage = 'Failed to submit contract application. Please try again.';

      // Prefer server-provided message when present
      if (error.response?.data?.error_msg) {
        errorMessage = error.response.data.error_msg;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = `Submission failed: ${error.message}`;
      }

      // Additional hints for common problems
      if (!error.response) {
        // No response received from server
        if (error.request) {
          errorMessage = 'Network error: No response from server. Check backend is running and accessible.';
        } else {
          errorMessage = `Network error: ${error.message}`;
        }
      } else if (error.response.status === 401) {
        errorMessage = 'Your session has expired. Please log in again and try submitting.';
        setTimeout(() => { window.location.href = '/login'; }, 1500);
      } else if (error.response.status === 400) {
        errorMessage = `Validation error: ${error.response.data?.error_msg || 'Please check your form data and try again.'}`;
      }

      // Show concise message to user and log details to console for debugging
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center">
          <div className={`
            w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
            ${currentStep >= step 
              ? 'bg-blue-600 text-white' 
              : 'bg-gray-200 text-gray-600'
            }
          `}>
            {currentStep > step ? <FaCheckCircle /> : step}
          </div>
          {step < 3 && (
            <div className={`
              w-16 h-1 mx-2
              ${currentStep > step ? 'bg-blue-600' : 'bg-gray-200'}
            `} />
          )}
        </div>
      ))}
    </div>
  );
  const renderStep1 = () => (
    <div className="bg-white rounded border border-gray-200 p-6">
      <div className="flex items-center mb-6">
        <FaUser className="text-blue-600 text-2xl mr-3" />
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Personal Information</h2>
          <p className="text-sm text-gray-600">Please provide your personal details</p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Full Name *
          </label>
          <input
            type="text"
            value={formData.owner.fullName}
            onChange={(e) => updateFormData('owner', 'fullName', e.target.value)}
            className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
              errors.fullName ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter full name"
          />
          {errors.fullName && <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number *
          </label>
          <div className="flex items-center">
            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">+251</span>
            <input
              type="text"
              value={formData.owner.phone ? String(formData.owner.phone).replace(/^\+251/, '').replace(/^0/, '') : ''}
              onChange={(e) => {
                let local = String(e.target.value || '').replace(/\D/g, '');
                if (local.startsWith('0')) local = local.slice(1);
                local = local.slice(0, 9);
                const normalized = local === '' ? '' : '+251' + local;
                updateFormData('owner', 'phone', normalized);
              }}
              maxLength={9}
              className={`flex-1 p-3 border-t border-b border-r border-gray-300 rounded-r-md focus:ring-2 focus:ring-blue-500 ${errors.phone ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="912345678"
            />
          </div>
          <p className="text-xs text-gray-500 mt-1">Format: local 9 digits (starts with 7 or 9). Stored with +251 prefix.</p>
          {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email Address *
          </label>
          <input
            type="email"
            value={formData.owner.email}
            onChange={(e) => updateFormData('owner', 'email', e.target.value)}
            className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
              errors.email ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="example@email.com"
          />
          {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            License Number
          </label>
          <input
            type="text"
            value={formData.owner.licenseNumber}
            onChange={(e) => updateFormData('owner', 'licenseNumber', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
            placeholder="Driver's license number"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Address *
          </label>
          <textarea
            value={formData.owner.address}
            onChange={(e) => updateFormData('owner', 'address', e.target.value)}
            className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
              errors.address ? 'border-red-500' : 'border-gray-300'
            }`}
            rows="3"
            placeholder="Complete address"
          />
          {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address}</p>}
        </div>
      </div>

      {/* Ownership Proof Documents Section */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <div className="flex items-center mb-4">
          <FaUpload className="text-blue-600 text-lg mr-2" />
          <h3 className="text-lg font-semibold text-gray-900">Vehicle Ownership Documents</h3>
        </div>
        <p className="text-sm text-gray-600 mb-4">
          Upload documents that prove you purchased/own the vehicle
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Purchase Receipt */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Purchase Receipt *
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => {
                const file = e.target.files[0];
                setFormData(prev => ({
                  ...prev,
                  documents: { ...prev.documents, purchaseReceipt: file }
                }));
              }}
              className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                errors.purchaseReceipt ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            <p className="text-xs text-gray-500 mt-1">PDF, JPG, PNG (Max 5MB)</p>
            {formData.documents.purchaseReceipt && (
              <div className="mt-2 flex items-center text-sm text-green-600">
                <FaFileAlt className="mr-1" />
                {formData.documents.purchaseReceipt.name}
              </div>
            )}
            {errors.purchaseReceipt && <p className="text-red-500 text-sm mt-1">{errors.purchaseReceipt}</p>}
          </div>

          {/* Ownership Certificate */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ownership Certificate *
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => {
                const file = e.target.files[0];
                setFormData(prev => ({
                  ...prev,
                  documents: { ...prev.documents, ownershipCertificate: file }
                }));
              }}
              className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                errors.ownershipCertificate ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            <p className="text-xs text-gray-500 mt-1">PDF, JPG, PNG (Max 5MB)</p>
            {formData.documents.ownershipCertificate && (
              <div className="mt-2 flex items-center text-sm text-green-600">
                <FaFileAlt className="mr-1" />
                {formData.documents.ownershipCertificate.name}
              </div>
            )}
            {errors.ownershipCertificate && <p className="text-red-500 text-sm mt-1">{errors.ownershipCertificate}</p>}
          </div>

          {/* Sales Invoice removed by request */}
        </div>

        {/* Required Documents note removed per request */}
      </div>
    </div>
  );
  const renderStep2 = () => (
    <div className="bg-white rounded border border-gray-200 p-6">
      <div className="flex items-center mb-6">
        <FaCar className="text-blue-600 text-2xl mr-3" />
        <h2 className="text-2xl font-semibold text-gray-900">Vehicle Information</h2>
      </div>
      
      <div className="space-y-6">
        {/* Basic Vehicle Information */}
        <div>
          <h4 className="text-md font-medium text-gray-900 mb-3">Basic Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Make *
              </label>
              <input
                type="text"
                value={formData.vehicle.make}
                onChange={(e) => updateFormData('vehicle', 'make', e.target.value)}
                className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                  errors.make ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="e.g., Toyota"
              />
              {errors.make && <p className="text-red-500 text-sm mt-1">{errors.make}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Model *
              </label>
              <input
                type="text"
                value={formData.vehicle.model}
                onChange={(e) => updateFormData('vehicle', 'model', e.target.value)}
                className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                  errors.model ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="e.g., Camry"
              />
              {errors.model && <p className="text-red-500 text-sm mt-1">{errors.model}</p>}
            </div>

            {/* Model Year field removed per request */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Manufacturer Year *
              </label>
              <input
                type="date"
                value={formData.vehicle.manufacturerYear ? `${formData.vehicle.manufacturerYear}-01-01` : ''}
                onChange={(e) => {
                  const year = e.target.value ? new Date(e.target.value).getFullYear() : '';
                  updateFormData('vehicle', 'manufacturerYear', year);
                }}
                onBlur={(e) => {
                  const year = e.target.value ? new Date(e.target.value).getFullYear() : '';
                  validateField('vehicle', 'manufacturerYear', year);
                }}
                max={`${new Date().getFullYear()}-12-31`}
                className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                  errors.manufacturerYear ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              <p className="text-xs text-gray-500 mt-1">Select the year vehicle was manufactured (cannot be in the future)</p>
              {errors.manufacturerYear && <p className="text-red-500 text-sm mt-1">{errors.manufacturerYear}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Purchase Year
              </label>
              <input
                type="date"
                value={formData.vehicle.purchaseYear ? `${formData.vehicle.purchaseYear}-01-01` : ''}
                onChange={(e) => {
                  const year = e.target.value ? new Date(e.target.value).getFullYear() : '';
                  updateFormData('vehicle', 'purchaseYear', year);
                }}
                onBlur={(e) => {
                  const year = e.target.value ? new Date(e.target.value).getFullYear() : '';
                  validateField('vehicle', 'purchaseYear', year);
                }}
                max={`${new Date().getFullYear()}-12-31`}
                className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                  errors.purchaseYear ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              <p className="text-xs text-gray-500 mt-1">Select the year you purchased the vehicle (cannot be in the future, Optional)</p>
              {errors.purchaseYear && <p className="text-red-500 text-sm mt-1">{errors.purchaseYear}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Vehicle Age
              </label>
              <input
                type="text"
                value={
                  formData.vehicle.manufacturerYear 
                    ? `${new Date().getFullYear() - parseInt(formData.vehicle.manufacturerYear)} years`
                    : formData.vehicle.year
                    ? `${new Date().getFullYear() - parseInt(formData.vehicle.year)} years`
                    : ''
                }
                readOnly
                className="w-full p-3 border border-gray-300 rounded bg-gray-50 text-gray-600"
                placeholder="Auto-calculated"
              />
              <p className="text-xs text-gray-500 mt-1">Calculated from manufacturer year</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Body Type
              </label>
              <select
                value={formData.vehicle.bodyType}
                onChange={(e) => updateFormData('vehicle', 'bodyType', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
              >
                <option value="sedan">Sedan</option>
                <option value="suv">SUV</option>
                <option value="hatchback">Hatchback</option>
                <option value="coupe">Coupe</option>
                <option value="convertible">Convertible</option>
                <option value="wagon">Wagon</option>
                <option value="pickup">Pickup Truck</option>
                <option value="van">Van</option>
                <option value="minivan">Minivan</option>
                <option value="crossover">Crossover</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Color
              </label>
              <input
                type="text"
                value={formData.vehicle.color}
                onChange={(e) => updateFormData('vehicle', 'color', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., White"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Horse Power (HP)
              </label>
              <input
                type="number"
                value={formData.vehicle.horsePower}
                onChange={(e) => updateFormData('vehicle', 'horsePower', e.target.value)}
                className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                  errors.horsePower ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="e.g., 150"
                min="50"
                max="1000"
              />
              <p className="text-xs text-gray-500 mt-1">Engine power (50-1000 HP)</p>
              {errors.horsePower && <p className="text-red-500 text-sm mt-1">{errors.horsePower}</p>}
            </div>
          </div>
        </div>

        {/* Vehicle Photo Upload */}
        <div>
          <h4 className="text-md font-medium text-gray-900 mb-3">Vehicle Photo</h4>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Vehicle Photo
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                {formData.vehicle.vehiclePhoto ? (
                  <div className="space-y-3">
                    <div className="relative inline-block">
                      <img
                        src={URL.createObjectURL(formData.vehicle.vehiclePhoto)}
                        alt="Vehicle"
                        className="w-32 h-24 object-cover rounded border"
                      />
                      <button
                        type="button"
                        onClick={() => updateFormData('vehicle', 'vehiclePhoto', null)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                      >
                        ×
                      </button>
                    </div>
                    <div className="text-sm text-gray-600">
                      <p className="font-medium">{formData.vehicle.vehiclePhoto.name}</p>
                      <p>{(formData.vehicle.vehiclePhoto.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            alert('File size must be less than 5MB');
                            return;
                          }
                          updateFormData('vehicle', 'vehiclePhoto', file);
                        }
                      }}
                      className="hidden"
                      id="vehicle-photo-replace"
                    />
                    <label
                      htmlFor="vehicle-photo-replace"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer text-sm"
                    >
                      Replace Photo
                    </label>
                  </div>
                ) : (
                  <div>
                    <div className="text-4xl text-gray-400 mb-4">📷</div>
                    <p className="text-gray-600 mb-2">Upload a clear photo of your vehicle</p>
                    <p className="text-sm text-gray-500 mb-4">JPG, PNG up to 5MB</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            alert('File size must be less than 5MB');
                            return;
                          }
                          updateFormData('vehicle', 'vehiclePhoto', file);
                        }
                      }}
                      className="hidden"
                      id="vehicle-photo"
                    />
                    <label
                      htmlFor="vehicle-photo"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 cursor-pointer"
                    >
                      Choose Photo
                    </label>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Upload a clear photo showing the front, side, or overall view of your vehicle. This helps with identification and claim processing.
              </p>
            </div>
          </div>
        </div>

        {/* Identification Numbers */}
        <div>
          <h4 className="text-md font-medium text-gray-900 mb-3">Identification Numbers</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Plate Number *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.vehicle.plateNumber}
                  onChange={(e) => updateFormData('vehicle', 'plateNumber', e.target.value.toUpperCase())}
                  className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                    errors.plateNumber ? 'border-red-500' : 'border-gray-300'
                  } ${checkingUniqueness.plateNumber ? 'pr-10' : ''}`}
                  placeholder="ABC-1234"
                />
                {checkingUniqueness.plateNumber && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">Vehicle plate number</p>
              {errors.plateNumber && <p className="text-red-500 text-sm mt-1">{errors.plateNumber}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                VIN *
              </label>
              <input
                type="text"
                value={formData.vehicle.vin}
                onChange={(e) => updateFormData('vehicle', 'vin', e.target.value.toUpperCase())}
                className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                  errors.vin ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="17-character VIN"
                maxLength="17"
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.vehicle.vin.length}/17 characters
              </p>
              {errors.vin && <p className="text-red-500 text-sm mt-1">{errors.vin}</p>}
            </div>

            

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Engine Number
              </label>
              <input
                type="text"
                value={formData.vehicle.engineNumber}
                onChange={(e) => updateFormData('vehicle', 'engineNumber', e.target.value.toUpperCase())}
                className={`w-full p-3 border rounded focus:ring-2 focus:ring-blue-500 ${
                  errors.engineNumber ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Engine identification number"
              />
              <p className="text-xs text-gray-500 mt-1">Engine serial number (optional)</p>
              {errors.engineNumber && <p className="text-red-500 text-sm mt-1">{errors.engineNumber}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  const renderStep3 = () => (
    <div className="bg-white rounded border border-gray-200 p-4">
      <div className="flex items-center mb-4">
        <FaShieldAlt className="text-blue-600 text-xl mr-3" />
        <h2 className="text-xl font-semibold text-gray-900">Coverage Information</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Coverage Type</label>
          <select
            value={formData.coverage.type}
            onChange={(e) => updateFormData('coverage', 'type', e.target.value)}
            className="w-full p-2 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 text-sm"
            aria-label="Coverage Type"
          >
            <option value="comprehensive">Comprehensive</option>
            <option value="third-party">Third Party</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Contract Duration *</label>
          <select
            value={formData.coverage.duration}
            onChange={(e) => {
              updateFormData('coverage', 'duration', e.target.value);

              if (formData.coverage.startDate) {
                const startDate = new Date(formData.coverage.startDate);
                let endDate = new Date(startDate);

                switch (e.target.value) {
                  case 'annually':
                    endDate.setFullYear(startDate.getFullYear() + 1);
                    break;
                  case 'half-year':
                    endDate.setMonth(startDate.getMonth() + 6);
                    break;
                  case 'quarterly':
                    endDate.setMonth(startDate.getMonth() + 3);
                    break;
                  default:
                    endDate.setFullYear(startDate.getFullYear() + 1);
                }

                updateFormData('coverage', 'endDate', endDate.toISOString().split('T')[0]);
              }
            }}
            className="w-full p-2 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 text-sm"
            aria-label="Contract Duration"
          >
            <option value="annually">Annually (12 months)</option>
            <option value="half-year">Half Year (6 months)</option>
            <option value="quarterly">Quarterly (3 months)</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">Contract renewal period</p>
        </div>

        {/* Coverage Label removed per request */}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 items-end">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Start Date *</label>
          <input
            type="date"
            value={formData.coverage.startDate}
            readOnly
            className={`w-full p-2 border rounded-md bg-gray-50 focus:ring-2 focus:ring-blue-500 ${
              errors.startDate ? 'border-red-500' : 'border-gray-200'
            } text-sm cursor-not-allowed`}
            aria-label="Start Date"
          />
          {errors.startDate && <p className="text-red-500 text-xs mt-1">{errors.startDate}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">End Date *</label>
          <input
            type="date"
            value={formData.coverage.endDate}
            onChange={(e) => updateFormData('coverage', 'endDate', e.target.value)}
            className={`w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 ${
              errors.endDate ? 'border-red-500' : 'border-gray-200'
            } text-sm`}
            min={formData.coverage.startDate}
            aria-label="End Date"
          />
          {errors.endDate && <p className="text-red-500 text-xs mt-1">{errors.endDate}</p>}
        </div>
      </div>

      {/* Coverage options info removed per request */}
    </div>
  );
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Apply for Insurance Contract</h1>
            <p className="text-gray-600">Complete the form below to apply for vehicle insurance coverage</p>
          </div>
        </div>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Step Content */}
        <div className="mb-8">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-6 border-t border-gray-200">
          <button
            onClick={handlePrevious}
            disabled={currentStep === 1}
            className="px-6 py-3 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          <div className="flex space-x-4">
            {currentStep < 3 ? (
              <button
                onClick={handleNext}
                className="px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="px-6 py-3 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 flex items-center"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    <FaCheckCircle className="mr-2" />
                    Submit Application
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

export default CreateContract;
