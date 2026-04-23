import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave, FaCar, FaUser, FaShieldAlt } from 'react-icons/fa';

const PolicyForm = ({ policy, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    customerId: '',
    customerName: '',
    customerEmail: '',
    vehicle: {
      make: '',
      model: '',
      year: new Date().getFullYear(),
      vin: '',
      licensePlate: ''
    },
    coverage: {
      type: 'comprehensive',
      amount: 100000,
      deductible: 500,
      limits: {
        bodilyInjury: 100000,
        propertyDamage: 50000
      }
    },
    premium: {
      amount: 1200,
      frequency: 'annual'
    },
    effectiveDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
    status: 'pending'
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (policy) {
      setFormData({
        customerId: policy.customerId?._id || policy.customerId || '',
        customerName: policy.customerName || '',
        customerEmail: policy.customerEmail || '',
        vehicle: {
          make: policy.vehicle?.make || '',
          model: policy.vehicle?.model || '',
          year: policy.vehicle?.year || new Date().getFullYear(),
          vin: policy.vehicle?.vin || '',
          licensePlate: policy.vehicle?.licensePlate || ''
        },
        coverage: {
          type: policy.coverage?.type || 'comprehensive',
          amount: policy.coverage?.amount || 100000,
          deductible: policy.coverage?.deductible || 500,
          limits: {
            bodilyInjury: policy.coverage?.limits?.bodilyInjury || 100000,
            propertyDamage: policy.coverage?.limits?.propertyDamage || 50000
          }
        },
        premium: {
          amount: policy.premium?.amount || 1200,
          frequency: policy.premium?.frequency || 'annual'
        },
        effectiveDate: policy.effectiveDate ? 
          new Date(policy.effectiveDate).toISOString().split('T')[0] : 
          new Date().toISOString().split('T')[0],
        expiryDate: policy.expiryDate ? 
          new Date(policy.expiryDate).toISOString().split('T')[0] : 
          new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
        status: policy.status || 'pending'
      });
    }
  }, [policy]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.customerName.trim()) newErrors.customerName = 'Customer name is required';
    if (!formData.customerEmail.trim()) newErrors.customerEmail = 'Customer email is required';
    if (!formData.vehicle.make.trim()) newErrors.vehicleMake = 'Vehicle make is required';
    if (!formData.vehicle.model.trim()) newErrors.vehicleModel = 'Vehicle model is required';
    if (!formData.vehicle.vin.trim()) newErrors.vehicleVin = 'VIN is required';
    if (!formData.vehicle.licensePlate.trim()) newErrors.vehicleLicensePlate = 'License plate is required';
    if (formData.vehicle.year < 1900 || formData.vehicle.year > new Date().getFullYear() + 1) {
      newErrors.vehicleYear = 'Invalid year';
    }
    if (formData.coverage.amount <= 0) newErrors.coverageAmount = 'Coverage amount must be positive';
    if (formData.premium.amount <= 0) newErrors.premiumAmount = 'Premium must be positive';
    
    const effectiveDate = new Date(formData.effectiveDate);
    const expiryDate = new Date(formData.expiryDate);
    if (expiryDate <= effectiveDate) {
      newErrors.expiryDate = 'Expiry date must be after effective date';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name.includes('.')) {
      const [parent, child, subchild] = name.split('.');
      
      if (subchild) {
        setFormData(prev => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: {
              ...prev[parent][child],
              [subchild]: value
            }
          }
        }));
      } else {
        setFormData(prev => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: value
          }
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {policy ? 'Edit Policy' : 'Create New Policy'}
        </h2>
        <button
          onClick={onCancel}
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          <FaTimes className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Information */}
        <div className="bg-gray-50 p-6 rounded-xl">
          <div className="flex items-center gap-3 mb-4">
            <FaUser className="text-blue-500" />
            <h3 className="text-lg font-semibold text-gray-900">Customer Information</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer Name *
              </label>
              <input
                type="text"
                name="customerName"
                value={formData.customerName}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.customerName ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="John Doe"
              />
              {errors.customerName && (
                <p className="mt-1 text-sm text-red-600">{errors.customerName}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Customer Email *
              </label>
              <input
                type="email"
                name="customerEmail"
                value={formData.customerEmail}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.customerEmail ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="john@example.com"
              />
              {errors.customerEmail && (
                <p className="mt-1 text-sm text-red-600">{errors.customerEmail}</p>
              )}
            </div>
          </div>
        </div>

        {/* Vehicle Information */}
        <div className="bg-gray-50 p-6 rounded-xl">
          <div className="flex items-center gap-3 mb-4">
            <FaCar className="text-green-500" />
            <h3 className="text-lg font-semibold text-gray-900">Vehicle Information</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Make *
              </label>
              <input
                type="text"
                name="vehicle.make"
                value={formData.vehicle.make}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.vehicleMake ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Toyota"
              />
              {errors.vehicleMake && (
                <p className="mt-1 text-sm text-red-600">{errors.vehicleMake}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Model *
              </label>
              <input
                type="text"
                name="vehicle.model"
                value={formData.vehicle.model}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.vehicleModel ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Camry"
              />
              {errors.vehicleModel && (
                <p className="mt-1 text-sm text-red-600">{errors.vehicleModel}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Year *
              </label>
              <input
                type="number"
                name="vehicle.year"
                value={formData.vehicle.year}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.vehicleYear ? 'border-red-500' : 'border-gray-300'
                }`}
                min="1900"
                max={new Date().getFullYear() + 1}
              />
              {errors.vehicleYear && (
                <p className="mt-1 text-sm text-red-600">{errors.vehicleYear}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                VIN (Vehicle Identification Number) *
              </label>
              <input
                type="text"
                name="vehicle.vin"
                value={formData.vehicle.vin}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.vehicleVin ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="1HGCM82633A123456"
              />
              {errors.vehicleVin && (
                <p className="mt-1 text-sm text-red-600">{errors.vehicleVin}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                License Plate *
              </label>
              <input
                type="text"
                name="vehicle.licensePlate"
                value={formData.vehicle.licensePlate}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.vehicleLicensePlate ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="ABC-123"
              />
              {errors.vehicleLicensePlate && (
                <p className="mt-1 text-sm text-red-600">{errors.vehicleLicensePlate}</p>
              )}
            </div>
          </div>
        </div>

        {/* Coverage Details */}
        <div className="bg-gray-50 p-6 rounded-xl">
          <div className="flex items-center gap-3 mb-4">
            <FaShieldAlt className="text-purple-500" />
            <h3 className="text-lg font-semibold text-gray-900">Coverage Details</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coverage Type *
              </label>
              <select
                name="coverage.type"
                value={formData.coverage.type}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="comprehensive">Comprehensive</option>
                <option value="third-party">Third Party</option>
                <option value="liability">Liability</option>
                <option value="full">Full Coverage</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coverage Amount ($) *
              </label>
              <input
                type="number"
                name="coverage.amount"
                value={formData.coverage.amount}
                onChange={handleChange}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  errors.coverageAmount ? 'border-red-500' : 'border-gray-300'
                }`}
                min="1000"
                step="1000"
              />
              {errors.coverageAmount && (
                <p className="mt-1 text-sm text-red-600">{errors.coverageAmount}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Deductible ($)
              </label>
              <input
                type="number"
                name="coverage.deductible"
                value={formData.coverage.deductible}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                min="0"
                step="100"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bodily Injury Limit ($)
              </label>
              <input
                type="number"
                name="coverage.limits.bodilyInjury"
                value={formData.coverage.limits.bodilyInjury}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                min="10000"
                step="1000"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Property Damage Limit ($)
              </label>
              <input
                type="number"
                name="coverage.limits.propertyDamage"
                value={formData.coverage.limits.propertyDamage}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                min="10000"
                step="1000"
              />
            </div>
          </div>
        </div>

        {/* Premium & Dates */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-50 p-6 rounded-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Premium</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Annual Premium ($) *
                </label>
                <input
                  type="number"
                  name="premium.amount"
                  value={formData.premium.amount}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                    errors.premiumAmount ? 'border-red-500' : 'border-gray-300'
                  }`}
                  min="100"
                  step="50"
                />
                {errors.premiumAmount && (
                  <p className="mt-1 text-sm text-red-600">{errors.premiumAmount}</p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Frequency
                </label>
                <select
                  name="premium.frequency"
                  value={formData.premium.frequency}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="semi-annual">Semi-Annual</option>
                  <option value="annual">Annual</option>
                </select>
              </div>
            </div>
          </div>
          
          <div className="bg-gray-50 p-6 rounded-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Policy Dates</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Effective Date *
                </label>
                <input
                  type="date"
                  name="effectiveDate"
                  value={formData.effectiveDate}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expiry Date *
                </label>
                <input
                  type="date"
                  name="expiryDate"
                  value={formData.expiryDate}
                  onChange={handleChange}
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                    errors.expiryDate ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.expiryDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.expiryDate}</p>
                )}
              </div>
            </div>
          </div>
          
          <div className="bg-gray-50 p-6 rounded-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Status</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Policy Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="cancelled">Cancelled</option>
                <option value="under-review">Under Review</option>
              </select>
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-700">
                <strong>Note:</strong> Policy number will be automatically generated upon creation.
              </p>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FaSave />
            {policy ? 'Update Policy' : 'Create Policy'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PolicyForm;
