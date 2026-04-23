import React, { useState, useEffect } from 'react';
import { 
  FaFileContract, 
  FaUser, 
  FaCar, 
  FaShieldAlt,
  FaPlus,
  FaEye,
  FaSearch
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';
import { 
  validateEthiopianPlateNumber, 
  formatPlateNumberInput,
  ETHIOPIAN_REGIONS 
} from '../../utils/plateNumberValidation';

// Helper function to generate year options
const generateYearOptions = (startYear = 1990, endYear = new Date().getFullYear() + 1, reverse = true) => {
  const years = [];
  for (let year = startYear; year <= endYear; year++) {
    years.push(year);
  }
  return reverse ? years.reverse() : years;
};

const DoContract = ({ user }) => {
  const [activeTab, setActiveTab] = useState('customer-contracts');
  const [contracts, setContracts] = useState([]);
  const [customerContracts, setCustomerContracts] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContract, setSelectedContract] = useState(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [premiumForm, setPremiumForm] = useState({
    premiumAmount: '',
    notes: ''
  });
  const [contractForm, setContractForm] = useState({

    ownerDetails: {
      fullName: '',
      phone: '',
      email: '',
      address: '',
      licenseNumber: ''
    },

    vehicleDetails: {
      make: '',
      model: '',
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

    coverageDetails: {
      type: 'comprehensive',
      startDate: '',
      endDate: '',
      premium: ''
    },

    policyId: ''
  });

  const [errors, setErrors] = useState({});
  const [checkingPlateNumber, setCheckingPlateNumber] = useState(false);
  const [isPlateUnique, setIsPlateUnique] = useState(null); // null = unknown, true = unique, false = not unique
  
  // Check plate number uniqueness
  const checkPlateNumberUniqueness = async (plateNumber) => {
    if (!plateNumber || plateNumber.length !== 7) {
      return;
    }

    setCheckingPlateNumber(true);
    try {
      const response = await api.post('/customers/contracts/check-uniqueness', {
        field: 'plateNumber',
        value: plateNumber.toUpperCase()
      });

      if (!response.data.isUnique) {
        setIsPlateUnique(false);
        setErrors(prev => ({
          ...prev,
          plateNumber: `Plate number ${plateNumber} is already registered. Each vehicle must have a unique plate number.`
        }));
      } else {
        setIsPlateUnique(true);
        // Clear plate number error if it was about uniqueness
        setErrors(prev => {
          const newErrors = { ...prev };
          if (newErrors.plateNumber && newErrors.plateNumber.includes('already registered')) {
            delete newErrors.plateNumber;
          }
          return newErrors;
        });
      }
    } catch (error) {
      console.error('Error checking plate number uniqueness:', error);
    } finally {
      setCheckingPlateNumber(false);
    }
  };
  const validateField = (section, field, value) => {
    const newErrors = { ...errors };
    delete newErrors[field];
    if (section === 'ownerDetails') {
      switch (field) {
        case 'fullName':
          if (!value?.trim()) {
            newErrors.fullName = 'Full name is required';
          } else if (value.length < 2) {
            newErrors.fullName = 'Full name must be at least 2 characters';
          } else if (!/^[A-Za-z\s]+$/.test(value)) {
            newErrors.fullName = 'Full name must contain only letters and spaces';
          }
          break;
          
        case 'phone':
          if (!value?.trim()) {
            newErrors.phone = 'Phone number is required';
          } else if (!/^(?:09\d{8}|\+251[79]\d{8})$/.test(value.replace(/\s/g, ''))) {
            newErrors.phone = 'Please enter a valid Ethiopian phone number starting with 09 or +251 (e.g. 0911234567 or +251911234567)';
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
    } else if (section === 'vehicleDetails') {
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
          
        case 'manufacturerYear':
          if (!value) {
            newErrors.manufacturerYear = 'Manufacturer year is required';
          } else {
            const year = Number(value);
            const currentYear = new Date().getFullYear();
            
            if (isNaN(year)) {
              newErrors.manufacturerYear = 'Please enter a valid year';
            } else if (year < 1990) {
              newErrors.manufacturerYear = 'Manufacturer year cannot be before 1990';
            } else if (year > currentYear + 1) {
              newErrors.manufacturerYear = `Manufacturer year cannot be after ${currentYear + 1}`;
            }
            
            // Cross-validation: Check against purchase year
            if (contractForm.vehicleDetails.purchaseYear) {
              const purchaseYear = Number(contractForm.vehicleDetails.purchaseYear);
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
            } else if (year < 1990) {
              newErrors.purchaseYear = 'Purchase year cannot be before 1990';
            } else if (year > currentYear) {
              newErrors.purchaseYear = `Purchase year cannot be after ${currentYear}`;
            }
            
            // Cross-validation: Check against manufacturer year
            if (contractForm.vehicleDetails.manufacturerYear) {
              const manufacturerYear = Number(contractForm.vehicleDetails.manufacturerYear);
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
            const plateValidation = validateEthiopianPlateNumber(value);
            if (!plateValidation.isValid) {
              newErrors.plateNumber = plateValidation.error;
            } else {
              // Check uniqueness after format validation passes
              checkPlateNumberUniqueness(value);
            }
          }
          break;
          
        case 'vin':
          if (!value?.trim()) {
            newErrors.vin = 'VIN is required';
          } else if (value.length !== 17) {
            newErrors.vin = 'VIN must be exactly 17 characters (currently ' + value.length + ')';
          }
          break;
          
        case 'color':
          if (!value?.trim()) {
            newErrors.color = 'Vehicle color is required';
          } else if (value.length < 3) {
            newErrors.color = 'Color must be at least 3 characters';
          }
          break;
          
        case 'engineNumber':
          if (!value?.trim()) {
            newErrors.engineNumber = 'Engine number is required';
          } else if (value.length < 3) {
            newErrors.engineNumber = 'Engine number must be at least 3 characters';
          }
          break;
          
        case 'horsePower':
          if (value && (value < 50 || value > 1000)) {
            newErrors.horsePower = 'Horse power must be between 50 and 1000 HP';
          }
          break;
      }
    } else if (section === 'coverageDetails') {
      switch (field) {
        case 'startDate':
          if (!value) {
            newErrors.startDate = 'Coverage start date is required';
          } else {
            const today = new Date();
            const selectedDate = new Date(value);
            today.setHours(0, 0, 0, 0);
            selectedDate.setHours(0, 0, 0, 0);
            
            if (selectedDate.getTime() !== today.getTime()) {
              newErrors.startDate = 'Start date must be today only. Past and future dates are not allowed';
            }
          }
          break;
          
        case 'endDate':
          if (!value) {
            newErrors.endDate = 'Coverage end date is required';
          } else if (contractForm.coverageDetails.startDate && new Date(value) <= new Date(contractForm.coverageDetails.startDate)) {
            newErrors.endDate = 'End date must be after start date';
          }
          break;
      }
    }
    
    setErrors(newErrors);
  };

  const updateFormData = (section, field, value) => {
    setContractForm(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
    // reset uniqueness flag when plate number changes
    if (section === 'vehicleDetails' && field === 'plateNumber') {
      setIsPlateUnique(null);
    }
    validateField(section, field, value);
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const validateForm = () => {
    const newErrors = {};
    const { ownerDetails } = contractForm;
    
    if (!ownerDetails.fullName?.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (ownerDetails.fullName.length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters';
    } else if (!/^[A-Za-z\s]+$/.test(ownerDetails.fullName)) {
      newErrors.fullName = 'Full name must contain only letters and spaces';
    }

    if (!ownerDetails.phone?.trim()) {
        newErrors.phone = 'Phone number is required';
      } else if (!/^(?:09\d{8}|\+251[79]\d{8})$/.test(ownerDetails.phone.replace(/\s/g, ''))) {
        newErrors.phone = 'Please enter a valid Ethiopian phone number starting with 09 or +251';
    }

    if (!ownerDetails.email?.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerDetails.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!ownerDetails.address?.trim()) {
      newErrors.address = 'Address is required';
    }
    const { vehicleDetails } = contractForm;
    
    if (!vehicleDetails.make?.trim()) {
      newErrors.make = 'Vehicle make is required';
    }

    if (!vehicleDetails.model?.trim()) {
      newErrors.model = 'Vehicle model is required';
    }

    if (!vehicleDetails.manufacturerYear) {
      newErrors.manufacturerYear = 'Manufacturer year is required';
    } else {
      const year = Number(vehicleDetails.manufacturerYear);
      const currentYear = new Date().getFullYear();
      
      if (isNaN(year)) {
        newErrors.manufacturerYear = 'Please enter a valid year';
      } else if (year < 1990) {
        newErrors.manufacturerYear = 'Manufacturer year cannot be before 1990';
      } else if (year > currentYear + 1) {
        newErrors.manufacturerYear = `Manufacturer year cannot be after ${currentYear + 1}`;
      }
    }

    if (vehicleDetails.purchaseYear) {
      const year = Number(vehicleDetails.purchaseYear);
      const currentYear = new Date().getFullYear();
      
      if (isNaN(year)) {
        newErrors.purchaseYear = 'Please enter a valid year';
      } else if (year < 1990) {
        newErrors.purchaseYear = 'Purchase year cannot be before 1990';
      } else if (year > currentYear) {
        newErrors.purchaseYear = `Purchase year cannot be after ${currentYear}`;
      }
    }

    // Professional cross-field validation: Manufacturer year vs Purchase year
    if (vehicleDetails.manufacturerYear && vehicleDetails.purchaseYear) {
      const manufacturerYear = Number(vehicleDetails.manufacturerYear);
      const purchaseYear = Number(vehicleDetails.purchaseYear);
      
      if (!isNaN(manufacturerYear) && !isNaN(purchaseYear)) {
        if (manufacturerYear > purchaseYear) {
          newErrors.manufacturerYear = `Manufacturer year (${manufacturerYear}) cannot be after purchase year (${purchaseYear}). A vehicle cannot be purchased before it was manufactured.`;
          newErrors.purchaseYear = `Purchase year (${purchaseYear}) cannot be before manufacturer year (${manufacturerYear}). Please verify the years.`;
        }
      }
    }

    if (!vehicleDetails.plateNumber?.trim()) {
      newErrors.plateNumber = 'Plate number is required';
    } else {
      const plateValidation = validateEthiopianPlateNumber(vehicleDetails.plateNumber);
      if (!plateValidation.isValid) {
        newErrors.plateNumber = plateValidation.error;
      }
      // Note: Uniqueness is checked in real-time via checkPlateNumberUniqueness
      // If there's already an error about uniqueness, keep it
      if (errors.plateNumber && errors.plateNumber.includes('already registered')) {
        newErrors.plateNumber = errors.plateNumber;
      }
    }

    if (!vehicleDetails.vin?.trim()) {
      newErrors.vin = 'VIN is required';
    } else if (vehicleDetails.vin.length !== 17) {
      newErrors.vin = 'VIN must be exactly 17 characters (currently ' + vehicleDetails.vin.length + ')';
    }

    if (!vehicleDetails.color?.trim()) {
      newErrors.color = 'Vehicle color is required';
    } else if (vehicleDetails.color.length < 3) {
      newErrors.color = 'Color must be at least 3 characters';
    }

    if (!vehicleDetails.engineNumber?.trim()) {
      newErrors.engineNumber = 'Engine number is required';
    } else if (vehicleDetails.engineNumber.length < 3) {
      newErrors.engineNumber = 'Engine number must be at least 3 characters';
    }

    if (vehicleDetails.horsePower && (vehicleDetails.horsePower < 50 || vehicleDetails.horsePower > 1000)) {
      newErrors.horsePower = 'Horse power must be between 50 and 1000 HP';
    }
    const { coverageDetails } = contractForm;
    
    if (!coverageDetails.startDate) {
      newErrors.startDate = 'Coverage start date is required';
    } else {
      const today = new Date();
      const selectedDate = new Date(coverageDetails.startDate);
      today.setHours(0, 0, 0, 0);
      selectedDate.setHours(0, 0, 0, 0);
      
      if (selectedDate.getTime() !== today.getTime()) {
        newErrors.startDate = 'Start date must be today only. Past and future dates are not allowed';
      }
    }

    if (!coverageDetails.endDate) {
      newErrors.endDate = 'Coverage end date is required';
    } else if (coverageDetails.startDate && new Date(coverageDetails.endDate) <= new Date(coverageDetails.startDate)) {
      newErrors.endDate = 'End date must be after start date';
    }
    if (!contractForm.policyId) {
      newErrors.policyId = 'Please select an insurance policy';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const loadInitialData = async () => {
    setLoading(true);
    try {

      const contractsRes = await api.get('/staff/contracts');
      setContracts(contractsRes.data?.data || []);
      const customerContractsRes = await api.get('/staff/contracts');
      const allContracts = customerContractsRes.data?.data || [];

      const customerSubmitted = allContracts.filter(contract => 
        contract.status === 'draft' && contract.customerId
      );
      setCustomerContracts(customerSubmitted);
      const policiesRes = await api.get('/policies/templates');
      setPolicies(policiesRes.data?.data?.docs || policiesRes.data?.data || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const userId = user?._id || JSON.parse(localStorage.getItem('userInfo') || '{}')._id;
      
      // Create FormData for file upload
      const formData = new FormData();
      
      // Add simple fields
      formData.append('customerId', userId);
      formData.append('policyId', contractForm.policyId);
      formData.append('staffId', userId);
      formData.append('status', 'draft');
      formData.append('createdAt', new Date().toISOString());
      
      // Add complex objects as JSON strings
      formData.append('vehicleDetails', JSON.stringify({
        ...contractForm.vehicleDetails,
        vehiclePhoto: undefined // Remove file object from JSON
      }));
      formData.append('coverageDetails', JSON.stringify(contractForm.coverageDetails));
      formData.append('ownerDetails', JSON.stringify(contractForm.ownerDetails));
      
      // Add vehicle photo file if exists
      if (contractForm.vehicleDetails.vehiclePhoto) {
        formData.append('vehiclePhoto', contractForm.vehicleDetails.vehiclePhoto);
      }

      const response = await api.post('/staff/contracts', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        alert('Contract created successfully!');
        setActiveTab('list');
        loadInitialData();
        resetForm();
      }
    } catch (error) {
      console.error('Failed to create contract:', error);
      alert('Failed to create contract. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setContractForm({
      ownerDetails: {
        fullName: '',
        phone: '',
        email: '',
        address: '',
        licenseNumber: ''
      },
      vehicleDetails: {
        make: '',
        model: '',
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
      coverageDetails: {
        type: 'comprehensive',
        startDate: '',
        endDate: '',
        premium: ''
      },
      policyId: ''
    });
    setErrors({});
  };

  const handleSetPremium = (contract) => {
    setSelectedContract(contract);
    setPremiumForm({
      premiumAmount: '',
      notes: ''
    });
    setShowPremiumModal(true);
  };

  const submitPremium = async () => {
    if (!premiumForm.premiumAmount || isNaN(premiumForm.premiumAmount)) {
      alert('Please enter a valid premium amount');
      return;
    }

    setLoading(true);
    try {
      const response = await api.put(`/api/staff/contracts/${selectedContract._id}/calculate-premium`, {
        premiumAmount: parseFloat(premiumForm.premiumAmount),
        premiumBreakdown: {
          basePremium: parseFloat(premiumForm.premiumAmount) * 0.8,
          taxes: parseFloat(premiumForm.premiumAmount) * 0.15,
          fees: parseFloat(premiumForm.premiumAmount) * 0.05
        },
        notes: premiumForm.notes
      });

      if (response.data.success) {
        alert('Premium set successfully! Customer will be notified to make payment.');
        setShowPremiumModal(false);
        loadInitialData();
      }
    } catch (error) {
      console.error('Failed to set premium:', error);
      alert('Failed to set premium. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  const renderCreateForm = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <FaFileContract className="text-blue-600 text-2xl mr-3" />
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Create Insurance Contract</h2>
            <p className="text-sm text-green-600 font-medium">✅ Professional Form - Personal Info First</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Step 1: Personal Information (First) */}
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold mb-4 flex items-center text-gray-900">
            <FaUser className="mr-2 text-blue-600" />
            Step 1: Personal Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                value={contractForm.ownerDetails.fullName}
                onChange={(e) => updateFormData('ownerDetails', 'fullName', e.target.value)}
                onBlur={(e) => validateField('ownerDetails', 'fullName', e.target.value)}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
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
                <span className="inline-flex items-center px-3 h-12 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">+251</span>
                <input
                  type="text"
                  value={contractForm.ownerDetails.phone ? String(contractForm.ownerDetails.phone).replace(/^\+251/, '').replace(/^0/, '') : ''}
                  onChange={(e) => {
                    let local = String(e.target.value || '').replace(/\D/g, '');
                    if (local.startsWith('0')) local = local.slice(1);
                    local = local.slice(0, 9);
                    const normalized = local === '' ? '' : '+251' + local;
                    updateFormData('ownerDetails', 'phone', normalized);
                  }}
                  onBlur={(e) => validateField('ownerDetails', 'phone', contractForm.ownerDetails.phone)}
                  maxLength={9}
                  className={`flex-1 h-12 px-3 border border-gray-300 border-l-0 rounded-r-md focus:ring-2 focus:ring-blue-500 ${errors.phone ? 'border-red-500' : 'border-gray-300'}`}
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
                value={contractForm.ownerDetails.email}
                onChange={(e) => updateFormData('ownerDetails', 'email', e.target.value)}
                onBlur={(e) => validateField('ownerDetails', 'email', e.target.value)}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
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
                value={contractForm.ownerDetails.licenseNumber}
                onChange={(e) => updateFormData('ownerDetails', 'licenseNumber', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Driver's license number"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Address *
              </label>
              <textarea
                value={contractForm.ownerDetails.address}
                onChange={(e) => updateFormData('ownerDetails', 'address', e.target.value)}
                onBlur={(e) => validateField('ownerDetails', 'address', e.target.value)}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                  errors.address ? 'border-red-500' : 'border-gray-300'
                }`}
                rows="3"
                placeholder="Complete address"
              />
              {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address}</p>}
            </div>
          </div>
        </div>
        {/* Step 2: Vehicle Information */}
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold mb-4 flex items-center text-gray-900">
            <FaCar className="mr-2 text-blue-600" />
            Step 2: Vehicle Information
          </h3>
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
                    value={contractForm.vehicleDetails.make}
                    onChange={(e) => updateFormData('vehicleDetails', 'make', e.target.value)}
                    onBlur={(e) => validateField('vehicleDetails', 'make', e.target.value)}
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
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
                    value={contractForm.vehicleDetails.model}
                    onChange={(e) => updateFormData('vehicleDetails', 'model', e.target.value)}
                    onBlur={(e) => validateField('vehicleDetails', 'model', e.target.value)}
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.model ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="e.g., Camry"
                  />
                  {errors.model && <p className="text-red-500 text-sm mt-1">{errors.model}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Manufacturer Year *
                  </label>
                  <select
                    value={contractForm.vehicleDetails.manufacturerYear}
                    onChange={(e) => updateFormData('vehicleDetails', 'manufacturerYear', e.target.value)}
                    onBlur={(e) => validateField('vehicleDetails', 'manufacturerYear', e.target.value)}
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.manufacturerYear ? 'border-red-500' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select Year</option>
                    {generateYearOptions(1990, new Date().getFullYear() + 1).map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Year vehicle was manufactured</p>
                  {errors.manufacturerYear && <p className="text-red-500 text-sm mt-1">{errors.manufacturerYear}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Purchase Year
                  </label>
                  <select
                    value={contractForm.vehicleDetails.purchaseYear}
                    onChange={(e) => updateFormData('vehicleDetails', 'purchaseYear', e.target.value)}
                    onBlur={(e) => validateField('vehicleDetails', 'purchaseYear', e.target.value)}
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.purchaseYear ? 'border-red-500' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select Year (Optional)</option>
                    {generateYearOptions(1990, new Date().getFullYear()).map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Year vehicle was purchased</p>
                  {errors.purchaseYear && <p className="text-red-500 text-sm mt-1">{errors.purchaseYear}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vehicle Age
                  </label>
                  <input
                    type="text"
                    value={
                      contractForm.vehicleDetails.manufacturerYear 
                        ? `${new Date().getFullYear() - parseInt(contractForm.vehicleDetails.manufacturerYear)} years`
                        : ''
                    }
                    readOnly
                    className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                    placeholder="Auto-calculated"
                  />
                  <p className="text-xs text-gray-500 mt-1">Calculated from manufacturer year</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Body Type
                  </label>
                  <select
                    value={contractForm.vehicleDetails.bodyType}
                    onChange={(e) => updateFormData('vehicleDetails', 'bodyType', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
                    Color *
                  </label>
                  <input
                    type="text"
                    value={contractForm.vehicleDetails.color}
                    onChange={(e) => updateFormData('vehicleDetails', 'color', e.target.value)}
                    onBlur={(e) => validateField('vehicleDetails', 'color', e.target.value)}
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.color ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="e.g., White, Black, Silver"
                  />
                  {errors.color && <p className="text-red-500 text-sm mt-1">{errors.color}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Horse Power (HP)
                  </label>
                  <input
                    type="number"
                    value={contractForm.vehicleDetails.horsePower}
                    onChange={(e) => updateFormData('vehicleDetails', 'horsePower', e.target.value)}
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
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
                    {contractForm.vehicleDetails.vehiclePhoto ? (
                      <div className="space-y-3">
                        <div className="relative inline-block">
                          <img
                            src={URL.createObjectURL(contractForm.vehicleDetails.vehiclePhoto)}
                            alt="Vehicle"
                            className="w-32 h-24 object-cover rounded border"
                          />
                          <button
                            type="button"
                            onClick={() => setContractForm(prev => ({
                              ...prev,
                              vehicleDetails: { ...prev.vehicleDetails, vehiclePhoto: null }
                            }))}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                          >
                            ×
                          </button>
                        </div>
                        <div className="text-sm text-gray-600">
                          <p className="font-medium">{contractForm.vehicleDetails.vehiclePhoto.name}</p>
                          <p>{(contractForm.vehicleDetails.vehiclePhoto.size / (1024 * 1024)).toFixed(2)} MB</p>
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
                              setContractForm(prev => ({
                                ...prev,
                                vehicleDetails: { ...prev.vehicleDetails, vehiclePhoto: file }
                              }));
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
                        <p className="text-gray-600 mb-2">Upload a clear photo of the vehicle</p>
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
                              setContractForm(prev => ({
                                ...prev,
                                vehicleDetails: { ...prev.vehicleDetails, vehiclePhoto: file }
                              }));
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
                    Upload a clear photo showing the front, side, or overall view of the vehicle.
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
                      value={contractForm.vehicleDetails.plateNumber}
                      onChange={(e) => {
                        const formatted = formatPlateNumberInput(e.target.value);
                        // Extra safety: ensure max 7 characters
                        const limited = formatted.substring(0, 7);
                        updateFormData('vehicleDetails', 'plateNumber', limited);
                      }}
                      onInput={(e) => {
                        // Additional safety: format on input event
                        const formatted = formatPlateNumberInput(e.target.value);
                        const limited = formatted.substring(0, 7);
                        if (e.target.value !== limited) {
                          e.target.value = limited;
                          updateFormData('vehicleDetails', 'plateNumber', limited);
                        }
                      }}
                      onPaste={(e) => {
                        e.preventDefault();
                        const pastedText = e.clipboardData.getData('text');
                        const formatted = formatPlateNumberInput(pastedText);
                        const limited = formatted.substring(0, 7);
                        updateFormData('vehicleDetails', 'plateNumber', limited);
                      }}
                      onBlur={(e) => validateField('vehicleDetails', 'plateNumber', e.target.value)}
                      className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                        errors.plateNumber ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="AA12345"
                      maxLength="7"
                    />
                    {checkingPlateNumber && (
                      <div className="absolute right-3 top-3">
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent"></div>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Format: 2 CAPITAL letters + 5 digits (total 7 chars, e.g., AA12345) • {contractForm.vehicleDetails.plateNumber.length}/7
                  </p>
                  {errors.plateNumber && <p className="text-red-500 text-sm mt-1">{errors.plateNumber}</p>}
                  {!errors.plateNumber && contractForm.vehicleDetails.plateNumber.length === 7 && !checkingPlateNumber && (
                    <>
                      <p className="text-green-600 text-sm mt-1">✓ Valid plate number format</p>
                      {isPlateUnique === true && (
                        <p className="text-green-600 text-sm mt-1">✓ Plate number is unique</p>
                      )}
                      {isPlateUnique === false && (
                        <p className="text-red-500 text-sm mt-1">✕ Plate number already registered</p>
                      )}
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    VIN *
                  </label>
                  <input
                    type="text"
                    value={contractForm.vehicleDetails.vin}
                    onChange={(e) => updateFormData('vehicleDetails', 'vin', e.target.value.toUpperCase())}
                    onBlur={(e) => validateField('vehicleDetails', 'vin', e.target.value)}
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.vin ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="17-character VIN"
                    maxLength="17"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {contractForm.vehicleDetails.vin.length}/17 characters
                  </p>
                  {errors.vin && <p className="text-red-500 text-sm mt-1">{errors.vin}</p>}
                </div>

                

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Engine Number *
                  </label>
                  <input
                    type="text"
                    value={contractForm.vehicleDetails.engineNumber}
                    onChange={(e) => updateFormData('vehicleDetails', 'engineNumber', e.target.value.toUpperCase())}
                    onBlur={(e) => validateField('vehicleDetails', 'engineNumber', e.target.value)}
                    className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.engineNumber ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Engine identification number"
                  />
                  <p className="text-xs text-gray-500 mt-1">Engine serial number (minimum 3 characters)</p>
                  {errors.engineNumber && <p className="text-red-500 text-sm mt-1">{errors.engineNumber}</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Step 3: Coverage Information */}
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold mb-4 flex items-center text-gray-900">
            <FaShieldAlt className="mr-2 text-blue-600" />
            Step 3: Coverage Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coverage Type
              </label>
              <select
                value={contractForm.coverageDetails.type}
                onChange={(e) => updateFormData('coverageDetails', 'type', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="comprehensive">Comprehensive</option>
                <option value="third-party">Third Party</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Date *
              </label>
              <input
                type="date"
                value={contractForm.coverageDetails.startDate}
                onChange={(e) => updateFormData('coverageDetails', 'startDate', e.target.value)}
                onBlur={(e) => validateField('coverageDetails', 'startDate', e.target.value)}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                  errors.startDate ? 'border-red-500' : 'border-gray-300'
                }`}
                min={new Date().toISOString().split('T')[0]}
                max={new Date().toISOString().split('T')[0]}
              />
              <p className="text-xs text-gray-500 mt-1">Only today's date is allowed</p>
              {errors.startDate && <p className="text-red-500 text-sm mt-1">{errors.startDate}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Date *
              </label>
              <input
                type="date"
                value={contractForm.coverageDetails.endDate}
                onChange={(e) => updateFormData('coverageDetails', 'endDate', e.target.value)}
                onBlur={(e) => validateField('coverageDetails', 'endDate', e.target.value)}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                  errors.endDate ? 'border-red-500' : 'border-gray-300'
                }`}
                min={contractForm.coverageDetails.startDate}
              />
              {errors.endDate && <p className="text-red-500 text-sm mt-1">{errors.endDate}</p>}
            </div>
          </div>
        </div>

        {/* Step 4: Policy Selection */}
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold mb-4 flex items-center text-gray-900">
            <FaFileContract className="mr-2 text-blue-600" />
            Step 4: Policy Selection
          </h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Insurance Policy *
            </label>
            {loading ? (
              <div className="p-4 border border-gray-300 rounded-lg bg-blue-50">
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-3"></div>
                  <p className="text-blue-700">Loading policies...</p>
                </div>
              </div>
            ) : policies.length === 0 ? (
              <div className="p-4 border border-red-300 rounded-lg bg-red-50">
                <p className="text-red-700 font-medium">No policies available</p>
                <p className="text-red-600 text-sm mt-1">Please contact administrator.</p>
              </div>
            ) : (
              <select
                value={contractForm.policyId}
                onChange={(e) => setContractForm(prev => ({ ...prev, policyId: e.target.value }))}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                  errors.policyId ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Choose a policy...</option>
                {policies.map(policy => (
                  <option key={policy._id} value={policy._id}>
                    {policy.title} - {policy.category} ({formatCurrency(policy.premium || 0)})
                  </option>
                ))}
              </select>
            )}
            {errors.policyId && <p className="text-red-500 text-sm mt-1">{errors.policyId}</p>}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={resetForm}
            className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
          >
            Reset Form
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating...
              </>
            ) : (
              <>
                <FaPlus className="mr-2" />
                Create Contract
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
  const renderCustomerContracts = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 space-y-3 sm:space-y-0">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-900">Customer Contract Applications</h2>
          <p className="text-sm text-gray-600 mt-1">Review and set premium amounts for customer applications</p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
            {customerContracts.length} Pending
          </span>
        </div>
      </div>

      <div className="mb-4">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search customer contracts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Contract #
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Vehicle
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Coverage
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Vehicle Value
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {customerContracts.filter(contract =>
              contract.ownerDetails?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
              contract.vehicleDetails?.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
              contract.vehicleDetails?.make?.toLowerCase().includes(searchTerm.toLowerCase())
            ).map((contract) => (
              <tr key={contract._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {contract.contractNumber || contract._id?.slice(-6)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {contract.ownerDetails?.fullName}
                  </div>
                  <div className="text-sm text-gray-500">
                    {contract.ownerDetails?.email}
                  </div>
                  <div className="text-sm text-gray-500">
                    {contract.ownerDetails?.phone}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}
                  </div>
                  <div className="text-sm text-gray-500">
                    {contract.vehicleDetails?.manufacturerYear} • {contract.vehicleDetails?.plateNumber}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {contract.coverageDetails?.type || 'N/A'}
                  </div>
                  <div className="text-sm text-gray-500">
                    {contract.coverageDetails?.duration || 'N/A'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {contract.coverageDetails?.estimatedValue ? 
                    formatCurrency(contract.coverageDetails.estimatedValue) : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    contract.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                    contract.status === 'pending_payment' ? 'bg-blue-100 text-blue-800' :
                    contract.status === 'active' ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {contract.status === 'draft' ? 'Needs Premium' :
                     contract.status === 'pending_payment' ? 'Awaiting Payment' :
                     contract.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex space-x-2">
                    <button 
                      onClick={() => handleSetPremium(contract)}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 disabled:opacity-50"
                      disabled={contract.status !== 'draft'}
                    >
                      Set Premium
                    </button>
                    <button className="text-blue-600 hover:text-blue-900">
                      <FaEye />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4">
        {customerContracts.filter(contract =>
          contract.ownerDetails?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          contract.vehicleDetails?.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          contract.vehicleDetails?.make?.toLowerCase().includes(searchTerm.toLowerCase())
        ).map((contract) => (
          <div key={contract._id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
            {/* Contract Header */}
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="text-sm font-medium text-gray-900">
                  Contract #{contract.contractNumber || contract._id?.slice(-6)}
                </h3>
                <span className={`inline-block px-2 py-1 text-xs rounded-full mt-1 ${
                  contract.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                  contract.status === 'pending_payment' ? 'bg-blue-100 text-blue-800' :
                  contract.status === 'active' ? 'bg-green-100 text-green-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {contract.status === 'draft' ? 'Needs Premium' :
                   contract.status === 'pending_payment' ? 'Awaiting Payment' :
                   contract.status}
                </span>
              </div>
              <div className="flex space-x-2">
                <button 
                  onClick={() => handleSetPremium(contract)}
                  className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700 disabled:opacity-50"
                  disabled={contract.status !== 'draft'}
                >
                  Set Premium
                </button>
                <button className="text-blue-600 hover:text-blue-900 p-1">
                  <FaEye />
                </button>
              </div>
            </div>

            {/* Contract Details */}
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">Customer:</span>
                <span className="text-xs font-medium text-gray-900">
                  {contract.ownerDetails?.fullName}
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">Email:</span>
                <span className="text-xs text-gray-700">
                  {contract.ownerDetails?.email}
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">Phone:</span>
                <span className="text-xs text-gray-700">
                  {contract.ownerDetails?.phone}
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">Vehicle:</span>
                <span className="text-xs font-medium text-gray-900">
                  {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">Year & Plate:</span>
                <span className="text-xs text-gray-700">
                  {contract.vehicleDetails?.manufacturerYear} • {contract.vehicleDetails?.plateNumber}
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">Coverage:</span>
                <span className="text-xs text-gray-700">
                  {contract.coverageDetails?.type || 'N/A'}
                </span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">Vehicle Value:</span>
                <span className="text-xs font-medium text-gray-900">
                  {contract.coverageDetails?.estimatedValue ? 
                    formatCurrency(contract.coverageDetails.estimatedValue) : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {customerContracts.length === 0 && (
        <div className="text-center py-8">
          <FaFileContract className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-gray-600">No customer contract applications found</p>
          <p className="text-gray-500 text-sm mt-1">Customer applications will appear here for review</p>
        </div>
      )}
    </div>
  );

  const renderContractsList = () => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-900">Insurance Contracts</h2>
        <button
          onClick={() => setActiveTab('create')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
        >
          <FaPlus className="mr-2" />
          New Contract
        </button>
      </div>

      <div className="mb-4">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search contracts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Contract #
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Customer
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Vehicle
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {contracts.filter(contract =>
              contract.ownerDetails?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
              contract.vehicleDetails?.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase())
            ).map((contract) => (
              <tr key={contract._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {contract.contractNumber || contract._id?.slice(-6)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {contract.ownerDetails?.fullName}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    contract.status === 'active' ? 'bg-green-100 text-green-800' :
                    contract.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {contract.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <button className="text-blue-600 hover:text-blue-900">
                    <FaEye />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {contracts.length === 0 && (
        <div className="text-center py-8">
          <FaFileContract className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-gray-600">No contracts found</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Contract Management</h1>
          <p className="text-sm sm:text-base text-gray-600">Create and manage insurance contracts</p>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6">
          <nav className="flex flex-col sm:flex-row sm:space-x-8 space-y-2 sm:space-y-0">
            <button
              onClick={() => setActiveTab('customer-contracts')}
              className={`py-2 px-3 sm:px-1 border-b-2 font-medium text-sm rounded-t-lg sm:rounded-none ${
                activeTab === 'customer-contracts'
                  ? 'border-blue-500 text-blue-600 bg-blue-50 sm:bg-transparent'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50 sm:hover:bg-transparent'
              }`}
            >
              <span className="sm:hidden">📋 </span>
              Customer Applications ({customerContracts.length})
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className={`py-2 px-3 sm:px-1 border-b-2 font-medium text-sm rounded-t-lg sm:rounded-none ${
                activeTab === 'create'
                  ? 'border-blue-500 text-blue-600 bg-blue-50 sm:bg-transparent'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50 sm:hover:bg-transparent'
              }`}
            >
              <span className="sm:hidden">➕ </span>
              Create Contract
            </button>
            <button
              onClick={() => setActiveTab('list')}
              className={`py-2 px-3 sm:px-1 border-b-2 font-medium text-sm rounded-t-lg sm:rounded-none ${
                activeTab === 'list'
                  ? 'border-blue-500 text-blue-600 bg-blue-50 sm:bg-transparent'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50 sm:hover:bg-transparent'
              }`}
            >
              <span className="sm:hidden">📄 </span>
              All Contracts ({contracts.length})
            </button>
          </nav>
        </div>

        {/* Content */}
        {activeTab === 'customer-contracts' && renderCustomerContracts()}
        {activeTab === 'create' && renderCreateForm()}
        {activeTab === 'list' && renderContractsList()}

        {/* Premium Setting Modal */}
        {showPremiumModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md mx-auto max-h-screen overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Set Premium Amount</h3>
                <button
                  onClick={() => setShowPremiumModal(false)}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  ✕
                </button>
              </div>

              {selectedContract && (
                <div className="mb-4 p-3 bg-gray-50 rounded">
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Contract:</span> {selectedContract.contractNumber || selectedContract._id?.slice(-6)}
                    </p>
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Customer:</span> {selectedContract.ownerDetails?.fullName}
                    </p>
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Vehicle:</span> {selectedContract.vehicleDetails?.make} {selectedContract.vehicleDetails?.model}
                    </p>
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Estimated Value:</span> {formatCurrency(selectedContract.coverageDetails?.estimatedValue || 0)}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Premium Amount (ETB) *
                  </label>
                  <input
                    type="number"
                    value={premiumForm.premiumAmount}
                    onChange={(e) => setPremiumForm(prev => ({ ...prev, premiumAmount: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-base"
                    placeholder="Enter premium amount"
                    min="0"
                    step="0.01"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Suggested: {selectedContract?.coverageDetails?.estimatedValue ? 
                      formatCurrency(selectedContract.coverageDetails.estimatedValue * 0.05) : 'N/A'} 
                    (5% of vehicle value)
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    value={premiumForm.notes}
                    onChange={(e) => setPremiumForm(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 text-base"
                    rows="3"
                    placeholder="Add any notes about the premium calculation..."
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-3 mt-6">
                <button
                  onClick={() => setShowPremiumModal(false)}
                  className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={submitPremium}
                  disabled={loading}
                  className="w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Setting...
                    </>
                  ) : (
                    'Set Premium'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoContract;
