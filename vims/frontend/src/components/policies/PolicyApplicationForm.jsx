import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaUser, FaCar, FaFileContract, FaCalendarAlt, FaMoneyBillWave,
  FaPhone, FaEnvelope, FaMapMarkerAlt, FaIdCard, FaBuilding,
  FaCheckCircle, FaTimes, FaArrowLeft, FaArrowRight, FaSpinner,
  FaShieldAlt, FaInfoCircle, FaExclamationTriangle, FaCalculator,
  FaClipboardList, FaUserShield, FaCreditCard, FaLock
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const PolicyApplicationForm = ({ policy, onClose, onSuccess }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({

    fullName: '',
    dateOfBirth: '',
    gender: '',
    maritalStatus: '',
    occupation: '',
    idNumber: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    region: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    vehicleColor: '',
    plateNumber: '',
    chassisNumber: '',
    engineNumber: '',
    vehicleValue: '',
    purchaseDate: '',
    coverageStartDate: '',
    paymentPlan: 'annual',
    additionalCoverage: [],
    deductibleAmount: '',
    previousInsurance: false,
    previousClaims: false,
    drivingExperience: '',
    accidentHistory: false,
    termsAccepted: false,
    privacyAccepted: false,
    marketingConsent: false
  });

  const steps = [
    {
      id: 1,
      title: 'Personal Information',
      icon: <FaUser />,
      description: 'Your personal details and contact information'
    },
    {
      id: 2,
      title: 'Vehicle Details',
      icon: <FaCar />,
      description: 'Information about your vehicle'
    },
    {
      id: 3,
      title: 'Policy Preferences',
      icon: <FaShieldAlt />,
      description: 'Coverage options and preferences'
    },
    {
      id: 4,
      title: 'Review & Submit',
      icon: <FaFileContract />,
      description: 'Review your application and submit'
    }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateStep = (step) => {
    const newErrors = {};
    
    switch (step) {
      case 1:
        if (!formData.fullName) newErrors.fullName = 'Full name is required';
        if (!formData.dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required';
        if (!formData.phone) newErrors.phone = 'Phone number is required';
        if (!formData.email) newErrors.email = 'Email is required';
        if (!formData.address) newErrors.address = 'Address is required';
        break;
      case 2:
        if (!formData.vehicleMake) newErrors.vehicleMake = 'Vehicle make is required';
        if (!formData.vehicleModel) newErrors.vehicleModel = 'Vehicle model is required';
        if (!formData.vehicleYear) newErrors.vehicleYear = 'Vehicle year is required';
        if (!formData.plateNumber) newErrors.plateNumber = 'Plate number is required';
        break;
      case 3:
        if (!formData.coverageStartDate) newErrors.coverageStartDate = 'Coverage start date is required';
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;
    
    setIsSubmitting(true);
    try {
      const applicationData = {
        policyId: policy._id,
        personalInfo: {
          fullName: formData.fullName,
          dateOfBirth: formData.dateOfBirth,
          gender: formData.gender,
          maritalStatus: formData.maritalStatus,
          occupation: formData.occupation,
          idNumber: formData.idNumber,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          city: formData.city,
          region: formData.region
        },
        vehicleInfo: {
          make: formData.vehicleMake,
          model: formData.vehicleModel,
          year: formData.vehicleYear,
          color: formData.vehicleColor,
          plateNumber: formData.plateNumber,
          chassisNumber: formData.chassisNumber,
          engineNumber: formData.engineNumber,
          value: formData.vehicleValue,
          purchaseDate: formData.purchaseDate
        },
        policyPreferences: {
          coverageStartDate: formData.coverageStartDate,
          paymentPlan: formData.paymentPlan,
          additionalCoverage: formData.additionalCoverage,
          deductibleAmount: formData.deductibleAmount
        },
        additionalInfo: {
          previousInsurance: formData.previousInsurance,
          previousClaims: formData.previousClaims,
          drivingExperience: formData.drivingExperience,
          accidentHistory: formData.accidentHistory
        }
      };

      const response = await api.post('/customers/contracts/apply', applicationData);
      
      if (response.data.success) {
        onSuccess && onSuccess(response.data.data);
      }
    } catch (error) {
      console.error('Application submission failed:', error);
      setErrors({ submit: 'Failed to submit application. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
              <h3 className="text-lg font-bold text-blue-900 mb-2 flex items-center gap-2">
                <FaInfoCircle className="text-blue-600" />
                Personal Information
              </h3>
              <p className="text-blue-800 text-sm">
                Please provide accurate personal information as it appears on your official documents.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaUser className="inline mr-2" />
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your full name"
                />
                {errors.fullName && <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaCalendarAlt className="inline mr-2" />
                  Date of Birth *
                </label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {errors.dateOfBirth && <p className="text-red-500 text-sm mt-1">{errors.dateOfBirth}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => handleInputChange('gender', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Marital Status</label>
                <select
                  value={formData.maritalStatus}
                  onChange={(e) => handleInputChange('maritalStatus', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Status</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaIdCard className="inline mr-2" />
                  ID Number
                </label>
                <input
                  type="text"
                  value={formData.idNumber}
                  onChange={(e) => handleInputChange('idNumber', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="National ID Number"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaBuilding className="inline mr-2" />
                Occupation
              </label>
              <input
                type="text"
                value={formData.occupation}
                onChange={(e) => handleInputChange('occupation', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Your occupation"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaPhone className="inline mr-2" />
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="+251-9-XXXX-XXXX"
                />
                {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaEnvelope className="inline mr-2" />
                  Email Address *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="your.email@example.com"
                />
                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaMapMarkerAlt className="inline mr-2" />
                Address *
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => handleInputChange('address', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Street address"
              />
              {errors.address && <p className="text-red-500 text-sm mt-1">{errors.address}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                <select
                  value={formData.city}
                  onChange={(e) => handleInputChange('city', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select City</option>
                  <option value="Addis Ababa">Addis Ababa</option>
                  <option value="Dire Dawa">Dire Dawa</option>
                  <option value="Mekelle">Mekelle</option>
                  <option value="Gondar">Gondar</option>
                  <option value="Hawassa">Hawassa</option>
                  <option value="Bahir Dar">Bahir Dar</option>
                  <option value="Adama">Adama</option>
                  <option value="Jimma">Jimma</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Region</label>
                <select
                  value={formData.region}
                  onChange={(e) => handleInputChange('region', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Region</option>
                  <option value="Addis Ababa">Addis Ababa</option>
                  <option value="Oromia">Oromia</option>
                  <option value="Amhara">Amhara</option>
                  <option value="Tigray">Tigray</option>
                  <option value="SNNP">SNNP</option>
                  <option value="Somali">Somali</option>
                  <option value="Afar">Afar</option>
                  <option value="Benishangul-Gumuz">Benishangul-Gumuz</option>
                  <option value="Gambela">Gambela</option>
                  <option value="Harari">Harari</option>
                  <option value="Dire Dawa">Dire Dawa</option>
                </select>
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-xl p-6">
              <h3 className="text-lg font-bold text-green-900 mb-2 flex items-center gap-2">
                <FaCar className="text-green-600" />
                Vehicle Information
              </h3>
              <p className="text-green-800 text-sm">
                Provide accurate vehicle details as they appear on your registration documents.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vehicle Make *
                </label>
                <input
                  type="text"
                  value={formData.vehicleMake}
                  onChange={(e) => handleInputChange('vehicleMake', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Toyota, Honda, Hyundai"
                />
                {errors.vehicleMake && <p className="text-red-500 text-sm mt-1">{errors.vehicleMake}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vehicle Model *
                </label>
                <input
                  type="text"
                  value={formData.vehicleModel}
                  onChange={(e) => handleInputChange('vehicleModel', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Corolla, Civic, Elantra"
                />
                {errors.vehicleModel && <p className="text-red-500 text-sm mt-1">{errors.vehicleModel}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Year of Manufacture *
                </label>
                <select
                  value={formData.vehicleYear}
                  onChange={(e) => handleInputChange('vehicleYear', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Year</option>
                  {Array.from({ length: 30 }, (_, i) => {
                    const year = new Date().getFullYear() - i;
                    return <option key={year} value={year}>{year}</option>;
                  })}
                </select>
                {errors.vehicleYear && <p className="text-red-500 text-sm mt-1">{errors.vehicleYear}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vehicle Color
                </label>
                <input
                  type="text"
                  value={formData.vehicleColor}
                  onChange={(e) => handleInputChange('vehicleColor', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., White, Black, Silver"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Purchase Date
                </label>
                <input
                  type="date"
                  value={formData.purchaseDate}
                  onChange={(e) => handleInputChange('purchaseDate', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Plate Number *
              </label>
              <input
                type="text"
                value={formData.plateNumber}
                onChange={(e) => handleInputChange('plateNumber', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Vehicle registration plate number"
              />
              {errors.plateNumber && <p className="text-red-500 text-sm mt-1">{errors.plateNumber}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Chassis Number
                </label>
                <input
                  type="text"
                  value={formData.chassisNumber}
                  onChange={(e) => handleInputChange('chassisNumber', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Vehicle chassis number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Engine Number
                </label>
                <input
                  type="text"
                  value={formData.engineNumber}
                  onChange={(e) => handleInputChange('engineNumber', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Vehicle engine number"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaMoneyBillWave className="inline mr-2" />
                Vehicle Value (ETB)
              </label>
              <input
                type="number"
                value={formData.vehicleValue}
                onChange={(e) => handleInputChange('vehicleValue', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Current market value of your vehicle"
              />
              <p className="text-sm text-gray-500 mt-1">
                This helps us determine appropriate coverage limits and premium calculations.
              </p>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
              <h3 className="text-lg font-bold text-purple-900 mb-2 flex items-center gap-2">
                <FaShieldAlt className="text-purple-600" />
                Policy Preferences
              </h3>
              <p className="text-purple-800 text-sm">
                Customize your insurance coverage to meet your specific needs.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaCalendarAlt className="inline mr-2" />
                  Coverage Start Date *
                </label>
                <input
                  type="date"
                  value={formData.coverageStartDate}
                  onChange={(e) => handleInputChange('coverageStartDate', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {errors.coverageStartDate && <p className="text-red-500 text-sm mt-1">{errors.coverageStartDate}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaCreditCard className="inline mr-2" />
                  Payment Plan
                </label>
                <select
                  value={formData.paymentPlan}
                  onChange={(e) => handleInputChange('paymentPlan', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="annual">Annual (10% discount)</option>
                  <option value="semiannual">Semi-Annual (2 payments)</option>
                  <option value="quarterly">Quarterly (4 payments)</option>
                  <option value="monthly">Monthly (12 payments + 5% surcharge)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <FaUserShield className="inline mr-2" />
                Additional Coverage Options
              </label>
              <div className="space-y-3">
                {[
                  { id: 'roadside', label: 'Enhanced Roadside Assistance', price: 15000 },
                  { id: 'rental', label: 'Rental Car Coverage', price: 25000 },
                  { id: 'personal', label: 'Personal Effects Coverage', price: 10000 },
                  { id: 'legal', label: 'Legal Protection', price: 20000 },
                  { id: 'windscreen', label: 'Windscreen Protection', price: 12000 }
                ].map(option => (
                  <div key={option.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id={option.id}
                        checked={formData.additionalCoverage.includes(option.id)}
                        onChange={(e) => {
                          const newCoverage = e.target.checked
                            ? [...formData.additionalCoverage, option.id]
                            : formData.additionalCoverage.filter(id => id !== option.id);
                          handleInputChange('additionalCoverage', newCoverage);
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <label htmlFor={option.id} className="text-sm font-medium text-gray-700">
                        {option.label}
                      </label>
                    </div>
                    <span className="text-sm font-semibold text-blue-600">
                      +{formatCurrency(option.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FaCalculator className="inline mr-2" />
                Deductible Amount (ETB)
              </label>
              <select
                value={formData.deductibleAmount}
                onChange={(e) => handleInputChange('deductibleAmount', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select Deductible</option>
                <option value="5000">ብር 5,000 (Lower premium)</option>
                <option value="10000">ብር 10,000 (Standard)</option>
                <option value="15000">ብር 15,000 (Higher premium discount)</option>
                <option value="25000">ብር 25,000 (Maximum discount)</option>
              </select>
              <p className="text-sm text-gray-500 mt-1">
                Higher deductible amounts result in lower premium costs.
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-6">
              <h4 className="font-semibold text-gray-900 mb-3">Insurance History</h4>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="previousInsurance"
                    checked={formData.previousInsurance}
                    onChange={(e) => handleInputChange('previousInsurance', e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="previousInsurance" className="text-sm text-gray-700">
                    I have had previous vehicle insurance
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="previousClaims"
                    checked={formData.previousClaims}
                    onChange={(e) => handleInputChange('previousClaims', e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="previousClaims" className="text-sm text-gray-700">
                    I have made insurance claims in the past 5 years
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="accidentHistory"
                    checked={formData.accidentHistory}
                    onChange={(e) => handleInputChange('accidentHistory', e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="accidentHistory" className="text-sm text-gray-700">
                    I have been involved in accidents in the past 5 years
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Driving Experience (Years)
                  </label>
                  <select
                    value={formData.drivingExperience}
                    onChange={(e) => handleInputChange('drivingExperience', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select Experience</option>
                    <option value="0-1">Less than 1 year</option>
                    <option value="1-3">1-3 years</option>
                    <option value="3-5">3-5 years</option>
                    <option value="5-10">5-10 years</option>
                    <option value="10+">More than 10 years</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-xl p-6">
              <h3 className="text-lg font-bold text-green-900 mb-2 flex items-center gap-2">
                <FaFileContract className="text-green-600" />
                Review & Submit Application
              </h3>
              <p className="text-green-800 text-sm">
                Please review your information carefully before submitting your application.
              </p>
            </div>

            {/* Policy Summary */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Policy Summary</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h5 className="font-medium text-gray-700 mb-2">Selected Policy</h5>
                  <p className="text-lg font-bold text-blue-600">{policy.title}</p>
                  <p className="text-sm text-gray-600">{policy.category} • {policy.subCategory}</p>
                </div>
                <div>
                  <h5 className="font-medium text-gray-700 mb-2">Annual Premium</h5>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(policy.premium)}</p>
                  <p className="text-sm text-gray-600">Base premium amount</p>
                </div>
              </div>
            </div>

            {/* Application Summary */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Application Summary</h4>
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h5 className="font-medium text-gray-700">Applicant</h5>
                    <p className="text-gray-900">{formData.fullName}</p>
                    <p className="text-sm text-gray-600">{formData.email}</p>
                    <p className="text-sm text-gray-600">{formData.phone}</p>
                  </div>
                  <div>
                    <h5 className="font-medium text-gray-700">Vehicle</h5>
                    <p className="text-gray-900">{formData.vehicleMake} {formData.vehicleModel}</p>
                    <p className="text-sm text-gray-600">Year: {formData.vehicleYear}</p>
                    <p className="text-sm text-gray-600">Plate: {formData.plateNumber}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h5 className="font-medium text-gray-700">Coverage Details</h5>
                    <p className="text-gray-900">Start Date: {formData.coverageStartDate}</p>
                    <p className="text-sm text-gray-600">Payment Plan: {formData.paymentPlan}</p>
                    {formData.deductibleAmount && (
                      <p className="text-sm text-gray-600">Deductible: {formatCurrency(formData.deductibleAmount)}</p>
                    )}
                  </div>
                  <div>
                    <h5 className="font-medium text-gray-700">Additional Coverage</h5>
                    {formData.additionalCoverage.length > 0 ? (
                      <ul className="text-sm text-gray-600">
                        {formData.additionalCoverage.map(coverage => (
                          <li key={coverage}>• {coverage}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-gray-600">No additional coverage selected</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
              <h4 className="text-lg font-semibold text-yellow-900 mb-4">Terms and Conditions</h4>
              
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="termsAccepted"
                    checked={formData.termsAccepted}
                    onChange={(e) => handleInputChange('termsAccepted', e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 mt-1"
                  />
                  <label htmlFor="termsAccepted" className="text-sm text-gray-700">
                    I have read and agree to the <span className="text-blue-600 underline cursor-pointer">Terms and Conditions</span> and <span className="text-blue-600 underline cursor-pointer">Policy Terms</span>
                  </label>
                </div>

                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="privacyAccepted"
                    checked={formData.privacyAccepted}
                    onChange={(e) => handleInputChange('privacyAccepted', e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 mt-1"
                  />
                  <label htmlFor="privacyAccepted" className="text-sm text-gray-700">
                    I consent to the processing of my personal data as described in the <span className="text-blue-600 underline cursor-pointer">Privacy Policy</span>
                  </label>
                </div>

                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="marketingConsent"
                    checked={formData.marketingConsent}
                    onChange={(e) => handleInputChange('marketingConsent', e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 mt-1"
                  />
                  <label htmlFor="marketingConsent" className="text-sm text-gray-700">
                    I agree to receive marketing communications and policy updates (optional)
                  </label>
                </div>
              </div>

              {(!formData.termsAccepted || !formData.privacyAccepted) && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700 flex items-center gap-2">
                    <FaExclamationTriangle />
                    You must accept the Terms and Conditions and Privacy Policy to proceed.
                  </p>
                </div>
              )}
            </div>

            {errors.submit && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-700 flex items-center gap-2">
                  <FaExclamationTriangle />
                  {errors.submit}
                </p>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold mb-2">Policy Application</h2>
              <p className="text-blue-100">{policy.title}</p>
            </div>
            <button
              onClick={onClose}
              className="bg-white bg-opacity-20 p-2 rounded-lg hover:bg-opacity-30 transition-colors"
            >
              <FaTimes />
            </button>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center min-w-0">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  currentStep >= step.id 
                    ? 'bg-blue-600 border-blue-600 text-white' 
                    : 'bg-white border-gray-300 text-gray-400'
                }`}>
                  {currentStep > step.id ? <FaCheckCircle /> : step.icon}
                </div>
                <div className="ml-3 hidden lg:block">
                  <p className={`text-sm font-medium ${
                    currentStep >= step.id ? 'text-blue-600' : 'text-gray-400'
                  }`}>
                    {step.title}
                  </p>
                  <p className="text-xs text-gray-500">{step.description}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-16 h-1 mx-4 ${
                    currentStep > step.id ? 'bg-blue-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="p-6">
          {renderStepContent()}
        </div>

        {/* Navigation */}
        <div className="flex justify-between items-center p-6 border-t border-gray-200">
          <button
            onClick={prevStep}
            disabled={currentStep === 1}
            className="flex items-center gap-2 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <FaArrowLeft />
            Previous
          </button>

          {currentStep < steps.length ? (
            <button
              onClick={nextStep}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Next
              <FaArrowRight />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !formData.termsAccepted || !formData.privacyAccepted}
              className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {isSubmitting ? (
                <>
                  <FaSpinner className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <FaCheckCircle />
                  Submit Application
                </>
              )}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PolicyApplicationForm;
