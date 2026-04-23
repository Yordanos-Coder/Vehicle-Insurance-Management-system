import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FaCalculator, FaCar, FaUser, FaMoneyBillWave, FaTimes,
  FaCheckCircle, FaSpinner, FaInfoCircle, FaPhone, FaEnvelope,
  FaCalendarAlt, FaShieldAlt, FaPercentage, FaFileAlt
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';

const QuoteRequestForm = ({ policy, onClose, onSuccess }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [quote, setQuote] = useState(null);
  const [formData, setFormData] = useState({

    fullName: '',
    email: '',
    phone: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    vehicleValue: '',
    coverageLevel: 'standard',
    deductible: '10000',
    additionalCoverage: [],
    age: '',
    drivingExperience: '',
    previousClaims: false,
    preferredStartDate: '',
    paymentPlan: 'annual'
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.fullName) newErrors.fullName = 'Full name is required';
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.phone) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^(?:09\d{8}|\+251[79]\d{8})$/.test(formData.phone.replace(/[\s-]/g, ''))) {
      newErrors.phone = 'Please enter a valid Ethiopian phone number starting with 09 or +251';
    }
    if (!formData.vehicleMake) newErrors.vehicleMake = 'Vehicle make is required';
    if (!formData.vehicleModel) newErrors.vehicleModel = 'Vehicle model is required';
    if (!formData.vehicleYear) newErrors.vehicleYear = 'Vehicle year is required';
    if (!formData.age) newErrors.age = 'Age is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculateQuote = () => {
    let basePremium = policy.premium;
    let adjustments = [];
    const age = parseInt(formData.age);
    if (age < 25) {
      basePremium *= 1.2;
      adjustments.push({ factor: 'Young Driver (Under 25)', adjustment: '+20%' });
    } else if (age > 50) {
      basePremium *= 0.9;
      adjustments.push({ factor: 'Experienced Driver (Over 50)', adjustment: '-10%' });
    }
    const vehicleAge = new Date().getFullYear() - parseInt(formData.vehicleYear);
    if (vehicleAge > 10) {
      basePremium *= 0.85;
      adjustments.push({ factor: 'Older Vehicle (>10 years)', adjustment: '-15%' });
    } else if (vehicleAge < 2) {
      basePremium *= 1.1;
      adjustments.push({ factor: 'New Vehicle (<2 years)', adjustment: '+10%' });
    }
    const experience = formData.drivingExperience;
    if (experience === '0-1') {
      basePremium *= 1.3;
      adjustments.push({ factor: 'New Driver', adjustment: '+30%' });
    } else if (experience === '10+') {
      basePremium *= 0.85;
      adjustments.push({ factor: 'Experienced Driver (10+ years)', adjustment: '-15%' });
    }
    if (formData.previousClaims) {
      basePremium *= 1.25;
      adjustments.push({ factor: 'Previous Claims History', adjustment: '+25%' });
    } else {
      basePremium *= 0.9;
      adjustments.push({ factor: 'No Claims Bonus', adjustment: '-10%' });
    }
    if (formData.coverageLevel === 'basic') {
      basePremium *= 0.8;
      adjustments.push({ factor: 'Basic Coverage', adjustment: '-20%' });
    } else if (formData.coverageLevel === 'premium') {
      basePremium *= 1.3;
      adjustments.push({ factor: 'Premium Coverage', adjustment: '+30%' });
    }
    const deductible = parseInt(formData.deductible);
    if (deductible >= 25000) {
      basePremium *= 0.85;
      adjustments.push({ factor: 'High Deductible', adjustment: '-15%' });
    } else if (deductible <= 5000) {
      basePremium *= 1.1;
      adjustments.push({ factor: 'Low Deductible', adjustment: '+10%' });
    }
    let additionalCosts = 0;
    formData.additionalCoverage.forEach(coverage => {
      switch (coverage) {
        case 'roadside': additionalCosts += 15000; break;
        case 'rental': additionalCosts += 25000; break;
        case 'personal': additionalCosts += 10000; break;
        case 'legal': additionalCosts += 20000; break;
        case 'windscreen': additionalCosts += 12000; break;
      }
    });
    
    const finalPremium = Math.round(basePremium + additionalCosts);
    let paymentOptions = {
      annual: { amount: Math.round(finalPremium * 0.9), discount: '10% discount' },
      semiannual: { amount: Math.round(finalPremium / 2), installments: 2 },
      quarterly: { amount: Math.round(finalPremium / 4), installments: 4 },
      monthly: { amount: Math.round((finalPremium * 1.05) / 12), surcharge: '5% surcharge' }
    };
    
    return {
      basePremium: policy.premium,
      adjustments,
      additionalCosts,
      finalPremium,
      paymentOptions,
      coverageDetails: {
        death: policy.compensation?.death || 0,
        injury: policy.compensation?.injury || 0,
        propertyDamage: policy.compensation?.propertyDamage || 0
      }
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    
    try {

      const calculatedQuote = calculateQuote();
      setQuote(calculatedQuote);
      const quoteData = {
        policyId: policy._id,
        contactInfo: {
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone
        },
        vehicleInfo: {
          make: formData.vehicleMake,
          model: formData.vehicleModel,
          year: formData.vehicleYear,
          value: formData.vehicleValue
        },
        preferences: {
          coverageLevel: formData.coverageLevel,
          deductible: formData.deductible,
          additionalCoverage: formData.additionalCoverage,
          paymentPlan: formData.paymentPlan,
          preferredStartDate: formData.preferredStartDate
        },
        driverInfo: {
          age: formData.age,
          drivingExperience: formData.drivingExperience,
          previousClaims: formData.previousClaims
        },
        quote: calculatedQuote
      };
      
      const response = await api.post('/customers/quotes/request', quoteData);
      
      if (response.data.success) {
        onSuccess && onSuccess(response.data.data);
      }
    } catch (error) {
      console.error('Quote request failed:', error);
      setErrors({ submit: 'Failed to generate quote. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (quote) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Quote Results */}
          <div className="bg-gradient-to-r from-green-600 to-green-700 p-6 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold mb-2">Your Insurance Quote</h2>
                <p className="text-green-100">{policy.title}</p>
              </div>
              <button
                onClick={onClose}
                className="bg-white bg-opacity-20 p-2 rounded-lg hover:bg-opacity-30 transition-colors"
              >
                <FaTimes />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Premium Summary */}
            <div className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-xl p-6">
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Annual Premium</h3>
                <p className="text-4xl font-bold text-green-600 mb-2">{formatCurrency(quote.finalPremium)}</p>
                <p className="text-gray-600">Based on your selected options</p>
              </div>
            </div>

            {/* Payment Options */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Payment Options</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(quote.paymentOptions).map(([plan, details]) => (
                  <div key={plan} className="border border-gray-200 rounded-lg p-4">
                    <h5 className="font-medium text-gray-900 capitalize">{plan}</h5>
                    <p className="text-2xl font-bold text-blue-600">{formatCurrency(details.amount)}</p>
                    {details.installments && (
                      <p className="text-sm text-gray-600">{details.installments} payments</p>
                    )}
                    {details.discount && (
                      <p className="text-sm text-green-600">{details.discount}</p>
                    )}
                    {details.surcharge && (
                      <p className="text-sm text-orange-600">{details.surcharge}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Coverage Details */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Coverage Limits</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <h5 className="font-medium text-red-700">Death Coverage</h5>
                  <p className="text-xl font-bold text-red-600">{formatCurrency(quote.coverageDetails.death)}</p>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <h5 className="font-medium text-orange-700">Injury Coverage</h5>
                  <p className="text-xl font-bold text-orange-600">{formatCurrency(quote.coverageDetails.injury)}</p>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <h5 className="font-medium text-blue-700">Property Damage</h5>
                  <p className="text-xl font-bold text-blue-600">{formatCurrency(quote.coverageDetails.propertyDamage)}</p>
                </div>
              </div>
            </div>

            {/* Premium Breakdown */}
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Premium Calculation</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-700">Base Premium</span>
                  <span className="font-semibold">{formatCurrency(quote.basePremium)}</span>
                </div>
                {quote.adjustments.map((adj, index) => (
                  <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-700">{adj.factor}</span>
                    <span className={`font-semibold ${adj.adjustment.startsWith('+') ? 'text-red-600' : 'text-green-600'}`}>
                      {adj.adjustment}
                    </span>
                  </div>
                ))}
                {quote.additionalCosts > 0 && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-700">Additional Coverage</span>
                    <span className="font-semibold text-blue-600">+{formatCurrency(quote.additionalCosts)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-3 border-t-2 border-gray-200">
                  <span className="text-lg font-bold text-gray-900">Total Annual Premium</span>
                  <span className="text-xl font-bold text-green-600">{formatCurrency(quote.finalPremium)}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button
                onClick={() => {

                  onClose();
                }}
                className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Apply for This Policy
              </button>
              <button
                onClick={() => {

                }}
                className="bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
              >
                Save Quote
              </button>
              <button
                onClick={() => {

                }}
                className="bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
              >
                <FaFileAlt />
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold mb-2">Get Insurance Quote</h2>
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Contact Information */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
            <h3 className="text-lg font-bold text-blue-900 mb-4 flex items-center gap-2">
              <FaUser className="text-blue-600" />
              Contact Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Your full name"
                />
                {errors.fullName && <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaEnvelope className="inline mr-1" />
                  Email *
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaPhone className="inline mr-1" />
                  Phone *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="+251911234567 or 0911234567"
                />
                {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
              </div>
            </div>
          </div>

          {/* Vehicle Information */}
          <div className="bg-green-50 border border-green-200 rounded-xl p-6">
            <h3 className="text-lg font-bold text-green-900 mb-4 flex items-center gap-2">
              <FaCar className="text-green-600" />
              Vehicle Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Make *</label>
                <input
                  type="text"
                  value={formData.vehicleMake}
                  onChange={(e) => handleInputChange('vehicleMake', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Toyota, Honda"
                />
                {errors.vehicleMake && <p className="text-red-500 text-sm mt-1">{errors.vehicleMake}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Model *</label>
                <input
                  type="text"
                  value={formData.vehicleModel}
                  onChange={(e) => handleInputChange('vehicleModel', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Corolla, Civic"
                />
                {errors.vehicleModel && <p className="text-red-500 text-sm mt-1">{errors.vehicleModel}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Year *</label>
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
                  <FaMoneyBillWave className="inline mr-1" />
                  Vehicle Value (ETB)
                </label>
                <input
                  type="number"
                  value={formData.vehicleValue}
                  onChange={(e) => handleInputChange('vehicleValue', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Current market value"
                />
              </div>
            </div>
          </div>

          {/* Coverage Preferences */}
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
            <h3 className="text-lg font-bold text-purple-900 mb-4 flex items-center gap-2">
              <FaShieldAlt className="text-purple-600" />
              Coverage Preferences
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Coverage Level</label>
                <select
                  value={formData.coverageLevel}
                  onChange={(e) => handleInputChange('coverageLevel', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="basic">Basic Coverage (-20%)</option>
                  <option value="standard">Standard Coverage</option>
                  <option value="premium">Premium Coverage (+30%)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Deductible Amount</label>
                <select
                  value={formData.deductible}
                  onChange={(e) => handleInputChange('deductible', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="5000">ብር 5,000 (Higher premium)</option>
                  <option value="10000">ብር 10,000 (Standard)</option>
                  <option value="15000">ብር 15,000 (Lower premium)</option>
                  <option value="25000">ብር 25,000 (Lowest premium)</option>
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-3">Additional Coverage</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { id: 'roadside', label: 'Roadside Assistance', price: 15000 },
                  { id: 'rental', label: 'Rental Car Coverage', price: 25000 },
                  { id: 'personal', label: 'Personal Effects', price: 10000 },
                  { id: 'legal', label: 'Legal Protection', price: 20000 },
                  { id: 'windscreen', label: 'Windscreen Cover', price: 12000 }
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <FaCalendarAlt className="inline mr-1" />
                  Preferred Start Date
                </label>
                <input
                  type="date"
                  value={formData.preferredStartDate}
                  onChange={(e) => handleInputChange('preferredStartDate', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Plan</label>
                <select
                  value={formData.paymentPlan}
                  onChange={(e) => handleInputChange('paymentPlan', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="annual">Annual (10% discount)</option>
                  <option value="semiannual">Semi-Annual</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="monthly">Monthly (+5% surcharge)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Driver Information */}
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-6">
            <h3 className="text-lg font-bold text-orange-900 mb-4 flex items-center gap-2">
              <FaUser className="text-orange-600" />
              Driver Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Age *</label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => handleInputChange('age', e.target.value)}
                  min="18"
                  max="80"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Your age"
                />
                {errors.age && <p className="text-red-500 text-sm mt-1">{errors.age}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Driving Experience</label>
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
          </div>

          {errors.submit && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-700 flex items-center gap-2">
                <FaInfoCircle />
                {errors.submit}
              </p>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <FaSpinner className="animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <FaCalculator />
                  Get Quote
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default QuoteRequestForm;
